import { useEffect, useState } from "react";
import { Receipt, ReceiptStatus } from "../types";
import { extractReceipt, listReceipts } from "../services/api";
import { ReceiptUpload } from "../components/ReceiptUpload";
import { ReceiptReview } from "../components/ReceiptReview";

export function HomePage(): JSX.Element {
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listReceipts()
      .then(setReceipts)
      .catch(() => setReceipts([]));
  }, []);

  async function handleUpload(file: File): Promise<void> {
    setIsExtracting(true);
    setError(null);

    try {
      const result = await extractReceipt(file);
      setActiveReceipt(result.receipt);
      setReceipts((current) => [result.receipt, ...current]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Extraction failed");
    } finally {
      setIsExtracting(false);
    }
  }

  function handleSaved(receipt: Receipt): void {
    setActiveReceipt(receipt);
    setReceipts((current) => current.map((item) => (item.id === receipt.id ? receipt : item)));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>Receipt extraction</h1>
        </div>
        <button className="secondary-button" type="button" onClick={() => setActiveReceipt(null)}>
          New upload
        </button>
      </header>

      {activeReceipt ? (
        <ReceiptReview receipt={activeReceipt} onSaved={handleSaved} />
      ) : (
        <div className="home-grid">
          <ReceiptUpload onUpload={handleUpload} isLoading={isExtracting} error={error} />
          <aside className="history-panel" aria-labelledby="history-title">
            <div className="section-heading">
              <h2 id="history-title">Recent receipts</h2>
            </div>
            <div className="history-list">
              {receipts.map((receipt) => (
                <button className="history-item" key={receipt.id} type="button" onClick={() => setActiveReceipt(receipt)}>
                  <span>
                    <strong>{receipt.merchant || "Unverified merchant"}</strong>
                    <small>
                      {receipt.date ?? "No date"} ·{" "}
                      {receipt.totalPrice !== null ? `$${receipt.totalPrice.toFixed(2)}` : "No total"}
                    </small>
                  </span>
                  <span className={`status-pill ${receipt.status === ReceiptStatus.COMPLETED ? "completed" : "draft"}`}>
                    {receipt.status}
                  </span>
                </button>
              ))}
              {receipts.length === 0 ? <p className="empty-table">Uploaded receipts will appear here.</p> : null}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
