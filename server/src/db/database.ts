import Database from "better-sqlite3";
import path from "path";

const dbPath = path.resolve(__dirname, "../../data.sqlite");

export const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export function migrate(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      merchant TEXT NOT NULL,
      date TEXT,
      subtotal REAL,
      tax REAL,
      totalPrice REAL,
      isEdited INTEGER NOT NULL,
      correctedFieldsJson TEXT NOT NULL,
      imagePath TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      completedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS line_items (
      id TEXT PRIMARY KEY,
      receiptId TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL,
      FOREIGN KEY (receiptId) REFERENCES receipts(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_line_items_receipt_id ON line_items(receiptId);
    CREATE INDEX IF NOT EXISTS idx_receipts_created_at ON receipts(createdAt);
  `);
}
