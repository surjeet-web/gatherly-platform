import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/server/prisma";
import { bodyTooLarge, clientKey, csrfOriginOK, noStore, rateLimit, sha256 } from "@/server/security";
import { sendResetEmail } from "@/server/mail";
import { env } from "@/server/env";
import { z } from "zod";

const schema = z.object({ email: z.string().trim().email().max(254) });

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  if (bodyTooLarge(request))
    return noStore(NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 }));
  const limit = await rateLimit(`forgot:${clientKey(request)}`, 5);
  if (!limit.success)
    return noStore(NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 }));
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return noStore(NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 422 }));
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (user) {
    try {
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    const token = randomBytes(32).toString("base64url");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const site = env().SITE_URL.replace(/\/$/, "");
    await sendResetEmail({
      to: user.email,
      name: user.name,
      resetUrl: `${site}/reset-password?token=${encodeURIComponent(token)}`,
    });
    await prisma.auditLog.create({
      data: { organizationId: user.organizationId, actorId: user.id, action: "PASSWORD_RESET_REQUESTED" },
    });
    } catch (error) {
      // Token/email failures must not reveal whether the account exists.
      console.error("Forgot-password delivery failed", error);
    }
  }
  // Always succeed to avoid account enumeration.
  return noStore(NextResponse.json({ ok: true }));
}
