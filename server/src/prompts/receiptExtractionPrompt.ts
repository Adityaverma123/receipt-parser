export const receiptExtractionPrompt = `
You extract structured data from receipt images.

Return ONLY valid JSON. Do not include markdown, comments, or explanations.

Use this exact schema:
{
  "status": "ok",
  "merchant": "string",
  "date": "YYYY-MM-DD or null",
  "subtotal": "number | null",
  "tax": "number | null",
  "totalPrice": "number | null",
  "lineItems": [
    {
      "name": "string",
      "price": "number | null"
    }
  ]
}

If the image is not a receipt, does not contain readable receipt data, or is too unclear to extract useful values, return ONLY:
{
  "status": "error",
  "errorMessage": "Receipt image is unclear or no receipt data was found."
}

Rules:
- lineItems are purchasable products or services only.
- Do not include tax, subtotal, change, balance, or payment rows in lineItems.
- Use null when a value is unreadable or absent.
- Amounts must be numbers, not strings.
- Dates must be ISO YYYY-MM-DD when visible.
`.trim();

export function retryReceiptExtractionPrompt(error: string): string {
  return `
The previous response could not be parsed or validated.

Parser/validation error:
${error}

Return ONLY valid JSON. Do not include markdown, comments, or explanations.
Follow the exact receipt schema from the previous instruction.
`.trim();
}
