import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { NextResponse } from "next/server";
import { noStore } from "@/server/security";

const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain",
};

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  // Reject traversal explicitly: no separators, no dot segments.
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || name.includes("..")) {
    return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
  }
  const ext = extname(name).toLowerCase();
  if (!TYPES[ext]) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
  const dir = process.env.UPLOAD_DIR || join(process.cwd(), "data", "uploads");
  try {
    const bytes = await readFile(join(dir, name));
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": TYPES[ext],
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
        "Content-Disposition": `inline; filename="${name}"`,
      },
    });
  } catch {
    return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
  }
}
