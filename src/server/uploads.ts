import "server-only";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/server/env";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const UPLOAD_URL_PREFIX = "/uploads/";
/** Generated names only: random hex plus a known extension, so no path tricks survive. */
export const UPLOAD_NAME_PATTERN = /^[a-f0-9]{24}\.(jpg|png|webp|gif|avif)$/;

interface ImageKind {
  extension: string;
  contentType: string;
  matches: (head: Buffer) => boolean;
}

const ascii = (head: Buffer, start: number, text: string) => head.subarray(start, start + text.length).toString("latin1") === text;

// Sniffed from magic bytes; the browser-supplied MIME type and file name are ignored. SVG is refused (scriptable).
const IMAGE_KINDS: readonly ImageKind[] = [
  { extension: "jpg", contentType: "image/jpeg", matches: (h) => h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff },
  { extension: "png", contentType: "image/png", matches: (h) => h[0] === 0x89 && ascii(h, 1, "PNG") },
  { extension: "gif", contentType: "image/gif", matches: (h) => ascii(h, 0, "GIF8") },
  { extension: "webp", contentType: "image/webp", matches: (h) => ascii(h, 0, "RIFF") && ascii(h, 8, "WEBP") },
  { extension: "avif", contentType: "image/avif", matches: (h) => ascii(h, 4, "ftypavif") || ascii(h, 4, "ftypavis") },
];

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

export function uploadDir(): string {
  // Runtime data path: keep the bundler from tracing the whole repo through it.
  return path.resolve(/*turbopackIgnore: true*/ getEnv().UPLOAD_DIR);
}

export function detectImage(bytes: Buffer): ImageKind | null {
  return IMAGE_KINDS.find((kind) => kind.matches(bytes)) ?? null;
}

export function contentTypeFor(fileName: string): string {
  const extension = path.extname(fileName).slice(1);
  return IMAGE_KINDS.find((kind) => kind.extension === extension)?.contentType ?? "application/octet-stream";
}

/** Stores an uploaded image under a random name and returns its public URL. */
export async function saveUploadedImage(file: File): Promise<string> {
  if (file.size === 0) throw new UploadError("Tệp rỗng.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Ảnh tối đa 3 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = detectImage(bytes);
  if (!kind) throw new UploadError("Chỉ nhận ảnh JPG, PNG, WebP, GIF hoặc AVIF.");
  const fileName = `${randomBytes(12).toString("hex")}.${kind.extension}`;
  const directory = uploadDir();
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ directory, fileName), bytes, { flag: "wx" });
  return `${UPLOAD_URL_PREFIX}${fileName}`;
}
