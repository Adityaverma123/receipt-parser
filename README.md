# Receipt Parser

A full-stack receipt parsing application focused on human verification of AI-generated receipt data. Every uploaded receipt is stored as a draft, reviewed side by side with the source image, and completed only after the user saves the corrected data.

## Setup

```bash
npm run install:all
cp server/.env.example server/.env
npm run dev
```

The client runs on `http://localhost:3000` and proxies API requests to the server on `http://localhost:3001`.

## Environment Variables

```env
OPENAI_API_KEY=
PORT=3001
```

## Features

- JPG and PNG receipt upload with drag-and-drop, preview, loading state, and error handling.
- `POST /api/receipts/extract` accepts multipart form data, sends the image to OpenAI Vision, validates the result with Zod, stores a `DRAFT`, and returns structured data.
- If the image is unclear or does not look like a receipt, the API returns an error response and no draft is created.
- Side-by-side correction UI with the receipt image next to editable extracted fields.
- Editable line item table with add and remove controls.
- Unsaved changes indicator and corrected field list.
- `POST /api/receipts/:id/complete` persists corrections, marks the receipt `COMPLETED`, and records `completedAt`.
- `GET /api/receipts` returns receipt history.

## Architecture

```txt
receipt-parser/
├── client/
├── server/
├── shared/
├── uploads/
├── .env.example
├── package.json
└── README.md
```

The backend separates routes, services, database access, validators, prompts, and types. The frontend uses React state/hooks with reusable components for upload, review, editable fields, and line items.

## Model Choice

`gpt-4.1-mini` is used because it provides vision input support with a practical balance of extraction quality, speed, and cost for receipt parsing. The app treats the model output as an AI-generated draft, not a final record.

## Line Item Definition

Line items are limited to purchasable products or services. Subtotal, tax, payment, balance, and change rows are excluded because they are receipt totals or accounting adjustments rather than purchased items.

## Error Handling

The extraction prompt requires JSON only. It also tells the model to return `status: "error"` when the image is unclear or does not contain receipt data. If the model returns malformed JSON or fails validation, the server retries once with the parser error and a stricter JSON-only instruction. If extraction still cannot produce a valid receipt, the API returns an error response that the upload UI can show to the user.

## Correction Workflow

Inline editing is prioritized because the primary user task is quickly verifying and fixing AI mistakes. The UI keeps the image visible beside the extracted data, supports keyboard-friendly inputs, and shows unsaved changes immediately.

## Edit Tracking

The client compares the original AI draft with the current edited values. On save, it sends `correctedFields`; the server sets `isEdited` when that list is non-empty. This supports future analytics such as extraction accuracy, frequently corrected fields, and prompt/model evaluation.

## Receipt Lifecycle

```txt
Upload Receipt
    ↓
LLM Extraction
    ↓
Store as DRAFT
    ↓
User Reviews & Corrects
    ↓
Save Receipt
    ↓
Mark as COMPLETED
```

Every upload creates a new receipt. Duplicate detection is intentionally not implemented because receipts lack reliable global identifiers and heuristic matching can create false positives.

## Future Improvements

- OCR + LLM hybrid pipeline
- Semantic receipt search
- Analytics dashboard for corrected fields
- Duplicate detection heuristics
- Cloud image storage
- Authentication
- Fine-tuning or evaluation datasets built from corrected receipts
