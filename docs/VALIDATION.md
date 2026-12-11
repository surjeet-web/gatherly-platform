# Validation Record

Validation date: 2026-12-09.

## Passed

| Check | Command | Result |
|---|---|---|
| Prisma client | `npx prisma generate` | PASS — Prisma Client 6.19.3 |
| Strict TypeScript | `npm run typecheck` | PASS — no diagnostics |
| Unit and contract tests | `npm test` | PASS — 27 tests across 3 files |
| Design registry audit | `npm run design:audit` | PASS — 128 screens, 50 components |
| Source inventory | `npm run lines` | PASS — 53,154 lines across 118 files |
| Schema push | `DATABASE_URL=file:./dev.db npx prisma db push` | PASS |
| Demo seed | `DATABASE_URL=file:./dev.db npm run db:seed` | PASS |
| Dependency audit | `npm audit --omit=dev --audit-level=high --registry=https://registry.npmjs.org` | PASS — 0 vulnerabilities |
| Development home route | `curl http://127.0.0.1:3000/` | HTTP 200 |
| Development public event route | `curl http://127.0.0.1:3000/e/futureforward-2027` | HTTP 200 |

## Environment-limited checks

| Check | Result | Cause |
|---|---|---|
| Production build | FAILED — process killed with exit 137 | Sandbox memory limit; Turbopack compiled successfully before termination |
| Full development route smoke | PARTIAL — home and public event returned 200, then server SIGKILL | Sandbox memory limit |
| Playwright desktop/mobile suite | NOT RUN | Browser binaries not installed; sandbox memory constrained |
| Live API integration | NOT RUN | Development server terminated under memory pressure |
| Email delivery | NOT RUN | No Resend credential supplied |
| Distributed rate limiting | NOT RUN | No Upstash credential supplied |

## Test coverage detail

### Unit and contract tests

- Event validation: valid payload, unsafe slug, reversed registration dates, zero capacity.
- Field validation: required choice options, inverted length constraints, numeric range.
- Authentication: password strength, email normalization, organization name.
- Redirect safety: protocol-relative and backslash open redirects.
- Ticket validation: zero capacity.
- Security: timing-safe comparison, deterministic hashing, same-origin and cross-origin requests, no-store headers, rate limiting.
- Tenant isolation: organization-scoped event reads, composite event ownership, participant relation scoping.
- Catalog: minimum screen count, unique IDs, required states, shared component references, named motions, component registry size.

### Browser suite included but not executed here

`e2e/platform.spec.ts` covers 19 routes on desktop and mobile, the four-step event wizard, public registration, and design-atlas filtering. CI installs Chromium and runs this suite.

## Dependency note

The original Prisma 6.19.3 transitive dependency tree reported high-severity advisories in `deepmerge-ts` and `effect`. Package overrides pin patched compatible versions (`deepmerge-ts` 8.0.2 and `effect` 3.22.6). The lockfile audit now reports zero vulnerabilities. A clean install/build must still be repeated in CI because this sandbox killed the patched dependency install under memory pressure.

## Production gate

Do not deploy until the CI quality, security, and browser jobs pass on a clean Node 22 runner. In particular, verify the production build, CSP nonce propagation, cross-organization IDOR behavior against a real database, secure cookie behavior behind TLS, email delivery, and distributed rate limiting.
