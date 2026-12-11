# Gatherly — Engineering Handbook

Everything about how this codebase works: stack, architecture, database,
APIs, auth/security, frontend state and sync, the design system, the
landing-template engine, the form engine, workflows, environment,
testing and deployment. Companion docs live in `docs/`
(`DESIGN-SYSTEM.md`, `SCREEN-SPECS.md`, `COMPONENT-SPECS.md`,
`THREAT-MODEL.md`, `SECURITY-AUDIT.md`, `COVERAGE.md`, `MOTION.md`,
`ROADMAP.md`, `INCIDENT-RUNBOOK.md`, `TRACEABILITY.md`).

---

## 1. System at a glance

```
                         ┌────────────────────────────────────────────┐
 Browser (Next.js React) │  App Router pages  →  feature screens     │
                         │  PlatformProvider (client store + API sync)│
                         └───────────────┬────────────────────────────┘
                              fetch (credentials: include, same-origin)
                         ┌───────────────▼────────────────────────────┐
 Next.js server          │  Route Handlers  /api/*                     │
 (Node 22, single app)   │  Zod validation → tenant-scoped services    │
                         │  Argon2 auth · JWT cookie + DB sessions     │
                         │  CSRF origin check · rate limiting · audit  │
                         └───────────────┬────────────────────────────┘
                              Prisma Client (type-safe SQL)
                         ┌───────────────▼────────────────────────────┐
 Database                │  SQLite dev.db (dev) / PostgreSQL (prod)    │
                         └─────────────────────────────────────────────┘
 External (optional)     Resend (email) · Upstash Redis (rate limits)
```

Two topologies share one codebase. Locally the app runs as a monolith:
one Next.js process serves pages and same-origin `/api/*`. The deployed
topology is split — the frontend runs as a Cloudflare Worker (OpenNext)
and the API/database run on a Vultr VPS; browser calls go cross-origin to
`NEXT_PUBLIC_API_URL` with credentialed CORS, and Worker server components
fetch the backend via `BACKEND_API_URL`. See `docs/DEPLOYMENT.md` (the
canonical deployment doc) for the live topology.

### Request lifecycle (authenticated mutation)

```
UI event → optimistic local state update (store)
        → debounced sync queue (per event id, serialized, retry ×2)
        → PATCH /api/events/[id]            (scalar fields)
          or PUT /api/events/[id]/builder    (fields/sections/tickets)
        → route handler: CSRF origin check → session (JWT verify + DB
          session row) → tenant ownership check → Zod validation
        → Prisma transaction → AuditLog row → JSON response (no-store)
```

Public (unauthenticated) writes — registration, report, forgot-password —
use the same pipeline minus the session, with per-IP rate limiting.

