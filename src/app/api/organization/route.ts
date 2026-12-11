import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()).optional(),
  phone: z.string().trim().max(32).optional(),
  description: z.string().trim().max(1000).optional(),
  logo: z
    .string()
    .max(300000)
    .refine(
      (value) =>
        value === "" ||
        value.startsWith("https://") ||
        /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value),
      { message: "Logo must be an https URL or a png/jpeg/webp/gif data URL" },
    )
    .optional(),
});

export async function PATCH(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { user } = await requireSession();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success)
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 422 }));
    const organization = await prisma.$transaction(async (tx) => {
      const updated = await tx.organization.update({
        where: { id: user.organizationId },
        data: parsed.data,
      });
      await tx.auditLog.create({
        data: { organizationId: user.organizationId, actorId: user.id, action: "ORGANIZATION_UPDATED", targetId: user.organizationId },
      });
      return updated;
    });
    return noStore(NextResponse.json({ organization }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    if (error && typeof error === "object" && "code" in error && (error as { code: string }).code === "P2002")
      return noStore(NextResponse.json({ error: "EMAIL_TAKEN" }, { status: 409 }));
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
