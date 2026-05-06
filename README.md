# Receipt Parser

## Setup

```bash
npm run install:all
cp server/.env.example server/.env
npm run dev
```

The client runs on `http://localhost:3000`.

The server runs on `http://localhost:3001`.

## Environment Variables

Create `server/.env` from `server/.env.example`:

```env
OPENAI_API_KEY=
PORT=3001
```

## Screenshots

![Upload screen](screenshots/upload.png)

![Review screen](screenshots/review.png)

## Implementation Notes

### Overview

Full-stack receipt parsing app with OpenAI Vision extraction, SQLite persistence, and an editable review workflow. A user uploads a receipt image, the server extracts structured fields with an LLM, the receipt is saved as a draft, and the user reviews the image beside editable fields before saving the completed receipt.

### Line Item Boundary

Line items are purchasable products only. Subtotal, tax, payment, balance, and change rows are not line items because they describe receipt accounting rather than purchased items. 

### Malformed LLM Output

The prompt requires JSON only. If the model returns malformed JSON or fails schema validation, the server retries once with the parser error and a stricter instruction. If the retry still fails, the API returns an error instead of crashing or saving a bad draft.

### Low-confidence Extractions

The current app handles low-confidence cases at the extraction level. If the receipt is blurry, faded, unusual, or not clearly a receipt, the model is instructed to return an error response. The UI shows that error to the user and asks for a clearer receipt instead of presenting questionable fields as a draft.

### Correction Cues

The review screen puts the uploaded image beside the extracted fields so the user can compare quickly. It also shows an unsaved changes indicator and the exact fields changed before saving. We can show confidence level over each field though. If confidence is less than x range then we can highlight that field. I didn't build it because it made me question more things like what should be the heighlight color, how should we show the confidence.

### Model Choice

I used `gpt-4.1-mini` because it supports vision input and is a practical balance of cost, latency, and extraction quality.

### Tradeoffs

I treated every upload as a new receipt and did not add duplicate detection. Receipts usually do not have reliable global IDs, and fuzzy duplicate matching can create false positives.

### LLM Usage

The application uses OpenAI `gpt-4.1-mini` on the server for receipt image extraction. The prompt asks for strict JSON matching the shared schema, or an explicit error response when the image is unclear or does not contain receipt data.

I also used ChatGPT/Codex during development to to write 95-98% of the code. I only designed, wrote some of the fixes. Rest of code was totally written by codex.

README answers are written 100% by me. Some things should be written by human only :p

### Next Steps

Write test cases, add more generic and better error layer. Also, currently, every receipt is treated as a new entry which can add on llm cost. So adding receipt identification is much required.
Add authentication layer. Add user level receipts. Currently receipts are not owned by anyone. Should have a user level where each receipt is mapped with userId

### Product Pushback

I'm saving correctedFieldsJson[] which basically contains which fields are changed from user input. Here in the document, i didn't see anywhere mentioned about audit/analyse about which fields are changed by the user. What if my llm confidence is 1(100% accurate) but user is still updating the fields. We can also show what llm parsed and what user changed thereafter.

Also, i didn't see whether we should show recent receipts to the user or not. This is already accomodated in the current release
