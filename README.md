# Gatherly

Gatherly is a modular event-management platform for thoughtful organizers. It combines an editorial public event page, a no-code landing-page builder, dynamic registration forms, free ticket categories, participant management, analytics, and a platform-admin surface.

## What is included

- Design registries and generated specs live under `design-system/` and `docs/`; run `npm run lines` for the hand-written source inventory.
- Next.js App Router, React 19, strict TypeScript, and Tailwind CSS v4.
- Shared HTML/Tailwind components under `src/components`; screens compose these primitives rather than duplicating markup.
- 128-screen design catalog with state matrices, provenance, content, motion, accessibility, edge cases, and future hooks.
- 50 component specification cards.
- Interactive design atlas at `/design-atlas` with search, filtering, comparison, motion pause, live routes, and JSON export.
- Server-enforced organization scoping, Argon2id password hashing, signed HTTP-only sessions, CSRF origin checks, rate limiting, Zod validation, serializable registration transactions, and audit logs.
- Optional Resend confirmation email, optional Upstash distributed rate limiting, and real QR ticket generation.
- Unit, API-contract, catalog, and Playwright browser tests.
- GitHub Actions quality, security, and browser jobs.

> **Engineering deep-dive:** [`docs/ENGINEERING.md`](docs/ENGINEERING.md) documents the full architecture — runtime topology, database schema, every API route, auth/security model, the client sync engine, both builders, the landing-template system, workflows, environment setup, testing and deployment.

## Stack rationale

| Choice | Reason |
|---|---|
| Next.js 16 | Server rendering, route handlers, server actions, metadata, and a mature deployment ecosystem |
| React 19 | Component composition, stable client boundaries, and modern concurrent rendering |
| TypeScript strict | Domain contracts and compile-time safety across builders and APIs |
| Tailwind CSS v4 | Shared design tokens, utility-first composition, and a small runtime stylesheet |
| Prisma + SQLite | Fast local setup with relational integrity and a clear PostgreSQL migration path |
| Argon2id | Memory-hard password hashing suitable for production credentials |
| Zod | One validation contract for forms and server boundaries |
| jose | Standards-based signed session tokens |
| qrcode | Portable ticket check-in codes without an external image service |
| Vitest | Fast unit and contract tests |
| Playwright | Desktop and mobile workflow verification |

## Quick start

Requirements: Node.js 22.12+, npm 10+, Python 3 for design-document generation.

