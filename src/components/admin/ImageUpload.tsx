"use client";

import { useState, type ChangeEvent } from "react";

export const UPLOAD_ENDPOINT = "/admin/upload";
const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";

interface UploadResponse {
  url?: string;
  error?: string;
}

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(UPLOAD_ENDPOINT, { method: "POST", body });
  const payload = (await response.json().catch(() => ({}))) as UploadResponse;
  if (!response.ok || !payload.url) throw new Error(payload.error ?? "Tải ảnh thất bại, thử lại sau.");
  return payload.url;
}

interface ImageUploadButtonProps {
  label: string;
  onUploaded: (url: string) => void;
}

/** File picker that uploads straight away and hands the public URL back to the field. */
export function ImageUploadButton({ label, onUploaded }: ImageUploadButtonProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      onUploaded(await uploadImage(file));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Tải ảnh thất bại.");
    } finally {
      setIsUploading(false);
      input.value = "";
    }
  }

  return (
    <span className="upload-button">
      <label className="btn btn-ghost btn-small" aria-busy={isUploading}>
        {isUploading ? "Đang tải lên…" : label}
        <input type="file" accept={ACCEPTED_TYPES} onChange={handleChange} disabled={isUploading} className="visually-hidden" />
      </label>
      {uploadError ? (
        <span className="field-error" role="alert">
          {uploadError}
        </span>
      ) : null}
    </span>
  );
}
