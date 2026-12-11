import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth";
import { noStore } from "@/server/security";

export async function GET() {
  try {
    const { user } = await requireSession();
    return noStore(NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId },
      organization: user.organization,
    }));
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return noStore(NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }));
    }
    console.error("Session lookup failed", error);
    return noStore(NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 }));
  }
}