```bash
npm ci
cp .env.example .env
# Set SESSION_SECRET to at least 32 random characters.
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Demo credentials (local development only)

- Organizer: `hello@luminacollective.com` / `Gatherly2027!`
- Platform admin: set `SEED_ADMIN_PASSWORD`, run `npm run db:seed`, then sign in
  as `admin@gatherly.app` with that password.

The organizer exists only outside production, or when
`SEED_ORGANIZER_PASSWORD` is set. The admin is created only when
`SEED_ADMIN_PASSWORD` is set. Never keep a demo admin on a public deployment;
delete it or rotate its password before real users sign up. The interactive
workspace opens with a seeded local demo session, and the production
authentication API is available under `/api/auth/*`.

## Environment

See `.env.example`.

| Variable | Required | Purpose |
|---|---|---|
| `SITE_URL` | Yes | Canonical origin and CSRF comparison |
| `SESSION_SECRET` | Yes | Session JWT signing key, minimum 32 characters |
| `DATABASE_URL` | Yes | Prisma database connection |
| `RESEND_API_KEY` | No | Confirmation email delivery |
| `MAIL_FROM` | No | Verified sender address |
| `UPSTASH_REDIS_REST_URL` | No | Distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | No | Distributed rate limiting |
| `TRUST_PROXY` | No | Whether `X-Forwarded-For` is trusted |
| `SEED_ORGANIZER_PASSWORD` | No | Demo organizer password when seeding outside development |
| `SEED_ADMIN_PASSWORD` | No | Demo admin password when seeding outside development |

## Scripts

```bash
npm run dev             # Development server
npm run build           # Production build
npm run typecheck       # Strict TypeScript
npm run lint            # TypeScript + design audit
npm test                # Unit and contract tests
npm run test:e2e        # Desktop/mobile browser tests
npm run db:push         # Apply schema
npm run db:seed         # Seed demo organization and event
npm run design:generate # Regenerate catalog and specifications
npm run design:audit    # Validate registry integrity
npm run lines           # Verify source inventory
```

## Architecture

```text
src/
  app/                 Routes, route groups, layouts, API handlers
  components/
    ui/                Shared buttons, fields, tables, overlays, feedback
    layout/            Workspace and public shells
    features/          Event cards, form rendering, registration dialog
  features/            Product screens and workflows
  lib/                 Domain types, seed data, demo store, utilities
  server/              Auth, validation, tenant scope, security, transactions
design-system/         Tokens, motion, registries, contracts, catalog
docs/                  Coverage, specifications, roadmap, security, validation
prisma/                Relational schema and seed
tests/                 Unit and contract tests
e2e/                   Browser workflows
```

### Demo adapter and production API

The client store is API-first (`src/lib/store.tsx`): it hydrates from `/api/me` + `/api/events` and syncs edits back through the route handlers. A browser-local demo mode exists only when `NEXT_PUBLIC_DEMO_MODE=true` (local development and e2e); outside demo mode, auth and registration fail closed instead of inventing local data.

### Tenant isolation

Every organizer query starts from the authenticated organization ID:

- Events: `where: { organizationId }`
- Event detail: `where: { id, organizationId }`
- Participants: `where: { event: { organizationId } }`
- Mutations load the owned record before writing.
- Admin moderation checks the `ADMIN` role before writing.

The server never trusts an organization ID supplied by the browser.

### Registration transaction

The registration route validates the event, publication state, registration window, ticket, event capacity, category capacity, and every dynamic answer inside a serializable Prisma transaction. A unique public registration ID is generated before persistence. The transaction writes the registration, answers, and an audit event together.

## Database schema

The complete schema is `prisma/schema.prisma`. Main relationships:

```text
Organization 1 ── * User
Organization 1 ── * Event
Organization 1 ── * Session
Event         1 ── * PageSection
Event         1 ── * FormField
Event         1 ── * TicketCategory
Event         1 ── * Registration
Registration  1 ── * Answer
TicketCategory1 ── * Registration
```

## Features completed

- Organization sign-up and sign-in UI, plus production auth APIs.
- Dashboard, event list, four-step event creation, event detail, and event sub-tabs.
- Landing builder with add/remove/reorder/visibility, live preview, accent color, and font controls.
- Dynamic form builder with all required field types, options, required flags, and constraints.
- Free ticket categories, capacity, and registration windows.
- Publish, unpublish, close registration, cancel, and delete controls.
- Public event pages, dynamic registration, confirmation, printable QR ticket.
- Participant search, filters, details, and CSV export.
- Analytics, settings, help, and optional admin moderation UI/API.
- Responsive workspace, mobile drawer, reduced-motion styles, focus states, and system-state components.
- Design registries, component/screen specifications, motion system, coverage matrix, and roadmap.

## Features skipped or deferred

- Paid ticket commerce — intentionally out of scope because all registrations are free.
- Native iOS/Android applications — future slot F-16.
- Real-time multiplayer editing — future slot F-15.
- Autonomous AI actions — future agent surfaces require explicit approval.
- Production email delivery was not exercised without a Resend key.
- Production database deployment and distributed Redis were not exercised in this sandbox.
- The interactive UI still uses the demo adapter; production API wiring is documented above.

## Known issues and assumptions

- `Untitled.txt` ends mid-CSS at line 2129. The unseen tail cannot be recovered; all readable requirements are covered and the truncation is disclosed.
- SQLite is used for local development. Use PostgreSQL and connection pooling for production scale.
- Browser-local demo data is per browser and is not a substitute for server persistence.
- In-memory rate limiting is the no-Redis fallback; configure Upstash for multi-instance deployments.
- File upload UI is present; durable object storage is a deployment integration step.
- The production build was killed by the sandbox memory limit after successful compilation. CI includes the full build and browser jobs.

## Security documentation

- `docs/THREAT-MODEL.md`
- `docs/SECURITY-AUDIT.md`
- `docs/INCIDENT-RUNBOOK.md`
- `docs/VALIDATION.md`

## Design prompt provenance

The supplied reference HTML informed the reusable card, pill, table, modal, and list language. Every catalog entry carries provenance. Original screens extend the same grammar. Product-native future slots are explicitly labeled. Agentic UX and real-time multiplayer are marked N/A for the release rather than fabricated.
