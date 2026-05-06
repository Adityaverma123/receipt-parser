import { Save } from "lucide-react";
import { useMemo, useState } from "react";
import { CompleteReceiptInput, LineItem, Receipt } from "../types";
import { completeReceipt } from "../services/api";
import { EditableField } from "./EditableField";
import { LineItemsTable } from "./LineItemsTable";

type ReceiptReviewProps = {
  receipt: Receipt;
  onSaved: (receipt: Receipt) => void;
};

type EditableReceipt = Omit<CompleteReceiptInput, "correctedFields">;

const scalarFields = ["merchant", "date", "subtotal", "tax", "totalPrice"] as const;

function editableFromReceipt(receipt: Receipt): EditableReceipt {
  return {
    merchant: receipt.merchant,
    date: receipt.date,
    subtotal: receipt.subtotal,
    tax: receipt.tax,
    totalPrice: receipt.totalPrice,
    lineItems: receipt.lineItems,
  };
}

function normalize(value: string | number | null): string {
  if (value === null || value === "") {
    return "";
  }

  return String(value);
}

function getCorrectedFields(original: Receipt, current: EditableReceipt): string[] {
  const corrected: string[] = [];

  scalarFields.forEach((field) => {
    if (normalize(original[field]) !== normalize(current[field])) {
      corrected.push(field);
    }
  });

  const maxLength = Math.max(original.lineItems.length, current.lineItems.length);
  for (let index = 0; index < maxLength; index += 1) {
    const originalItem = original.lineItems[index];
    const currentItem = current.lineItems[index];

    if (!originalItem || !currentItem) {
      corrected.push(`lineItems[${index}]`);
      continue;
    }

    if (originalItem.name !== currentItem.name) {
      corrected.push(`lineItems[${index}].name`);
    }

    if (normalize(originalItem.price) !== normalize(currentItem.price)) {
      corrected.push(`lineItems[${index}].price`);
    }
  }

  return corrected;
}

export function ReceiptReview({ receipt, onSaved }: ReceiptReviewProps): JSX.Element {
  const [draft, setDraft] = useState<EditableReceipt>(() => editableFromReceipt(receipt));
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const correctedFields = useMemo(() => getCorrectedFields(receipt, draft), [receipt, draft]);
  const hasUnsavedChanges = correctedFields.length > 0;

  function updateField(fieldPath: string, value: string | number | null): void {
    setDraft((current) => ({
      ...current,
      [fieldPath]: value,
    }));
  }

  function updateLineItems(lineItems: LineItem[]): void {
    setDraft((current) => ({
      ...current,
      lineItems,
    }));
  }

  async function save(): Promise<void> {
    setIsSaving(true);
    setSaveError(null);

    try {
      const saved = await completeReceipt(receipt.id, {
        ...draft,
        correctedFields,
      });
      onSaved(saved);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save receipt");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="review-layout" aria-label="Receipt review">
      <div className="image-review-pane">
        <div className="pane-heading">
          <div>
            <p className="eyebrow">Receipt image</p>
            <h2>Source</h2>
          </div>
        </div>
        {receipt.imageUrl ? <img src={receipt.imageUrl} alt="Uploaded receipt" /> : <div className="missing-image">No image available</div>}
      </div>

      <div className="data-review-pane">
        <div className="pane-heading sticky-actions">
          <div>
            <p className="eyebrow">AI draft</p>
            <h2>Verify extracted data</h2>
          </div>
          <div className="save-actions">
            <span className={`unsaved-indicator ${hasUnsavedChanges ? "is-dirty" : ""}`}>
              {hasUnsavedChanges ? `${correctedFields.length} unsaved edits` : "No edits"}
            </span>
            <button className="primary-button compact" type="button" onClick={save} disabled={isSaving}>
              <Save size={16} />
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div className="form-grid">
          <EditableField
            label="Merchant"
            fieldPath="merchant"
            value={draft.merchant}
            onChange={updateField}
          />
          <EditableField
            label="Date"
            fieldPath="date"
            type="date"
            value={draft.date}
            onChange={updateField}
          />
          <EditableField label="Subtotal" fieldPath="subtotal" type="number" value={draft.subtotal} onChange={updateField} />
          <EditableField label="Tax" fieldPath="tax" type="number" value={draft.tax} onChange={updateField} />
          <EditableField
            label="Total price"
            fieldPath="totalPrice"
            type="number"
            value={draft.totalPrice}
            onChange={updateField}
          />
        </div>

        <LineItemsTable items={draft.lineItems} onChange={updateLineItems} />

        {hasUnsavedChanges ? (
          <div className="corrected-fields">
            <strong>Changed fields</strong>
            <span>{correctedFields.join(", ")}</span>
          </div>
        ) : null}

        {saveError ? <p className="error-message">{saveError}</p> : null}
      </div>
    </section>
  );
}
