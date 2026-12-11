import type { DbEvent } from "@/lib/api-map";

export interface BackendEventResponse {
  event: DbEvent;
  registrationCount: number;
  recentCount: number;
  dailyCounts: { label: string; count: number }[];
  recentRegistrations: { name: string; createdAt: string }[];
}

export function backendBaseUrl(): string {
  return (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ""
  ).replace(/\/$/, "");
}

export function hasRemoteBackend(): boolean {
  return backendBaseUrl().length > 0;
}

/** Fetch a published event (by id or slug) from the Vultr backend API. */
export async function fetchBackendEvent(
  slugOrId: string,
): Promise<BackendEventResponse | null> {
  const base = backendBaseUrl();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/events/${encodeURIComponent(slugOrId)}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return (await res.json()) as BackendEventResponse;
  } catch {
    return null;
  }
}

export async function fetchBackendFeatured(): Promise<BackendEventResponse | null> {
  const base = backendBaseUrl();
  if (!base) return null;
  // Prefer the FutureForward slug, fall back to the public events list.
  for (const path of [
    "/api/events/futureforward-2027",
    "/api/public/featured",
  ]) {
    try {
      const res = await fetch(`${base}${path}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 30 },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) return (await res.json()) as BackendEventResponse;
    } catch {
      /* try next */
    }
  }
  return null;
}
