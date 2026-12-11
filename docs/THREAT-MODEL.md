# Threat Model

## Assets

- Organization identity and credentials.
- Participant names, email addresses, phone numbers, and form answers.
- Event content, ticket capacity, and publication state.
- Session tokens and organization permissions.
- Platform moderation and audit history.

## Trust boundaries

1. Browser to Next.js route handler.
2. Public registration endpoint to database transaction.
3. Organizer session to organization-scoped data.
4. Platform admin role to moderation actions.
5. Server to Resend and Upstash.
6. Build environment to production deployment.

## Threats and controls

| Threat | Control | Residual risk |
|---|---|---|
| Cross-organization IDOR | Every query includes authenticated organization ID; mutations load owned record first | Regression requires tests and review |
| Credential stuffing | Rate limiting, Argon2id, generic login errors | Add CAPTCHA at scale |
| Session theft | HTTP-only, SameSite=Lax, secure cookies in production, hashed server session records | XSS must remain prevented |
| CSRF | Origin comparison and SameSite cookies | Non-browser clients need explicit token design |
| SQL injection | Prisma parameterized queries | Raw SQL requires review |
| XSS | React escaping, CSP nonce, no dangerous HTML rendering | Uploaded SVG requires sanitization |
| Overselling | Serializable transaction with event and category capacity checks | Database-specific contention behavior |
| Public data leakage | Private no-store responses and organization-scoped DTOs | Client-side demo data is browser-local only |
| Email abuse | Fixed Resend origin, no user-controlled fetch URL | Provider-side suppression required |
| Privilege escalation | Server role check for admin mutations | Role assignment is seed/deployment controlled |
| Resource exhaustion | Request limits, rate limiting, bounded strings and arrays | Add WAF and queueing at scale |
| Secret exposure | Environment validation and CI secret scan | Rotate any exposed secret immediately |

## Public registration abuse

Registration is intentionally public. Controls include origin checks, per-client rate limits, bounded input lengths, dynamic field validation, consent, capacity checks, and audit logging. Add bot mitigation and email verification before high-profile launches.

## Out of scope

- DDoS absorption at the application layer.
- Payment card data; Gatherly does not process payments.
- Native mobile secure storage.
- User-uploaded active HTML or SVG rendering.
