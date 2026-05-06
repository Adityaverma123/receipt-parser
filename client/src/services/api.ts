import { CompleteReceiptInput, Receipt } from "../types";

type ExtractResponse = {
  receipt: Receipt;
};

type ListResponse = {
  receipts: Receipt[];
};

type CompleteResponse = {
  receipt: Receipt;
};

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

export async function extractReceipt(file: File): Promise<ExtractResponse> {
  const form = new FormData();
  form.append("receipt", file);

  const response = await fetch("/api/receipts/extract", {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as ExtractResponse;
}

export async function completeReceipt(id: string, input: CompleteReceiptInput): Promise<Receipt> {
  const response = await fetch(`/api/receipts/${id}/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  const body = (await response.json()) as CompleteResponse;
  return body.receipt;
}

export async function listReceipts(): Promise<Receipt[]> {
  const response = await fetch("/api/receipts");

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  const body = (await response.json()) as ListResponse;
  return body.receipts;
}
