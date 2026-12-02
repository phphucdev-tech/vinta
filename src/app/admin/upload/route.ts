import { NextResponse } from "next/server";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { getSessionUser } from "@/server/session";
import { MAX_UPLOAD_BYTES, saveUploadedImage, UploadError } from "@/server/uploads";

/** Multipart overhead on top of the image itself. */
const BODY_SLACK_BYTES = 64 * 1024;

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const requestOrigin = new URL(request.url).origin;
  return origin === requestOrigin || origin === new URL(getEnv().SITE_URL).origin;
}

export async function POST(request: Request) {
  // Session cookies are SameSite=Lax, but an explicit Origin check keeps this endpoint CSRF-proof on its own.
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Cần đăng nhập quản trị." }, { status: 401 });

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_UPLOAD_BYTES + BODY_SLACK_BYTES) return NextResponse.json({ error: "Ảnh tối đa 3 MB." }, { status: 413 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn ảnh." }, { status: 400 });
    const url = await saveUploadedImage(file);
    logger.info("admin.upload", { adminId: user.id, url, bytes: file.size });
    return NextResponse.json({ url });
  } catch (error) {
    if (error instanceof UploadError) return NextResponse.json({ error: error.message }, { status: 400 });
    logger.error("admin.upload_failed", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Không lưu được ảnh." }, { status: 500 });
  }
}