---

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Runtime | Node ≥ 22.12 | `engines` in `package.json`; Docker image is `node:22-alpine` |
| Framework | Next.js 16.5 (App Router, Turbopack dev) | React 19, `reactStrictMode`, server actions limited to 1 MB |
| Language | TypeScript (strict) | Path alias `@/* → src/*` |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"`, `@theme`) + hand-written CSS layers in `src/app/globals.css` | Design tokens are CSS variables (`--teal`, `--lime`, …) consumed by utilities and components |
| Fonts | Inter (UI, via `next/font`) · Geist (landing template display, `@font-face` from `public/landing-template/fonts`) | Inter weights 300–700 |
| Icons | `lucide-react` | Stroke icons throughout; template brand marks are inline SVG |
| Animation | `motion` (motion/react) + CSS keyframes | Page reveals, inspector accordions, sheet springs, gauge fills; `prefers-reduced-motion` respected globally |
| Client state | React Context store (`src/lib/store.tsx`) | Optimistic UI + debounced API sync + localStorage demo fallback |
| Server state | Prisma Client 6 | Type-safe queries, transactions with Serializable isolation for registrations |
| Database | SQLite (`file:./dev.db`) in development, PostgreSQL in production | Provider is one line in `prisma/schema.prisma` (`datasource db`) |
| Validation | Zod 4 (shared client/server contracts in `src/server/validation.ts`) | `eventSchema`, `eventPatchSchema`, `fieldSchema`, `registrationSchema`, auth schemas |
| Auth | Argon2 (`@node-rs/argon2`, memoryCost 19456) + JWT sessions (`jose`, HS256) + DB session rows | HttpOnly cookie `gatherly_session`, 7-day expiry |
| Security | Same-origin CSRF check, `no-store` cache headers, security headers in `next.config.ts` (HSTS, DENY frame, CORP/COOP, nosniff), Upstash sliding-window rate limiting with in-memory fallback | See §8 |
| Email | Resend HTTP API (`src/server/mail.ts`) | No-ops gracefully when `RESEND_API_KEY` is unset |
| QR codes | `qrcode` package | Confirmation/check-in ticket QRs (data URLs generated client-side) |
| Testing | Vitest (unit), `scripts/audit_design.py` (design registry lint), Playwright (e2e config) | `npm test`, `npm run lint`, `npm run test:e2e` |
| Deployment | Cloudflare Worker frontend (OpenNext) + Vultr VPS backend (Next standalone under systemd/Caddy) | Monolith `npm run dev` locally; see `docs/DEPLOYMENT.md` |

---

## 3. Repository map

```
src/
  app/
    globals.css                 design tokens + component CSS + template CSS (.tpl-*)
    layout.tsx                  fonts (Inter), providers, metadata
    page.tsx                    marketing welcome (S01)
    login/ signup/ forgot-password/      auth screens (S02–S04)
    (workspace)/                organizer shell routes (persistent sidebar)
      dashboard/ events/ participants/ analytics/ settings/ help/
      playbook/ design-atlas/ admin/
      events/new/               create-event wizard (S07)
      events/[id]/              overview, landing/, form/, tickets/,
                                participants/, settings/ (S08–S13)
    e/[slug]/                   public event page (S14, server-rendered from DB)
    confirmation/[id]/          ticket + QR (S15)
    checkin/[id]/               door check-in (S24)
    api/                        REST route handlers (see §7)
  components/
    ui/ primitives.tsx          Button/Card/Badge/Avatar/Input/Select/Switch/Progress
        navigation.tsx          Tabs, Breadcrumbs, PageHeader, NavLink, Pagination
        data-display.tsx        DataTable (sortable), StatCard, DefinitionList
        overlays.tsx            Modal, ConfirmDialog, Drawer (focus-trapped, portals)
        feedback.tsx            ToastProvider/useToast, Alert, EmptyState, Skeleton
        inspector.tsx           InspectorSection (animated accordion), Segmented,
                                SliderRow (drag/keyboard), ToggleRow — scene-builder panels
        bottom-sheet.tsx        BottomSheet (drag-to-dismiss, detents, handle)
    layout/ workspace-shell.tsx framed app shell: topbar, collapsible sidebar, search ⌘K,
                                notifications drawer, mobile drawer
            public-shell.tsx    public header/footer, BrandMark (dot-grid)
    features/ event-card.tsx
              form-renderer.tsx shared public/builder form renderer + validator
              registration-dialog.tsx public registration flow
              template-sections.tsx Cosmic template renderer (hero→ask)
              share-report-sheets.tsx SH10 share sheet, SH11 report, SH12 contact
              auto-form-sheet.tsx auto form builder approval sheet
  features/                     one folder per screen family (dashboard, events,
                                participants, settings, analytics, admin, help,
                                auth, public, playbook, design-atlas)
  lib/
    types.ts                    domain types (EventItem, FormField, PageSection…)
    seed.ts                     offline demo dataset (localStorage fallback)
    store.tsx                   client store + API sync engine (see §9)
    api-map.ts                  pure DB ⇄ frontend mappers (theme/options/conditions JSON)
    form-ai.ts                  prompt→form generator, tidy logic, template packs
    landing-ai.ts               auto landing-page generator (template sections)
    ephemeris.ts                approximate planetary longitudes for the sky section
    templates.ts                template-library client (API + localStorage fallback)
    utils.ts                    cn, slugify, formatDate, CSV, validation helpers
  server/
    prisma.ts                   PrismaClient singleton (global-cached in dev)
    env.ts                      Zod-validated environment (cached, empty-string tolerant)
    auth.ts                     password hashing, JWT sessions, cookie helpers
    security.ts                 sha256, safeEqual, CSRF origin, rate limiting, noStore
    tenant.ts                   organization-scoped queries (ownedEvents, eventInclude…)
    validation.ts               all Zod contracts
    registration.ts             transactional public registration (capacity-safe)
    mail.ts                     Resend wrappers (confirmation, reset)
prisma/
  schema.prisma                 data model (see §6)
  seed.ts                       idempotent demo seed (3 events, templates’ source data)
public/landing-template/        template assets (69 WebP cutouts) + Geist fonts
tests/                          Vitest suites
e2e/                            Playwright specs
scripts/                        design audit, catalog generation, line counts
design-system/, docs/           registries and design documentation
```

