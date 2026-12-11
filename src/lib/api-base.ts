/** Base URL for API calls. Empty = same-origin (local dev / monolith). Set NEXT_PUBLIC_API_URL when the frontend is served from Cloudflare and the API lives on Vultr. */
export const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : ""
  ).replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}
