import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { hash, verify } from "@node-rs/argon2";
import { prisma } from "@/server/prisma";
import { env } from "@/server/env";
import { sha256 } from "@/server/security";
const COOKIE = "gatherly_session";
function secret() { return new TextEncoder().encode(env().SESSION_SECRET); }
export async function hashPassword(password: string) { return hash(password, { memoryCost: 19_456, timeCost: 2, outputLen: 32 }); }
export async function verifyPassword(password: string, stored: string) { try { return await verify(stored, password); } catch { return false; } }
const SPLIT_DEPLOY = Boolean(process.env.NEXT_PUBLIC_API_URL);
export async function createSession(userId: string, organizationId: string) { const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); const jwt = await new SignJWT({ userId, organizationId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret()); await prisma.session.create({ data: { tokenHash: sha256(jwt), userId, organizationId, expiresAt } }); (await cookies()).set(COOKIE, jwt, { httpOnly: true, secure: process.env.NODE_ENV === "production" || SPLIT_DEPLOY, sameSite: SPLIT_DEPLOY ? "none" : "lax", path: "/", expires: expiresAt }); }
export async function getSession() { const token = (await cookies()).get(COOKIE)?.value; if (!token) return null; try { const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] }); if (!payload.userId || !payload.organizationId) return null; const record = await prisma.session.findUnique({ where: { tokenHash: sha256(token) } }); if (!record || record.expiresAt < new Date()) return null; if (record.userId !== String(payload.userId) || record.organizationId !== String(payload.organizationId)) return null; const user = await prisma.user.findFirst({ where: { id: String(payload.userId), organizationId: String(payload.organizationId), organization: { active: true } }, select: { id: true, name: true, email: true, role: true, organizationId: true, organization: { select: { id: true, name: true, email: true, phone: true, description: true, logo: true, active: true } } } }); return user ? { user, session: record } : null; } catch (error) { const code = (error as { code?: string })?.code; if (!code?.startsWith("ERR_JWT") && !code?.startsWith("ERR_JWS")) console.error("Session verification failed", error); return null; } }
export async function requireSession() { const session = await getSession(); if (!session) throw new Error("UNAUTHORIZED"); return session; }
export async function destroySession() { const jar = await cookies(); const token = jar.get(COOKIE)?.value; if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } }); jar.delete(COOKIE); }
export function publicRegistrationId() { return `GR-${new Date().getFullYear()}-${randomBytes(8).toString("hex").toUpperCase()}`; }
