import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { hashPassword } from "@/server/auth";
import { bodyTooLarge, clientKey, csrfOriginOK, noStore, rateLimit, sha256 } from "@/server/security";
import { passwordSchema } from "@/server/validation";
import { z } from "zod";

const schema = z.object({
  token: z.string().min(16).max(200),
  password: passwordSchema,
});

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  if (bodyTooLarge(request))
    return noStore(NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 }));
  const limit = await rateLimit(`reset:${clientKey(request)}`, 5);
  if (!limit.success)
    return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return noStore(NextResponse.json({ error: "VALIDATION_ERROR", issues: parsed.error.flatten() }, { status: 422 }));

  try {
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(parsed.data.token) },
      include: { user: { select: { id: true, organizationId: true } } },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return noStore(NextResponse.json({ error: "INVALID_OR_EXPIRED_TOKEN" }, { status: 400 }));
    }

    const passwordHash = await hashPassword(parsed.data.password);
    let consumed = false;
    await prisma.$transaction(async (tx) => {
      // Atomic consume: only one concurrent request can flip usedAt.
      const updated = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (updated.count === 0) return;
      consumed = true;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      // Any other outstanding reset links for this user die with this reset.
      await tx.passwordResetToken.deleteMany({
        where: { userId: record.userId, usedAt: null },
      });
      await tx.session.deleteMany({ where: { userId: record.userId } });
      await tx.auditLog.create({
        data: { organizationId: record.user.organizationId, actorId: record.userId, action: "PASSWORD_RESET_COMPLETED" },
      });
    });
    if (!consumed) {
      return noStore(NextResponse.json({ error: "INVALID_OR_EXPIRED_TOKEN" }, { status: 400 }));
    }
    return noStore(NextResponse.json({ ok: true }));
  } catch (error) {
    console.error("Password reset failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
