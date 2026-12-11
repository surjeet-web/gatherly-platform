import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { user } = await requireSession();
    if (user.role !== "ADMIN")
      return noStore(NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }));
    const { id } = await context.params;
    const event = await prisma.$transaction(async (tx) => {
      const updated = await tx.event.update({
        where: { id },
        data: { status: "CANCELLED", registrationOpen: false },
      });
      await tx.auditLog.create({
        data: {
          organizationId: updated.organizationId,
          actorId: user.id,
          action: "EVENT_TAKEN_DOWN",
          targetId: id,
        },
      });
      return updated;
    });
    return noStore(NextResponse.json({ event }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    if (error && typeof error === "object" && "code" in error && (error as { code: string }).code === "P2025")
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    console.error("Admin event takedown failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
