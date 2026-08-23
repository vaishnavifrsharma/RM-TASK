"use client";

import { ChangeEvent } from "react";

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  fileName: string | null;
}

export default function UploadZone({ onFileSelected, fileName }: UploadZoneProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onFileSelected(file);
  }

  return (
    <label className="upload-zone">
      <input type="file" accept=".csv,text/csv" onChange={handleChange} />
      {fileName ? (
        <span>
          Loaded <strong>{fileName}</strong> — click to upload a different file
        </span>
      ) : (
        <span>Click to upload the raw student CSV</span>
      )}
    </label>
  );
}
