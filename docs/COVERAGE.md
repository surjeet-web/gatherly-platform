# Design Coverage Matrix

Status legend: **Implemented** = working route and shared components; **Documented** = catalog/spec exists but feature is future or not connected to live data; **N/A** = not applicable to this product; **Blocked** = requirement text is missing because the supplied prompt is truncated.

## Required design-atlas deliverables

| Deliverable | Status | Evidence |
|---|---|---|
| Typed tokens | Implemented | `design-system/tokens.ts`, `src/app/globals.css` |
| Named signature motions | Implemented | `design-system/motion.ts`; Reveal, Seal, Curtain |
| Motion variants V1–V10 | Documented | `design-system/motion.ts` |
| Component registry | Implemented | `design-system/component-registry.json` |
| Component specification cards | Generated on demand (not committed) | `npm run design:generate` |
| Screen registry | Implemented | `design-system/screen-catalog.json` |
| Screen specification cards | Generated on demand (not committed) | `npm run design:generate` |
| Provenance tags | Implemented | `provenance` on every catalog screen and component |
| Screen-entry/exit map | Implemented | `entry` and `exits` fields on every screen |
| Loading, empty, error, offline states | Implemented | Shared feedback primitives plus per-screen state specs |
| Accessibility contract | Implemented | Every screen and component card |
| Motion storyboards | Implemented | Every screen specification |
| Luxury test | Implemented | Every screen and component specification |
| Interactive design gallery | Implemented | `/design-atlas` |
| Side-by-side comparison | Implemented | `/design-atlas` compare tray |
| Motion pause control | Implemented | `/design-atlas` |
| Exportable audit | Implemented | `/design-atlas` JSON export |
| Coverage matrix | Implemented | This file |
| Product roadmap with future slots | Implemented | `docs/ROADMAP.md` |
| Agentic UX | N/A for release | Future agent screens R1–R2 are explicitly labeled |
| Real-time collaboration | N/A for release | Future team role slot F-15 |
| Social and commerce groups | N/A | Gatherly is a free event-management platform |
| Truncated prompt tail | Blocked | `Untitled.txt` ends mid-CSS at line 2129 |

## Group A–V audit

| Group | Applicability | Gatherly coverage |
|---|---|---|
| A — Welcome and onboarding | Applicable | Cinematic welcome, sign-up, checklist, guest browse |
| B — Authentication and access | Applicable | Sign in, recovery, session expiry, inactive account |
| C — Core navigation | Applicable | Dashboard, events, participants, analytics, settings, help, search |
| D — Detail and management | Applicable | Event overview, public page, edit, cancel, delete |
| E — Trust and community | Partially applicable | Share, report, safety, public organization profile |
| F — Creation and composition | Applicable | Wizard, landing builder, form builder, ticket manager |
| G — Registration and commerce | Applicable except paid commerce | Free ticket selection, processing, confirmation, QR ticket |
| H — Profile and preferences | Applicable | Profile, notifications, security, billing, data, closure |
| I — Search and filtering | Applicable | Global search, event filters, participant filters, no results |
| J — Overlays and contextual UI | Applicable | Dialogs, sheets, drawers, uploads, toasts |
| K — Delight and celebration | Applicable | First publish, first registration, milestones, digest |
| L — Notifications | Applicable | Inbox, registration alert, abandoned-registration resume |
| M — Data and insights | Applicable | Portfolio insights, trends, channels, participant answers |
| N — Communication | Partially applicable | Email templates and support; no in-product chat |
| O — Onboarding and support | Applicable | Support, ticket status, terms, privacy |
| P — Responsive behavior | Applicable | Mobile, tablet, large text, RTL specification |
| Q — System and resilience | Applicable | Offline, maintenance, 404, permissions, storage, throttling |
| R — Future and emerging | Documented | AI copy, smart schedule, teams, native app |
| S — Agentic UX | N/A for release | Future-only surfaces are labeled; no autonomous actions |
| T — Luxury and brand | Applicable | Splash, editorial hero, seal, farewell |
| U — Real-time multiplayer | N/A for release | Single-organizer workspace; no collaborative cursors |
| V — Transitions | Applicable | Hero transition, curtain, depth, sheet expansion |

## Core functional modules

| Module | UI | Server contract | Validation |
|---|---|---|---|
| 1 Organization auth | Implemented demo flow | Implemented API/auth helpers | Unit + build required |
| 2 Organization dashboard | Implemented | Organization-scoped queries | Unit + browser required |
| 3 Event creation | Implemented four-step wizard | Validated event action | Unit + browser required |
| 4 Landing page builder | Implemented | Section mutation contract | Browser + API required |
| 5 Form builder | Implemented | Dynamic answer validation | Unit + browser required |
| 6 Tickets and capacity | Implemented | Serializable capacity transaction | Unit + integration required |
| 7 Publishing and public link | Implemented | Publish ownership check | API required |
| 8 Participant registration | Implemented demo flow | Registration transaction + email adapter | Integration required |
| 9 Event dashboard | Implemented | Scoped participant query and CSV | API required |
| 10 Admin | Implemented bonus UI | Admin-only moderation contract | API required |
| 11 UI/UX | Implemented | N/A | Accessibility + browser required |
