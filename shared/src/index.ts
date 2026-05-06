import { z } from "zod";

export enum ReceiptStatus {
  DRAFT = "DRAFT",
  COMPLETED = "COMPLETED",
}

export const LineItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().nullable(),
});

export const ReceiptSchema = z.object({
  id: z.string(),
  status: z.nativeEnum(ReceiptStatus),
  merchant: z.string(),
  date: z.string().nullable(),
  subtotal: z.number().nullable(),
  tax: z.number().nullable(),
  totalPrice: z.number().nullable(),
  lineItems: z.array(LineItemSchema),
  isEdited: z.boolean(),
  correctedFields: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable().optional(),
  imageUrl: z.string().optional(),
});

export const ExtractedLineItemSchema = z.object({
  name: z.string().catch(""),
  price: z.number().nullable().catch(null),
});

export const ExtractedReceiptSuccessSchema = z.object({
  status: z.literal("ok"),
  merchant: z.string(),
  date: z.string().nullable(),
  subtotal: z.number().nullable(),
  tax: z.number().nullable(),
  totalPrice: z.number().nullable(),
  lineItems: z.array(ExtractedLineItemSchema),
});

export const ExtractedReceiptErrorSchema = z.object({
  status: z.literal("error"),
  errorMessage: z.string(),
});

export const ExtractedReceiptResponseSchema = z.discriminatedUnion("status", [
  ExtractedReceiptSuccessSchema,
  ExtractedReceiptErrorSchema,
]);

export const CompleteReceiptInputSchema = z.object({
  merchant: z.string(),
  date: z.string().nullable(),
  subtotal: z.number().nullable(),
  tax: z.number().nullable(),
  totalPrice: z.number().nullable(),
  lineItems: z.array(LineItemSchema),
  correctedFields: z.array(z.string()),
});

export type Receipt = z.infer<typeof ReceiptSchema>;
export type LineItem = z.infer<typeof LineItemSchema>;
export type ExtractedReceipt = z.infer<typeof ExtractedReceiptSuccessSchema>;
export type ExtractedReceiptResponse = z.infer<typeof ExtractedReceiptResponseSchema>;
export type CompleteReceiptInput = z.infer<typeof CompleteReceiptInputSchema>;
