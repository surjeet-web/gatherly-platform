import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { clientKey, csrfOriginOK, noStore, rateLimit } from "@/server/security";

const PUBLIC_ID = /^GR-\d{4}-(?:[0-9A-F]{8}|[0-9A-F]{16})$/;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const limit = await rateLimit(`reg-lookup:${clientKey(request)}`, 20);
    if (!limit.success) return noStore(NextResponse.json({ error: "RATE_LIMITED", retryAt: limit.reset }, { status: 429 }));
    // Only the unguessable public ticket code may be used without a session.
    // Email and internal-id lookups are never exposed: they leak participant
    // PII to anyone who knows or guesses an identifier.
    if (!PUBLIC_ID.test(id)) {
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    }
    // Minimal public projection: ticket code is a bearer credential, so the
    // unauthenticated lookup never returns email/phone/form answers.
    const registration = await prisma.registration.findFirst({
      where: { publicId: id },
      select: {
        id: true, publicId: true, eventId: true, ticketId: true, name: true,
        consent: true, checkedInAt: true, createdAt: true,
        ticket: { select: { id: true, name: true, description: true, capacity: true, position: true } },
        event: {
          include: {
            sections: { orderBy: { position: "asc" } },
            fields: { orderBy: { position: "asc" } },
            tickets: { orderBy: { position: "asc" } },
          },
        },
      },
    });
    if (!registration) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    const { event, ...rest } = registration;
    return noStore(NextResponse.json({ registration: rest, event }));
  } catch {
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}

/** Mark a registration checked in. Organizer session for the owning org only. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!csrfOriginOK(request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const limit = await rateLimit(`checkin:${clientKey(request)}`, 30);
    if (!limit.success) return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
    const body = (await request.json().catch(() => null)) as { checkedIn?: unknown } | null;
    if (!body || typeof body.checkedIn !== "boolean") {
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 }));
    }
    const registration = await prisma.registration.findFirst({
      where: { OR: [{ publicId: id }, { id }] },
      include: { event: { select: { organizationId: true } } },
    });
    if (!registration || registration.event.organizationId !== user.organizationId) {
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    }
    const checkingIn = body.checkedIn;
    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.registration.update({
        where: { id: registration.id },
        data: { checkedInAt: checkingIn ? (registration.checkedInAt ?? new Date()) : null },
        include: { answers: true, ticket: true },
      });
      await tx.auditLog.create({
        data: { organizationId: user.organizationId, actorId: user.id, action: checkingIn ? "REGISTRATION_CHECKED_IN" : "REGISTRATION_CHECKED_OUT", targetId: registration.id },
      });
      return row;
    });
    return noStore(NextResponse.json({ registration: updated }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
