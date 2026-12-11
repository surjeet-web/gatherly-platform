import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { eventPatchSchema } from "@/server/validation";
import { csrfOriginOK, noStore } from "@/server/security";
import { eventInclude, getOwnedEvent } from "@/server/tenant";
import { getSession } from "@/server/auth";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) { if (!csrfOriginOK(request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 })); try { const { user } = await requireSession(); const { id } = await context.params; const existing = await getOwnedEvent(user.organizationId, id); if (!existing) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })); const rawBody = (await request.json().catch(() => null)) as Record<string, unknown> | null; const parsed = eventPatchSchema.safeParse(rawBody); if (!parsed.success) return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: parsed.error.flatten() }, { status: 422 })); const provided = new Set(Object.keys(rawBody || {})); const { formSettings, ...restAll } = parsed.data; const restData = Object.fromEntries(Object.entries(restAll).filter(([k]) => provided.has(k))); const data = { ...restData, theme: provided.has("theme") && parsed.data.theme ? JSON.stringify(parsed.data.theme) : undefined, formSettings: provided.has("formSettings") && formSettings ? JSON.stringify(formSettings) : undefined }; const event = await prisma.$transaction(async (tx) => { const updated = await tx.event.update({ where: { id }, data }); await tx.auditLog.create({ data: { organizationId: user.organizationId, actorId: user.id, action: "EVENT_UPDATED", targetId: id } }); return updated; }); return noStore(NextResponse.json({ event })); } catch (error) { if (error instanceof Error && error.message === "UNAUTHORIZED") return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })); return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 })); } }
export async function DELETE(_request: Request, context: Context) { if (!csrfOriginOK(_request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 })); try { const { user } = await requireSession(); const { id } = await context.params; const existing = await getOwnedEvent(user.organizationId, id); if (!existing) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })); await prisma.event.delete({ where: { id } }); await prisma.auditLog.create({ data: { organizationId: user.organizationId, actorId: user.id, action: "EVENT_DELETED", targetId: id } }); return noStore(NextResponse.json({ ok: true })); } catch (error) { if (error instanceof Error && error.message === "UNAUTHORIZED") return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })); return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 })); } }

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const session = await getSession();
    if (session) {
      const owned = await prisma.event.findFirst({ where: { id, organizationId: session.user.organizationId }, include: eventInclude });
      if (owned) return noStore(NextResponse.json({ event: owned }));
    }
    const published = await prisma.event.findFirst({
      where: { OR: [{ id }, { slug: id }], status: "PUBLISHED" },
      include: { sections: { orderBy: { position: "asc" } }, fields: { orderBy: { position: "asc" } }, tickets: { orderBy: { position: "asc" } } },
    });
    if (!published) return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    const DAY_MS = 86400000;
    const weekAgo = new Date(Date.now() - 7 * DAY_MS);
    const since = new Date(Date.now() - 13 * DAY_MS);
    since.setHours(0, 0, 0, 0);
    const [totalCount, recentCount, recentRegs] = await Promise.all([
      prisma.registration.count({ where: { eventId: published.id } }),
      prisma.registration.count({ where: { eventId: published.id, createdAt: { gte: weekAgo } } }),
      prisma.registration.findMany({ where: { eventId: published.id, createdAt: { gte: since } }, select: { name: true, createdAt: true }, orderBy: { createdAt: "desc" } }),
    ]);
    const byDay = new Map<string, number>();
    for (const r of recentRegs) {
      const key = r.createdAt.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + 1);
    }
    const dailyCounts = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(Date.now() - (13 - i) * DAY_MS);
      const key = day.toISOString().slice(0, 10);
      return { label: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }), count: byDay.get(key) ?? 0 };
    });
    return noStore(NextResponse.json({
      event: published,
      registrationCount: totalCount,
      recentCount,
      dailyCounts,
      // First names only: public social proof without exposing full identities.
      recentRegistrations: recentRegs.slice(0, 5).map((r) => ({ name: r.name.split(" ")[0] ?? "", createdAt: r.createdAt.toISOString() })),
    }));
  } catch {
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
