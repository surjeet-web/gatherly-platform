# Deployment — Frontend on Cloudflare, Backend on Vultr

**Reference topology:**

- Frontend: Cloudflare Worker (OpenNext).
- Backend: Vultr VPS (systemd + Caddy; Docker Compose retained as an alternative).
- Backend `SITE_URL` = the frontend origin (CSRF/CORS); frontend
  `NEXT_PUBLIC_API_URL`/`BACKEND_API_URL` = the backend origin. Set these per
  environment; no live hosts are committed to this repository.

Topology:

```
Browser ──► Cloudflare Worker (Next.js SSR via OpenNext) ──► Vultr VPS
              example.com / www.example.com                    api.example.com
              ├── pages (SSR)                                  ├── /api/* (Next standalone)
              └── static assets                                  ├── Prisma + SQLite (/data volume)
                                                                 └── Caddy (HTTPS reverse proxy)
```

The frontend never touches the database. Server components fetch the
backend over HTTPS (`BACKEND_API_URL`); browser code calls the API
cross-origin (`NEXT_PUBLIC_API_URL`, cookies are cross-site-safe because
the API echoes credentialed CORS for the frontend origin (see `src/proxy.ts`) and sets `SameSite=Lax` cookies on its own subdomain — same registrable domain, so cookies flow cross-origin).

---

## 1. Vultr backend (one small VPS is enough)

### 1.1 Provision

1. Vultr → Deploy New Server → Ubuntu 24.04, 1–2 GB RAM plan, nearest region.
2. SSH in as root and install Docker:

```bash
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
adduser --disabled-password gatherly || true
usermod -aG docker gatherly
```

### 1.2 DNS first (so Caddy can get certificates)

In Cloudflare DNS for your zone, add:

| Type | Name | Value | Proxy |
|---|---|---|---|
| A | `api` | `<your-vultr-ip>` | **DNS only** (grey cloud — Caddy needs port 80 for ACME HTTP-01; if you later proxy it, switch Cloudflare SSL to *Full (Strict)*) |

### 1.3 Deploy the backend

