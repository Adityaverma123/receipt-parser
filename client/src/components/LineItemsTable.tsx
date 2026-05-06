import { Plus, Trash2 } from "lucide-react";
import { LineItem } from "../types";

type LineItemsTableProps = {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
};

function createLineItem(): LineItem {
  return {
    id: crypto.randomUUID(),
    name: "",
    price: null,
  };
}

export function LineItemsTable({ items, onChange }: LineItemsTableProps): JSX.Element {
  function updateItem(index: number, patch: Partial<LineItem>): void {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  function removeItem(index: number): void {
    onChange(items.filter((_item, itemIndex) => itemIndex !== index));
  }

  return (
    <section className="line-items-section" aria-labelledby="line-items-title">
      <div className="section-heading">
        <h2 id="line-items-title">Line Items</h2>
        <button className="icon-text-button" type="button" onClick={() => onChange([...items, createLineItem()])}>
          <Plus size={16} />
          Add item
        </button>
      </div>

      <div className="line-items-table" role="table" aria-label="Receipt line items">
        <div className="line-items-row line-items-header" role="row">
          <span>Name</span>
          <span>Price</span>
          <span aria-label="Actions" />
        </div>

        {items.map((item, index) => (
          <div className="line-items-row" role="row" key={item.id}>
            <input
              aria-label={`Line item ${index + 1} name`}
              value={item.name}
              onChange={(event) => updateItem(index, { name: event.target.value })}
            />
            <input
              aria-label={`Line item ${index + 1} price`}
              type="number"
              step="0.01"
              inputMode="decimal"
              value={item.price ?? ""}
              onChange={(event) =>
                updateItem(index, {
                  price: event.target.value.trim() === "" ? null : Number(event.target.value),
                })
              }
            />
            <button
              className="icon-button danger"
              type="button"
              aria-label={`Remove line item ${index + 1}`}
              onClick={() => removeItem(index)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        {items.length === 0 ? <p className="empty-table">No purchasable items were extracted.</p> : null}
      </div>
    </section>
  );
}