---

## 4. Frontend architecture

### 4.1 Routing (App Router)

Route groups: `(workspace)` wraps every organizer screen in
`WorkspaceShell` without affecting URLs. Event sub-pages
(`/events/[id]/landing|form|tickets|participants|settings`) are thin
pages delegating to `EventWorkspaceView`, which resolves the event from
the store and renders the matching feature screen. Landing/form builders
render **without** `EventShell` (full-bleed tools); the other event
pages render inside it (record header, process bar, pill tabs).

Public surfaces (`/e/[slug]`, `/confirmation/[id]`, `/checkin/[id]`,
auth) render outside the workspace shell with the public header/footer.

### 4.2 The client store and its sync engine (`src/lib/store.tsx`)

A single `PlatformProvider` holds `PlatformState` (organization, user,
events, registrations, notifications, organizations, reports,
authenticated). Two operating modes:

1. **API mode** (logged in): `hydrateFromApi()` loads `GET /api/me` +
   `GET /api/events` (with relations), mapped by `api-map.ts`.
2. **Demo mode** (API unreachable/401): state comes from `localStorage`
   (`gatherly_platform_v3`) or `seed.ts`, so the UI never dead-ends.

Writes are **optimistic + debounced**:

- `updateEvent(id, patch)` updates state instantly, merges the patch into
  a per-event pending queue, and schedules a flush after 700 ms.
- `flushSync` is serialized per event (in-flight guard), PATCHes scalar
  fields (`eventItemToPatch`), then PUTs the builder relations when the
  patch touches fields/sections/tickets (through `…/builder`), and
  retries up to twice with back-off on failure.
- `createEvent` POSTs, then builder-syncs the wizard-generated
  sections/fields/tickets, and returns the DB-mapped event (callers push
  the returned id, so URLs always use DB ids).
- `register` POSTs the public registration (falling back locally only on
  network/5xx), storing the returned `GR-…` public id.

### 4.3 Design system

- **Tokens** (`globals.css :root` + `@theme`): Sales-Hub palette —
  `--bg-outer #5f6068`, `--app #ececec`, `--lime #e3f58a`,
  `--lime-soft #f1f9c4`, `--teal #5e9c97`, `--teal-dark #3f7d78`,
  ink/muted/line scales, soft shadows (`--sh-1/--sh-2/--sh-in`),
  `--ease-reveal cubic-bezier(.22,1,.36,1)`.
- **Workspace shell**: full-viewport framed app — topbar (dot-grid brand,
  circular icon buttons, avatar), collapsible 200 px sidebar (circle-icon
  nav, lime active pill, org switcher, ⌘K search, launch checklist),
  mobile drawer.
