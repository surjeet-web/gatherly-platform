import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";
import { z } from "zod";

const schema = z.object({ active: z.boolean() });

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
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 422 }));
    const organization = await prisma.$transaction(async (tx) => {
      const updated = await tx.organization.update({
        where: { id },
        data: { active: parsed.data.active },
      });
      await tx.auditLog.create({
        data: {
          organizationId: id,
          actorId: user.id,
          action: parsed.data.active ? "ORGANIZATION_ACTIVATED" : "ORGANIZATION_DEACTIVATED",
          targetId: id,
        },
      });
      return updated;
    });
    return noStore(NextResponse.json({ organization }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    if (error && typeof error === "object" && "code" in error && (error as { code: string }).code === "P2025")
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    console.error("Admin organization update failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
