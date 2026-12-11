import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { noStore } from "@/server/security";

export async function GET() {
  try {
    const { user } = await requireSession();
    if (user.role !== "ADMIN") return noStore(NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }));
    const [organizations, reports, counts] = await Promise.all([
      prisma.organization.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.report.findMany({ include: { event: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } }),
      prisma.event.groupBy({ by: ["organizationId"], _count: true }),
    ]);
    const eventCounts = new Map(counts.map((c) => [c.organizationId, c._count]));
    return noStore(NextResponse.json({
      organizations: organizations.map((o) => ({ ...o, eventCount: eventCounts.get(o.id) || 0 })),
      reports: reports.map((r) => ({ id: r.id, eventId: r.eventId, eventName: r.event.name, reason: r.reason, details: r.details || "", status: r.status, createdAt: r.createdAt.toISOString() })),
    }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
