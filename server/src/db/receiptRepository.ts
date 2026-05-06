import { randomUUID } from "crypto";
import { CompleteReceiptInput, ExtractedReceipt, LineItem, Receipt, ReceiptStatus } from "@receipt-parser/shared";
import { db } from "./database";

type ReceiptRow = {
  id: string;
  status: ReceiptStatus;
  merchant: string;
  date: string | null;
  subtotal: number | null;
  tax: number | null;
  totalPrice: number | null;
  isEdited: 0 | 1;
  correctedFieldsJson: string;
  imagePath: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

function toReceipt(row: ReceiptRow, lineItems: LineItem[]): Receipt {
  const imageUrl = row.imagePath ? `/uploads/${row.imagePath}` : undefined;

  return {
    id: row.id,
    status: row.status,
    merchant: row.merchant,
    date: row.date,
    subtotal: row.subtotal,
    tax: row.tax,
    totalPrice: row.totalPrice,
    lineItems,
    isEdited: Boolean(row.isEdited),
    correctedFields: JSON.parse(row.correctedFieldsJson) as string[],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    completedAt: row.completedAt,
    imageUrl,
  };
}

function getLineItems(receiptId: string): LineItem[] {
  return db
    .prepare("SELECT id, name, price FROM line_items WHERE receiptId = ? ORDER BY rowid ASC")
    .all(receiptId) as LineItem[];
}

export function createDraftReceipt(input: {
  extracted: ExtractedReceipt;
  imagePath: string;
}): Receipt {
  const id = randomUUID();
  const now = new Date().toISOString();
  const receipt = input.extracted;

  const insertReceipt = db.prepare(`
    INSERT INTO receipts (
      id, status, merchant, date, subtotal, tax, totalPrice,
      isEdited, correctedFieldsJson,
      imagePath, createdAt, updatedAt, completedAt
    )
    VALUES (
      @id, @status, @merchant, @date, @subtotal, @tax, @totalPrice,
      @isEdited, @correctedFieldsJson,
      @imagePath, @createdAt, @updatedAt, @completedAt
    )
  `);

  const insertLineItem = db.prepare(`
    INSERT INTO line_items (id, receiptId, name, price)
    VALUES (@id, @receiptId, @name, @price)
  `);

  const write = db.transaction(() => {
    insertReceipt.run({
      id,
      status: ReceiptStatus.DRAFT,
      merchant: receipt.merchant,
      date: receipt.date,
      subtotal: receipt.subtotal,
      tax: receipt.tax,
      totalPrice: receipt.totalPrice,
      isEdited: 0,
      correctedFieldsJson: JSON.stringify([]),
      imagePath: input.imagePath,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    });

    receipt.lineItems.forEach((lineItem) => {
      insertLineItem.run({
        id: randomUUID(),
        receiptId: id,
        name: lineItem.name,
        price: lineItem.price,
      });
    });
  });

  write();
  const created = findReceiptById(id);
  if (!created) {
    throw new Error("Created receipt could not be loaded");
  }

  return created;
}

export function findReceiptById(id: string): Receipt | null {
  const row = db.prepare("SELECT * FROM receipts WHERE id = ?").get(id) as ReceiptRow | undefined;
  if (!row) {
    return null;
  }

  return toReceipt(row, getLineItems(id));
}

export function listReceipts(): Receipt[] {
  const rows = db.prepare("SELECT * FROM receipts ORDER BY createdAt DESC").all() as ReceiptRow[];
  return rows.map((row) => toReceipt(row, getLineItems(row.id)));
}

export function completeReceipt(id: string, input: CompleteReceiptInput): Receipt | null {
  const existing = findReceiptById(id);
  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  const completedAt = now;
  const isEdited = input.correctedFields.length > 0;

  const updateReceipt = db.prepare(`
    UPDATE receipts SET
      status = @status,
      merchant = @merchant,
      date = @date,
      subtotal = @subtotal,
      tax = @tax,
      totalPrice = @totalPrice,
      isEdited = @isEdited,
      correctedFieldsJson = @correctedFieldsJson,
      updatedAt = @updatedAt,
      completedAt = @completedAt
    WHERE id = @id
  `);

  const deleteLineItems = db.prepare("DELETE FROM line_items WHERE receiptId = ?");
  const insertLineItem = db.prepare(`
    INSERT INTO line_items (id, receiptId, name, price)
    VALUES (@id, @receiptId, @name, @price)
  `);

  const write = db.transaction(() => {
    updateReceipt.run({
      id,
      status: ReceiptStatus.COMPLETED,
      merchant: input.merchant,
      date: input.date,
      subtotal: input.subtotal,
      tax: input.tax,
      totalPrice: input.totalPrice,
      isEdited: isEdited ? 1 : 0,
      correctedFieldsJson: JSON.stringify(input.correctedFields),
      updatedAt: now,
      completedAt,
    });

    deleteLineItems.run(id);
    input.lineItems.forEach((lineItem) => {
      insertLineItem.run({
        id: lineItem.id,
        receiptId: id,
        name: lineItem.name,
        price: lineItem.price,
      });
    });
  });

  write();
  return findReceiptById(id);
}
