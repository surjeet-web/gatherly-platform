import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";
import { getOwnedEvent } from "@/server/tenant";
import { z } from "zod";

const fieldSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().trim().min(2).max(160),
  type: z.enum(["SHORT", "LONG", "EMAIL", "PHONE", "NUMBER", "DROPDOWN", "RADIO", "CHECKBOX", "DATE", "FILE"]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(120)).max(50).default([]),
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().positive().optional(),
  minValue: z.number().int().optional(),
  maxValue: z.number().int().optional(),
  position: z.number().int().nonnegative().default(0),
  placeholder: z.string().max(160).optional(),
  helpText: z.string().max(500).optional(),
  width: z.enum(["half", "full"]).optional(),
  conditions: z.array(z.object({ field: z.string().max(80), operator: z.enum(["Equals", "Does not equal", "Is empty"]), value: z.string().max(500) })).max(20).optional(),
}).refine(
  (value) => !["DROPDOWN", "RADIO", "CHECKBOX"].includes(value.type) || value.options.length > 0,
  { message: "Choice fields require at least one option", path: ["options"] },
);
const sectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.string().min(1).max(40),
  title: z.string().trim().min(1).max(160),
  content: z.string().max(10000).default(""),
  visible: z.boolean().default(true),
  position: z.number().int().nonnegative().default(0),
});
const ticketSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).optional(),
  capacity: z.number().int().min(1).max(1000000),
  position: z.number().int().nonnegative().default(0),
});
const schema = z.object({
  fields: z.array(fieldSchema).max(100).optional(),
  sections: z.array(sectionSchema).max(100).optional(),
  tickets: z.array(ticketSchema).max(50).optional(),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!csrfOriginOK(request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const owned = await getOwnedEvent(user.organizationId, id);
    if (!owned) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: parsed.error.flatten() }, { status: 422 }));
    const { fields, sections, tickets } = parsed.data;
    // Client-chosen section/field ids must not belong to another event.
    const claimedIds = [
      ...(sections ?? []).map((s2) => s2.id),
      ...(fields ?? []).map((f) => f.id),
    ];
    if (claimedIds.length) {
      const [foreignSection, foreignField] = await Promise.all([
        sections?.length ? prisma.pageSection.findFirst({ where: { id: { in: claimedIds }, eventId: { not: id } }, select: { id: true } }) : Promise.resolve(null),
        fields?.length ? prisma.formField.findFirst({ where: { id: { in: claimedIds }, eventId: { not: id } }, select: { id: true } }) : Promise.resolve(null),
      ]);
      if (foreignSection || foreignField) {
        return noStore(NextResponse.json({ error: "ID_CONFLICT", issues: "A section or field id belongs to a different event." }, { status: 422 }));
      }
    }
    if (!fields && !sections && !tickets) {
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: "Provide at least one of fields, sections, or tickets." }, { status: 422 }));
    }
    if (tickets) {
      // A ticket id from another event must never be renamed/re-capacitated here.
      const foreign = await prisma.ticketCategory.findFirst({
        where: { id: { in: tickets.map((t) => t.id) }, eventId: { not: id } },
        select: { id: true },
      });
      if (foreign) {
        return noStore(NextResponse.json({ error: "TICKET_ID_CONFLICT", issues: "A ticket id belongs to a different event." }, { status: 422 }));
      }
      const ticketTotal = tickets.reduce((sum, t) => sum + t.capacity, 0);
      if (ticketTotal > owned.capacity) {
        return noStore(NextResponse.json({ error: "TICKET_CAPACITY_EXCEEDS_EVENT", issues: `Ticket categories total ${ticketTotal} but event capacity is ${owned.capacity}.` }, { status: 422 }));
      }
      // Refuse to delete a ticket that already has registrations instead of
      // silently reassigning those registrations to another ticket.
      const incomingIds = new Set(tickets.map((t) => t.id));
      const existingTickets = await prisma.ticketCategory.findMany({ where: { eventId: id }, select: { id: true } });
      for (const existing of existingTickets) {
        if (incomingIds.has(existing.id)) continue;
        const regCount = await prisma.registration.count({ where: { ticketId: existing.id } });
        if (regCount > 0) {
          return noStore(NextResponse.json({ error: "TICKET_HAS_REGISTRATIONS", issues: "A ticket category with registrations cannot be deleted. Reduce its capacity to 0 instead." }, { status: 409 }));
        }
      }
    }
    try {
    await prisma.$transaction(async (tx) => {
      if (sections) {
        await tx.pageSection.deleteMany({ where: { eventId: id } });
        if (sections.length) await tx.pageSection.createMany({ data: sections.map((s) => ({ ...s, eventId: id })) });
      }
      if (fields) {
        // Registrations reference fields by id only (no FK), so keep ids stable when provided.
        await tx.formField.deleteMany({ where: { eventId: id } });
        if (fields.length) await tx.formField.createMany({ data: fields.map((f) => ({ id: f.id, label: f.label, type: f.type, required: f.required, options: JSON.stringify(f.options), minLength: f.minLength ?? null, maxLength: f.maxLength ?? null, minNumber: f.minValue ?? null, maxNumber: f.maxValue ?? null, placeholder: f.placeholder ?? null, helpText: f.helpText ?? null, width: f.width ?? "full", conditions: JSON.stringify(f.conditions ?? []), position: f.position, eventId: id })) });
      }
      if (tickets) {
        // Upsert by id so registrations keep their ticket FK intact.
        for (const t of tickets) {
          await tx.ticketCategory.upsert({
            where: { id: t.id },
            create: { id: t.id, name: t.name, description: t.description ?? null, capacity: t.capacity, position: t.position, eventId: id },
            update: { name: t.name, description: t.description ?? null, capacity: t.capacity, position: t.position },
          });
        }
        const incomingIds = new Set(tickets.map((t) => t.id));
        const existingTickets = await tx.ticketCategory.findMany({ where: { eventId: id }, select: { id: true } });
        for (const existing of existingTickets) {
          if (incomingIds.has(existing.id)) continue;
          await tx.ticketCategory.delete({ where: { id: existing.id } });
        }
      }
      await tx.auditLog.create({ data: { organizationId: user.organizationId, actorId: user.id, action: "EVENT_BUILDER_SYNCED", targetId: id } });
    });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && (error as { code: string }).code === "P2003") {
        return noStore(NextResponse.json({ error: "TICKET_HAS_REGISTRATIONS", issues: "A ticket category with registrations cannot be deleted." }, { status: 409 }));
      }
      throw error;
    }

    const event = await prisma.event.findUnique({ where: { id }, include: { sections: true, fields: true, tickets: true } });
    return noStore(NextResponse.json({ event }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    console.error(error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
