import { NextResponse, type NextRequest } from "next/server";
const SITE_HOST = new URL(process.env.SITE_URL || "http://localhost:3000").host;
function csp(nonce: string) {
  return [
    "default-src 'self'",
    // React dev mode (and Turbopack HMR) requires eval(); production does not.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com",
    "font-src 'self' data:",
    `connect-src 'self'${process.env.NEXT_PUBLIC_API_URL ? ` ${new URL(process.env.NEXT_PUBLIC_API_URL).origin}` : ""} https://*.workers.dev`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests"
  ].join("; ");
}
const SITE_ORIGIN = new URL(process.env.SITE_URL || "http://localhost:3000").origin;
const API_HOST = process.env.NEXT_PUBLIC_API_URL
  ? new URL(process.env.NEXT_PUBLIC_API_URL).host
  : null;

export function proxy(request: NextRequest) {
  // Never intercept dev HMR/assets — doing so breaks the upgrade handshake.
  if (request.nextUrl.pathname.startsWith("/_next/")) return NextResponse.next();
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  // CORS for the split deployment (frontend on Cloudflare -> API on Vultr):
  // same-site subdomain calls are credentialed; echo the trusted origin.
  const origin = request.headers.get("origin");
  const corsOrigin = origin && origin === SITE_ORIGIN ? origin : null;
  if (request.method === "OPTIONS" && corsOrigin) {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      },
    });
  }
  if (
    host &&
    !isApi &&
    host !== SITE_HOST &&
    host !== API_HOST &&
    !host.endsWith(".workers.dev") &&
    process.env.NODE_ENV === "production"
  ) {
    return NextResponse.redirect(new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${SITE_HOST}`), 308);
  }
  const nonce = btoa(crypto.randomUUID());
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp(nonce));
  if (corsOrigin) {
    response.headers.set("Access-Control-Allow-Origin", corsOrigin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