- **Primitives**: pill buttons (ink primary, lime accent), underline
  inputs with teal focus, glass cards (`--card` rgba white), pill tabs
  (black active), status pills, tinted initial avatars.
- **Inspector** (`inspector.tsx`): animated accordion sections,
  sliding segmented control, draggable slider rows with tick marks,
  keyframe toggle buttons, toggle rows.
- **Template CSS** (`.tpl-*`): scoped port of the `landpage.zip`
  Cosmic Council design — Geist display type, mint/sage/coral palette,
  sun/cloud hero, orbit bento, sticky stacking rows, sky carousel,
  collage, giant ASK. Loaded globally but namespaced so it never
  collides with app styles.

---

## 5. Domain model (frontend types — `src/lib/types.ts`)

| Type | Key fields |
|---|---|
| `EventItem` | scalars + `theme{color,font,template}`, `formSettings{title,intro,submitLabel}`, `sections[]`, `fields[]`, `tickets[]`, banner/logo/video |
| `PageSection` | `type` (classic: about/schedule/speakers/sponsors/venue/faq/contact · template: hero/engine/bento/features/showcase/stack/rituals/sky/steps/cta/ask), `title`, `content`, `visible`, `position`. Template/classic-rich sections store **JSON in `content`** (`TemplateContent`: kicker/heading/accent/sub/body/ctas/image/stats/items[]) |
| `FormField` | `label`, `type`, `required`, `options[]`, min/max length & value, `placeholder`, `helpText`, `width` (half/full), `conditions[]` (`{field,operator,value}`) |
| `TicketCategory` | name, description, capacity, position (all tickets are free) |
| `Registration` | public id (`GR-YYYY-XXXXXXXX`), ticket, name/email/phone, `answers[]` |
| `FormSettings` | form title, intro, submit label |

---

## 6. Database (Prisma — `prisma/schema.prisma`)

SQLite in dev; switch `datasource.provider` to `postgresql` and
`DATABASE_URL` for production — all queries are provider-agnostic.

| Model | Purpose | Key relations / notes |
|---|---|---|
| `Organization` | tenant root | 1–n Users, Events, Sessions, AuditLogs, Landing/FormTemplates |
| `User` | organizer or `ADMIN` | unique email; Argon2 hash; belongs to one org |
| `Session` | DB-backed session rows | unique `tokenHash` (SHA-256 of JWT), expiry, cascades with user/org |
| `Event` | the gathering | unique `slug`; `theme`/`formSettings` JSON strings; `banner` index string; 1–n sections/fields/tickets/registrations/reports |
| `PageSection` | landing content | ordered by `position`; cascades on event delete |
| `FormField` | registration questions | `options`/`conditions` JSON strings; placeholder/helpText/width columns |
| `TicketCategory` | free ticket types | capacity enforced server-side |
| `Registration` | signup | unique `publicId` (printed on tickets/QR); answers; ticket FK is **restrict** — builder sync must upsert, never delete referenced tickets blindly |
| `Answer` | one field’s answer | `fieldId` is a plain string (no FK) so field ids survive builder rewrites |
| `Report` | public reports | FK to Event, moderation status |
| `AuditLog` | who did what | actor, action, target, JSON metadata |
| `LandingTemplate` / `FormTemplate` | reusable templates (§11) | org-scoped JSON payloads |

**Seed** (`npm run db:seed`, idempotent): Lumina Collective +
Avery Morgan (`hello@luminacollective.com / Gatherly2027!`), platform
admin (`admin@gatherly.app`, password from `SEED_ADMIN_PASSWORD`), other demo orgs,
3 events (FutureForward with the full Cosmic template seeded via
`buildTemplateSections`, Design Assembly draft, Builders Summit),
6 participants with answers, one open report.

