import fs from "fs/promises";
import OpenAI from "openai";
import { ExtractedReceipt, ExtractedReceiptResponseSchema } from "@receipt-parser/shared";
import { receiptExtractionPrompt, retryReceiptExtractionPrompt } from "../prompts/receiptExtractionPrompt";

export type ExtractionResult =
  | {
      status: "ok";
      data: ExtractedReceipt;
    }
  | {
      status: "error";
      errorMessage: string;
    };

class ExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtractionError";
  }
}

function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("No JSON object found in model response");
}

function parseReceiptJson(raw: string): ExtractedReceipt {
  const parsed = JSON.parse(extractJsonObject(raw)) as unknown;
  const receipt = ExtractedReceiptResponseSchema.parse(parsed);

  if (receipt.status === "error") {
    throw new ExtractionError(receipt.errorMessage);
  }

  return receipt;
}

async function callVisionModel(imagePath: string, mimeType: string, prompt: string): Promise<string> {
  const client = getClient();
  const image = await fs.readFile(imagePath);
  const dataUrl = `data:${mimeType};base64,${image.toString("base64")}`;

  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
  });

  return response.choices[0]?.message.content ?? "";
}

export async function extractReceiptFromImage(imagePath: string, mimeType: string): Promise<ExtractionResult> {
  try {
    const raw = await callVisionModel(imagePath, mimeType, receiptExtractionPrompt);
    try {
      return { status: "ok", data: parseReceiptJson(raw) };
    } catch (error) {
      if (error instanceof ExtractionError) {
        return { status: "error", errorMessage: error.message };
      }

      const message = error instanceof Error ? error.message : "Unknown parser error";
      const retryRaw = await callVisionModel(imagePath, mimeType, retryReceiptExtractionPrompt(message));

      try {
        return { status: "ok", data: parseReceiptJson(retryRaw) };
      } catch (retryError) {
        if (retryError instanceof ExtractionError) {
          return { status: "error", errorMessage: retryError.message };
        }

        return {
          status: "error",
          errorMessage: "Could not extract receipt data from this image. Please upload a clearer receipt.",
        };
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown extraction error";
    return { status: "error", errorMessage: message };
  }
}
