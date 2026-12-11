# Security Audit

## Implemented controls

- Environment variables validated at runtime.
- Argon2id password hashing with memory cost 19,456 and time cost 2.
- Signed HS256 session JWT with seven-day expiry.
- Server-side session record keyed by token hash.
- HTTP-only, SameSite=Lax cookies; Secure in production.
- Timing-safe token comparison helper.
- Origin checks on mutations.
- Sliding-window rate limiting with optional Upstash Redis.
- Zod validation for auth, event, field, ticket, and registration payloads.
- Organization-scoped Prisma queries for events and participants.
- Ownership check before event mutation.
- Admin role check before moderation.
- Serializable registration transaction with dynamic answer validation.
- Audit logs for authentication, event mutation, registration, and moderation.
- Private no-store headers for API responses.
- Security headers and nonce CSP in `proxy.ts` and `next.config.ts`.
- No user-controlled outbound fetch URLs.
- CI dependency audit and committed-secret scan.

## Verification required before production

- Run the full CI suite on a clean Node 22 environment.
- Execute cross-organization IDOR tests against a real database.
- Inspect rendered CSP and confirm Next.js nonce propagation.
- Verify secure cookies behind the production TLS proxy.
- Configure Upstash and test distributed limits across instances.
- Configure Resend and verify delivery, bounce, and suppression handling.
- Add durable object-storage scanning for uploads.
- Add email verification and password-reset token persistence.
- Add centralized structured logging and alerting.
- Run an external penetration test.

## Honest limitations

This audit is a code-level review, not a certification. No production deployment or external security assessment was performed. The browser-local demo adapter is not a server isolation boundary. The visible prompt is truncated, so unseen security requirements cannot be claimed as satisfied.