Schema changes are applied with `npx prisma migrate dev` (creates a
migration) and deployed with `npx prisma migrate deploy`. `npm run db:push`
remains a local-dev shortcut only.

---

## 7. API reference

All responses are `Cache-Control: private, no-store`. Mutations require
a same-origin `Origin` header matching `SITE_URL` (CSRF guard) and, for
organizer routes, a valid session cookie. Errors: `{ error: CODE }`
with 401/403/404/409/422/429/500 as appropriate.

### Auth
| Route | Auth | Purpose |
|---|---|---|
| `POST /api/auth/signup` | public | Create org + user (transaction), set session cookie |
| `POST /api/auth/login` | public | Verify Argon2 password, create session |
| `POST /api/auth/logout` | any | Delete session row + cookie |
| `POST /api/auth/forgot-password` | public | Anti-enumeration reset request (audit-logged, emails if Resend configured) |

### Events & builder
| Route | Auth | Purpose |
|---|---|---|
| `GET /api/events` | organizer | Own events with sections/fields/tickets/registrations |
| `POST /api/events` | organizer | Create (seeds default about-section, name/email fields, general ticket) |
| `GET /api/events/[id]` | public/owner | Owner: full event · Visitor: published event by id **or slug**, sans registrations (+count) |
| `PATCH /api/events/[id]` | owner | Scalar patch — **only provided keys are written** (Zod defaults stripped) |
| `DELETE /api/events/[id]` | owner | Delete event (cascades) |
| `PUT /api/events/[id]/builder` | owner | Replace fields/sections/tickets in one transaction; tickets upsert-by-id to protect registration FKs |
| `POST /api/events/[id]/fields` · `/sections` · `/tickets` | owner | Append single items (tickets capacity-checked) |
| `PATCH /api/events/[id]/publish` | owner | Toggle published/registrationOpen |
| `GET /api/events/[id]/participants` | owner | CSV export (BOM, dynamic answer columns) |

### Registrations, reports, templates, admin
| Route | Auth | Purpose |
|---|---|---|
| `POST /api/registrations` | public | Transactional signup: window/capacity/ticket checks, per-field validation incl. conditional visibility, audit log, confirmation email |
| `GET /api/registrations/[id]` | public | Lookup by public-id or cuid (confirmation/check-in pages) |
| `POST /api/reports` | public | Public report intake |
| `GET/POST /api/templates` · `DELETE /api/templates/[id]` | organizer | Template library (§11), org-scoped |
| `GET /api/me` | organizer | Current user + organization |
| `PATCH /api/organization` | organizer | Update org profile/logo |
| `GET /api/admin/overview` | ADMIN | All orgs (+event counts) and reports |
| `PATCH /api/admin/organizations/[id]` | ADMIN | Activate/deactivate org |
| `PATCH /api/admin/events/[id]` | ADMIN | Take down event (unpublish + close) |

Rate limits (sliding window, per IP key): login 10/min, signup 5/min,
registration 8/min, report 6/min, forgot-password 5/min — Upstash
Redis when configured, in-memory otherwise.

---

## 8. Security model

- **Passwords**: Argon2id (`@node-rs/argon2`, m=19456, t=2). Never stored or logged in plaintext.
- **Sessions**: HS256 JWT (`jose`) in an `HttpOnly`, `SameSite=Lax`
  cookie (Secure in production), mirrored by a DB `Session` row keyed by
  SHA-256(token) — logout and expiry revoke server-side.
- **Tenancy**: every organizer query is scoped by `organizationId` from
  the session (never from the client); cross-tenant ids return 404.
- **CSRF**: mutating routes verify `Origin` against `SITE_URL`
  (`csrfOriginOK`), falling back to `Sec-Fetch-Site`.
- **Validation**: Zod contracts on every write; server re-validates
  registrations (required, email/phone formats, numeric ranges,
  choice membership, conditional visibility) inside a Serializable
  transaction, so capacity races cannot oversell a ticket.
