import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { clientKey, csrfOriginOK, noStore, rateLimit } from "@/server/security";
import { z } from "zod";

const schema = z.object({
  eventId: z.string().min(1),
  reason: z.string().trim().min(2).max(160),
  details: z.string().trim().max(2000).optional(),
});

export async function POST(request: Request) {
  if (!csrfOriginOK(request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  const limit = await rateLimit(`report:${clientKey(request)}`, 6);
  if (!limit.success) return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 422 }));
    const event = await prisma.event.findFirst({ where: { id: parsed.data.eventId, status: "PUBLISHED" } });
    if (!event) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    const report = await prisma.report.create({ data: { eventId: parsed.data.eventId, reason: parsed.data.reason, details: parsed.data.details || "" } });
    return noStore(NextResponse.json({ report }, { status: 201 }));
  } catch {
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