> **Actual deployed method (this instance):** the VPS has ~1 GB RAM —
> building Next.js inside it OOMs. Build the standalone artifact
> locally, ship it, and run it under systemd + Caddy:
>
> ```bash
> sh scripts/deploy-vultr.sh   # local build → rsync → migrate deploy + seed → restart → verify
> ```
>
> The script is idempotent and includes the platform fixes this
> environment needs: Prisma `binaryTargets` includes
> `debian-openssl-3.0.x`, the Linux Argon2 binary replaces the macOS one
> from the local build, and an isolated Prisma CLI under
> `/opt/gatherly/prisma-cli` performs `migrate deploy` + seeding (the
> standalone bundle's Prisma CLI deps are incomplete).
> The systemd path in `scripts/deploy-vultr.sh` is the single supported
> backend deployment. Docker files were removed to avoid maintaining two
> divergent deploy paths for one app.


## 2. Cloudflare frontend (Workers via OpenNext)

### 2.1 Configure

In `wrangler.jsonc` set both vars to your backend origin:

```jsonc
"vars": {
  "NEXT_PUBLIC_API_URL": "https://api.example.com",
  "BACKEND_API_URL": "https://api.example.com"
}
```

Notes:
- `NEXT_PUBLIC_API_URL` is **baked in at build time** — rebuild after changing it.
- `BACKEND_API_URL` is read by Worker SSR pages at runtime.
- API routes bundled into the Worker are never invoked in this topology
  (the browser points at `api.<domain>` directly); their Prisma/Argon2
  imports produce harmless build warnings only.

### 2.2 Build + deploy

```bash
npm install
npm run cf:deploy        # scripts/cloudflare-build.sh + wrangler deploy
```

`scripts/cloudflare-build.sh` runs the OpenNext build with standalone
output enabled (`NEXT_OUTPUT_STANDALONE=1`). The CSP/CORS proxy lives at
`src/proxy.ts` — with a `src/` directory, Next 16 only picks up the proxy
from there (a root-level `proxy.ts` is silently ignored).

First deploy has no custom domain — you get the default
`gatherly.<account>.workers.dev` URL. Then, in `wrangler.jsonc`,
uncomment the routes block:

```jsonc
"routes": [
  { "pattern": "example.com", "custom_domain": true },
  { "pattern": "www.example.com", "custom_domain": true }
]
```

and redeploy (`npm run cf:deploy`). `SITE_URL` on the backend should be
the frontend origin (`https://example.com`)… **except** the CSRF check:
`csrfOriginOK` compares the browser `Origin` (the frontend domain)
against `SITE_URL`. Set the backend’s `SITE_URL` to the **frontend**
origin so cross-origin browser calls pass; the backend’s own origin is
never used for browser writes. (The standalone server also honours
`SITE_URL` for server-action origins — same value works.)

### 2.3 Preview locally (Worker + local backend)

```bash
npm run dev -- -p 9000                                    # backend (terminal 1)
NEXT_PUBLIC_API_URL=http://localhost:9000 \
BACKEND_API_URL=http://localhost:9000 \
SITE_URL=http://localhost:8787 \
SESSION_SECRET="$(openssl rand -hex 24)" \
npm run cf:build
npx wrangler dev --port 8787                              # frontend (terminal 2)
# http://localhost:8787 serves the real home page from the local backend
```

## 3. Environment matrix

| Variable | Vultr backend (`.env.production`) | Cloudflare frontend (`wrangler.jsonc` vars) |
|---|---|---|
| `SITE_URL` | `https://<frontend-domain>` | — |
| `SESSION_SECRET` | long random hex | — (unused: no API routes run there) |
| `DATABASE_URL` | `file:/data/dev.db` | — |
| `NEXT_PUBLIC_API_URL` | — | `https://api.<domain>` |
| `BACKEND_API_URL` | — | `https://api.<domain>` |
| `RESEND_API_KEY` / `MAIL_FROM` | optional | — |
| `UPSTASH_REDIS_REST_URL/TOKEN` | optional | — |
| `TRUST_PROXY` | `true` (behind Caddy) | — |

## 4. Server hardening & backups (applied on this instance)

- **SSH key-only**: `PasswordAuthentication no` in `/etc/ssh/sshd_config`
  (backup at `sshd_config.bak`); verify key login after the change. Prefer a
  non-root deploy user long-term, and rotate any credential that may have been
  shared outside the server.
- **Swap**: 2.4 GB `/swapfile` active + persisted in `/etc/fstab`.
- **DB backups**: daily 03:00 cron — `sqlite3 /opt/gatherly/data/dev.db
  ".backup /opt/gatherly/data/backup-$(date +%F).db"` with 7-day
  rotation (`# gatherly-backup` crontab marker). Manual backup verified.
- **Boot**: `gatherly` and `caddy` services enabled; a full VPS reboot
  test was performed — canvas/API back within ~45 s, site self-recovers.
- **Demo users**: `prisma/seed.ts` creates the organizer and admin demo users
  in development. In production it only creates them when
  `SEED_ORGANIZER_PASSWORD` / `SEED_ADMIN_PASSWORD` are set. If an older
  deployment still has a documented demo admin, delete or rotate it before
  real users sign up.

### Moving onto your own domain (recommended)

`workers.dev` + `sslip.io` are different sites, so the session cookie is
third-party (`SameSite=None`); Safari/iOS may block it. With a domain on
Cloudflare DNS:

1. `api.<domain>` — A record → VPS IP, **DNS only** (grey cloud) so
   Caddy can obtain TLS; Caddyfile site becomes `https://api.<domain>`.
2. Frontend Worker custom domain `<domain>` / `www.<domain>` (routes in
   `wrangler.jsonc`).
3. Backend `.env.production`: `SITE_URL=https://<domain>`; frontend vars:
   `NEXT_PUBLIC_API_URL`/`BACKEND_API_URL` = `https://api.<domain>`.
4. Rebuild + redeploy both (`sh scripts/deploy-vultr.sh`,
   `npm run cf:deploy`), then cookies become same-site and can return
   to `SameSite=Lax` (automatic when `NEXT_PUBLIC_API_URL` shares the
   registrable domain — update `SPLIT_DEPLOY` logic in `src/server/auth.ts`
   if desired).

## 5. Go-live checklist

- [ ] `api.<domain>` resolves to the Vultr IP; `curl https://api.<domain>/api/me` → 401 JSON.
- [ ] Worker domain serves `/` with the featured event and live seat counts.
- [ ] Login on the frontend sets a session cookie for `api.<domain>` and the dashboard loads database (not seed) events.
- [ ] Create an event in the wizard → publish → open its public page on the frontend domain.
- [ ] Register on the public page → confirmation `GR-…` → check-in page loads.
- [ ] `SEED_DEMO=false` after first boot; rotate `SESSION_SECRET` if it was ever shared.
- [ ] Back up `./data` on the Vultr box (cron `sqlite3 dev.db .backup` or copy on snapshot).

## 6. What was verified at build time (this repo)

- `npm run cf:build` produces `.open-next/worker.js`; `wrangler dev`
  served `/` (200) with the featured event fetched from a local backend.
- The standalone server artifact was booted locally: fresh SQLite DB via
  `prisma migrate deploy` → seed → home 200 → login 200.
