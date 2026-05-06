import { useMemo, useState } from "react";
import { UploadCloud } from "lucide-react";

type ReceiptUploadProps = {
  onUpload: (file: File) => Promise<void>;
  isLoading: boolean;
  error: string | null;
};

export function ReceiptUpload({ onUpload, isLoading, error }: ReceiptUploadProps): JSX.Element {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  function acceptFile(nextFile: File | undefined): void {
    if (!nextFile) {
      return;
    }

    if (!["image/jpeg", "image/png"].includes(nextFile.type)) {
      setFile(null);
      return;
    }

    setFile(nextFile);
  }

  async function handleSubmit(): Promise<void> {
    if (!file) {
      return;
    }

    await onUpload(file);
  }

  return (
    <section className="upload-panel" aria-labelledby="upload-title">
      <div>
        <p className="eyebrow">New receipt</p>
        <h1 id="upload-title">Upload a receipt for AI extraction</h1>
        <p className="lede">Each upload starts as a draft so the extracted data can be verified before saving.</p>
      </div>

      <label
        className={`dropzone ${isDragging ? "dropzone-active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          acceptFile(event.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept="image/jpeg,image/png"
          onChange={(event) => acceptFile(event.target.files?.[0])}
        />
        <UploadCloud size={34} />
        <span>Drop a JPG or PNG here, or choose a file</span>
      </label>

      {previewUrl ? (
        <div className="upload-preview">
          <img src={previewUrl} alt="Selected receipt preview" />
          <div>
            <strong>{file?.name}</strong>
            <span>{file ? `${Math.round(file.size / 1024)} KB` : ""}</span>
          </div>
        </div>
      ) : null}

      {error ? <p className="error-message">{error}</p> : null}

      <button className="primary-button" type="button" disabled={!file || isLoading} onClick={handleSubmit}>
        {isLoading ? "Extracting..." : "Extract receipt"}
      </button>
    </section>
  );
}
