import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { extname, join } from "node:path";
import { NextResponse } from "next/server";
import { clientKey, csrfOriginOK, noStore, rateLimit } from "@/server/security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain",
};

function uploadDir() {
  return process.env.UPLOAD_DIR || join(process.cwd(), "data", "uploads");
}

/** Verify magic bytes match the claimed extension (client mime is untrusted). */
function sniffMatches(bytes: Buffer, ext: string) {
  if (ext === ".pdf") return bytes.subarray(0, 5).toString("latin1") === "%PDF-";
  if (ext === ".png")
    return (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    );
  if (ext === ".jpg" || ext === ".jpeg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (ext === ".webp")
    return (
      bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
      bytes.subarray(8, 12).toString("latin1") === "WEBP"
    );
  if (ext === ".txt") return !bytes.subarray(0, 512).includes(0);
  return false;
}

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  const limit = await rateLimit(`upload:${clientKey(request)}`, 10);
  if (!limit.success)
    return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
  // Reject oversized bodies before buffering them into memory.
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_UPLOAD_BYTES + 64 * 1024) {
    return noStore(NextResponse.json({ error: "FILE_TOO_LARGE", maxBytes: MAX_UPLOAD_BYTES }, { status: 413 }));
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File))
    return noStore(NextResponse.json({ error: "FILE_REQUIRED" }, { status: 422 }));
  const ext = extname(file.name).toLowerCase();
  if (!UPLOAD_TYPES[ext])
    return noStore(NextResponse.json({ error: "UNSUPPORTED_FILE_TYPE" }, { status: 422 }));
  if (file.type && file.type !== UPLOAD_TYPES[ext])
    return noStore(NextResponse.json({ error: "FILE_TYPE_MISMATCH" }, { status: 422 }));
  if (file.size > MAX_UPLOAD_BYTES)
    return noStore(NextResponse.json({ error: "FILE_TOO_LARGE", maxBytes: MAX_UPLOAD_BYTES }, { status: 422 }));

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!sniffMatches(bytes, ext))
    return noStore(NextResponse.json({ error: "FILE_CONTENT_MISMATCH" }, { status: 422 }));

  const name = `${randomBytes(12).toString("hex")}${ext}`;
  try {
    const dir = uploadDir();
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), bytes);
  } catch (error) {
    console.error("Upload write failed", error);
    return noStore(NextResponse.json({ error: "UPLOAD_FAILED" }, { status: 500 }));
  }
  return noStore(NextResponse.json({ url: `/api/uploads/${name}`, name: file.name }, { status: 201 }));
}
