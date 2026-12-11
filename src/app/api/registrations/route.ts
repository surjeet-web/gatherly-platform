import { NextResponse } from "next/server";
import { registerParticipant } from "@/server/registration";
import { bodyTooLarge, clientKey, csrfOriginOK, noStore, rateLimit } from "@/server/security";

export async function POST(request: Request) {
  if (!csrfOriginOK(request))
    return noStore(NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 }));
  if (bodyTooLarge(request))
    return noStore(NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 }));
  const limit = await rateLimit(`registration:${clientKey(request)}`, 8);
  if (!limit.success)
    return noStore(NextResponse.json({ error: "RATE_LIMITED", retryAt: limit.reset }, { status: 429 }));
  const parsed = await request.json().catch(() => null);
  if (parsed === null)
    return noStore(NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }));
  try {
    const result = await registerParticipant(parsed);
    if ("error" in result) {
      const status =
        result.error === "VALIDATION_ERROR"
          ? 422
          : result.error === "SOLD_OUT" || result.error === "DUPLICATE_REGISTRATION"
            ? 409
            : result.error === "INTERNAL_ERROR"
              ? 500
              : 400;
      return noStore(NextResponse.json(result, { status }));
    }
    return noStore(NextResponse.json({ registration: result.registration }, { status: 201 }));
  } catch (error) {
    console.error("Registration failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
