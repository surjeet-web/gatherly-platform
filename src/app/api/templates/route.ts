import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { requireSession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";
import { z } from "zod";

const schema = z.object({
  kind: z.enum(["landing", "form"]),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  payload: z.array(z.unknown()).max(100),
});

export async function GET(request: Request) {
  try {
    const { user } = await requireSession();
    const kind = new URL(request.url).searchParams.get("kind");
    const [landing, form] = await Promise.all([
      kind !== "form"
        ? prisma.landingTemplate.findMany({ where: { organizationId: user.organizationId }, orderBy: { createdAt: "desc" } })
        : Promise.resolve([]),
      kind !== "landing"
        ? prisma.formTemplate.findMany({ where: { organizationId: user.organizationId }, orderBy: { createdAt: "desc" } })
        : Promise.resolve([]),
    ]);
    return noStore(NextResponse.json({
      landing: landing.map((t) => ({ id: t.id, kind: "landing" as const, name: t.name, description: t.description || "", payload: safeParse(t.sectionsJson), createdAt: t.createdAt.toISOString() })),
      form: form.map((t) => ({ id: t.id, kind: "form" as const, name: t.name, description: t.description || "", payload: safeParse(t.fieldsJson), createdAt: t.createdAt.toISOString() })),
    }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}

function safeParse(json: string) {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { user } = await requireSession();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success)
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: parsed.error.flatten() }, { status: 422 }));
    const data = parsed.data;
    if (JSON.stringify(data.payload).length > 200_000) {
      return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: "Template payload too large" }, { status: 422 }));
    }
    const template = await prisma.$transaction(async (tx) => {
      const created =
        data.kind === "landing"
          ? await tx.landingTemplate.create({
              data: { organizationId: user.organizationId, name: data.name, description: data.description || null, sectionsJson: JSON.stringify(data.payload) },
            })
          : await tx.formTemplate.create({
              data: { organizationId: user.organizationId, name: data.name, description: data.description || null, fieldsJson: JSON.stringify(data.payload) },
            });
      await tx.auditLog.create({
        data: { organizationId: user.organizationId, actorId: user.id, action: "TEMPLATE_CREATED", targetId: created.id, metadata: JSON.stringify({ kind: data.kind }) },
      });
      return created;
    });
    return noStore(NextResponse.json({ template: { id: template.id, kind: data.kind, name: template.name } }, { status: 201 }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED")
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
