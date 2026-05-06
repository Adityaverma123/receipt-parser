type EditableFieldProps = {
  label: string;
  fieldPath: string;
  value: string | number | null;
  type?: "text" | "date" | "number";
  onChange: (fieldPath: string, value: string | number | null) => void;
};

export function EditableField({
  label,
  fieldPath,
  value,
  type = "text",
  onChange,
}: EditableFieldProps): JSX.Element {
  const inputValue = value ?? "";

  function handleChange(nextValue: string): void {
    if (type === "number") {
      onChange(fieldPath, nextValue.trim() === "" ? null : Number(nextValue));
      return;
    }

    onChange(fieldPath, nextValue.trim() === "" ? null : nextValue);
  }

  return (
    <label className="editable-field">
      <span className="field-label-row">
        <span>{label}</span>
      </span>
      <input
        type={type}
        inputMode={type === "number" ? "decimal" : undefined}
        step={type === "number" ? "0.01" : undefined}
        value={inputValue}
        onChange={(event) => handleChange(event.target.value)}
      />
    </label>
  );
}