- **Headers** (`next.config.ts`): HSTS, `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, COOP/CORP, `Permissions-Policy` denying
  camera/mic/geo/payment, referrer policy; workspace routes are
  `private, no-store`.
- **Audit**: logins, event CRUD, builder syncs, registrations,
  template/org changes and admin actions write `AuditLog` rows.

---

## 9. The two builders

### 9.1 Form builder (`/events/[id]/form`)
Three-pane tool: page/field rail (drag-reorder), canvas editor, scene
inspector. Features: 10 field types; per-field label/type/options/
placeholder/help text/width/required/length & number bounds;
**conditional logic** (persisted JSON, evaluated in preview, dialog and
server validation); linking; suggestions; **template packs**;
**Auto-build** sheet (prompt → keyword-generated proposals → review →
append/replace, `lib/form-ai.ts`); **Tidy form** (ordering + widths +
required basics); drag-elsewhere-to-add from the Elements palette;
live test-registration modal using the real `FormRenderer` +
`validateAnswers`; form-level settings (title/intro/submit label);
save-as-template. Readiness meter in the header.
`src/lib/form-ai.ts` is a deterministic, dependency-free generator —
the same code powers the wizard’s auto form. (An LLM-backed generator
can replace `generateFieldsFromPrompt` behind the same
`GeneratedField` contract.)

### 9.2 Landing builder (`/events/[id]/landing`)
CodeBler-style shell: layers/assets/media rail (drag-reorder, visibility
eyes), device stage (Desktop/Tablet/Mobile animated widths, dotted
canvas), right inspector: animated Page sliders (padding/gap/radius/
width), Section editor, Theme (accent/font/template), Publish toggles,
focus mode, autosave indicator.
- **Classic sections**: heading + copy, plus structured items editors
  for schedule/speakers/sponsors/FAQ.
- **Template sections**: `TemplateEditor` exposes every template field
  (kicker/heading/accent/body/CTAs+targets/artwork picker/stats/item
  lists) — content stored as JSON, rendered by `TemplateSection`.
- **Media picker** (SH13) and **Auto-build page** sheet
  (`buildTemplateSections` in `lib/landing-ai.ts`): prompt + style →
  hero/engine/bento/features/showcase/stack/rituals/sky/steps/CTA/ASK,
  append or replace.
- **Template library** (§11) save/apply lives here too.

### 9.3 Public rendering
`src/app/e/[slug]/page.tsx` fetches the published event **server-side
from Prisma** (seed-data fallback), renders the dark Gatherly hero
unless the first section is a template hero — in which case the Cosmic
template *is* the page (its own nav, parallax sun/clouds, scroll
reveals, orbit bento, live sky carousel from `lib/ephemeris.ts`
(approximate geocentric longitudes), stacking rows, collage CTA with
live Moon sign, giant ASK with mini-form). Registration opens the
shared `RegistrationDialog`, which posts to the API and routes to the
confirmation ticket (`/confirmation/[publicId]`, QR → `/checkin/[id]`).

---

## 10. Workflows (input → output)

1. **Create & publish**: wizard (details → media/capacity → **choose
   landing template** [Cosmic/Classic/Minimal or a saved template] +
   **choose form template** [Auto/Quick/Detailed/Workshop/Social or a
   saved form] → live preview) → `POST /api/events` + builder sync →
   publish redirects to the live public URL.
2. **Edit**: builders/settings autosave via the debounced sync engine;
   every change is DB-backed and survives reload.
3. **Register**: public page → dialog (client validation incl.
   conditional visibility) → `POST /api/registrations` (server
   re-validation, capacity transaction, audit, email) → confirmation
   with Seal animation + QR.
4. **Manage**: participants (search/filter/select/email/CSV), tickets
   (capacity-guarded), settings (publish toggles), dashboard action
   menu (open/share/duplicate/archive/delete), analytics (real
   registrations-per-day from the DB).
5. **Moderate**: admin overview (orgs/reports), activate/deactivate,
   take down — all audit-logged.

## 11. Template library

`LandingTemplate`/`FormTemplate` rows (org-scoped JSON:
`sectionsJson`/`fieldsJson`) via `/api/templates`. The builders’
**Templates** sheets save the current design and apply saved ones
(append/replace, ids remapped); the wizard step 3 lists saved templates
as first-class choices next to the built-in Cosmic/Classic/Minimal and
form presets. Unreachable-API fallback stores templates in localStorage
and merges by kind, so the feature degrades gracefully offline.

## 12. Environment

| Variable | Required | Purpose |
|---|---|---|
| `SITE_URL` | yes | Canonical origin; CSRF + server-action allowlist (use the real port, e.g. `http://localhost:9000` in dev) |
| `SESSION_SECRET` | yes (≥32 chars) | JWT signing secret |
| `DATABASE_URL` | yes | `file:./dev.db` locally; Postgres URL in production |
| `RESEND_API_KEY`, `MAIL_FROM` | optional | Confirmation/reset email; absent = email no-ops, rest works |
| `UPSTASH_REDIS_REST_URL/TOKEN` | optional | Distributed rate limiting; absent = in-memory |
| `TRUST_PROXY` | optional | Trust `X-Forwarded-For` for client keys behind a proxy |

