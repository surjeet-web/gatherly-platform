import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { sendContactEmail } from "@/server/mail";
import { bodyTooLarge, clientKey, csrfOriginOK, noStore, rateLimit } from "@/server/security";
import { z } from "zod";

const schema = z.object({
  eventId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(3).max(2000),
});

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  if (bodyTooLarge(request))
    return noStore(NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 }));
  const limit = await rateLimit(`contact:${clientKey(request)}`, 6);
  if (!limit.success)
    return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 422 }));
  try {
    const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId } });
    if (!event || event.status !== "PUBLISHED")
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    const sent = await sendContactEmail({
      to: event.contactEmail,
      fromName: parsed.data.name,
      fromEmail: parsed.data.email,
      eventName: event.name,
      message: parsed.data.message,
    });
    if (!sent.delivered) {
      console.error("Contact email not delivered", sent.reason, event.id);
      return noStore(NextResponse.json({ error: "EMAIL_UNAVAILABLE" }, { status: 503 }));
    }
    return noStore(NextResponse.json({ ok: true }));
  } catch (error) {
    console.error("Contact request failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
