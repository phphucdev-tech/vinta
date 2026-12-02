import fs from "node:fs/promises";
import path from "node:path";
import { contentTypeFor, UPLOAD_NAME_PATTERN, uploadDir } from "@/server/uploads";

/**
 * Uploads live outside public/ (in the data volume) because a standalone Next server only
 * serves files that existed at build time. Names are random, so responses never change.
 */
export async function GET(_request: Request, { params }: RouteContext<"/uploads/[file]">) {
  const { file } = await params;
  if (!UPLOAD_NAME_PATTERN.test(file)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(/*turbopackIgnore: true*/ uploadDir(), file));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentTypeFor(file),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response("Not found", { status: 404 });
    throw error;
  }
}
