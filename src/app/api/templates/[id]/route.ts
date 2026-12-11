import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "form" && kind !== "landing") {
    return noStore(NextResponse.json({ error: "INVALID_KIND" }, { status: 400 }));
  }
  try {
    const { user } = await requireSession();
    const { id } = await context.params;
    const count = await prisma.$transaction(async (tx) => {
      const result =
        kind === "form"
          ? await tx.formTemplate.deleteMany({
              where: { id, organizationId: user.organizationId },
            })
          : await tx.landingTemplate.deleteMany({
              where: { id, organizationId: user.organizationId },
            });
      if (result.count > 0) {
        await tx.auditLog.create({
          data: { organizationId: user.organizationId, actorId: user.id, action: "TEMPLATE_DELETED", targetId: id, metadata: JSON.stringify({ kind }) },
        });
      }
      return result.count;
    });
    if (count === 0)
      return noStore(NextResponse.json({ error: "NOT_FOUND" }, { status: 404 }));
    return noStore(NextResponse.json({ ok: true }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    console.error("Template delete failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