Setup:

```bash
cp .env.example .env        # fill SITE_URL + SESSION_SECRET (+ DATABASE_URL)
npm install
npx prisma generate
npx prisma db push          # create dev.db from schema
npm run db:seed             # demo org/users/events (see §6)
npm run dev -- -p 9000      # http://localhost:9000
```

Demo logins: organizer `hello@luminacollective.com / Gatherly2027!`;
admin `admin@gatherly.app` with the password from `SEED_ADMIN_PASSWORD`.

## 13. Testing & quality gates

- `npm run lint` — `tsc --noEmit` (strict) + `scripts/audit_design.py`
  (screen-catalog integrity: 128 screens / 50 components, unique IDs,
  required states).
- `npm test` — Vitest: catalog integrity, validation contracts,
  security helpers (27 tests).
- `npm run test:e2e` — Playwright (desktop Chrome + iPhone 13 projects).
- Manual/browser journey suites used during development cover: auth
  (wrong/correct/signup/logout), wizard publish → live page →
  registration → confirmation/check-in, builder persistence across
  reload (placeholder, conditions, visibility, templates), CSV exports,
  admin moderation, mobile overflow.
- `npm run build` — production build (also runs in Docker builder stage).

## 14. Deployment

Deployment is split (Cloudflare Worker + Vultr systemd/Caddy); see `docs/DEPLOYMENT.md` §1–2 for the exact commands and environment matrix. Production checklist:
PostgreSQL `DATABASE_URL` + `prisma migrate deploy`, strong
`SESSION_SECRET`, exact `SITE_URL` origin, Resend sender domain,
Upstash keys, and TLS termination in front (cookies become `Secure`).

## 15. Known limitations & roadmap

- Email is a no-op without Resend; password reset requests are
  audit-logged but no reset-token flow is implemented yet.
- Notifications are client-local (no Notification model/email digests).
- Media uploads store the file name/data-URL in the org record rather
  than object storage (plan NOW-02).
- The client store is API-first with an explicit opt-in demo fallback
  (`NEXT_PUBLIC_DEMO_MODE=true`): outside demo mode auth and registration
  fail closed. Prisma migrations now exist (`prisma/migrations/`); apply
  with `prisma migrate deploy`. Real billing remains out of scope (F-07).
- Next (plan §12): AI copy assistant (F-01), smart schedule builder
  (F-02), native share sheet parity (F-03), duplicate/archive
  (shipped), security center (F-08), notification center (F-11).
