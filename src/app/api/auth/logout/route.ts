import { NextResponse } from "next/server";
import { destroySession } from "@/server/auth";
import { csrfOriginOK, noStore } from "@/server/security";
export async function POST(request: Request) { if (!csrfOriginOK(request)) return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 })); try { await destroySession(); } catch (error) { console.error("Logout failed", error); return noStore(NextResponse.json({ error: "LOGOUT_FAILED" }, { status: 500 })); } return noStore(NextResponse.json({ ok: true })); }
