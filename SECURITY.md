# Security Policy

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting for this repository instead
of opening a public issue. Include the affected route or file, reproduction
steps, and the impact you expect. Do not include real user data, session tokens,
or production credentials.

## Deployment notes

- Never commit `.env`, `.env.production`, `prisma/dev.db`, or build output.
- Demo users are for local development. In production, seed them only with
  `SEED_ORGANIZER_PASSWORD` / `SEED_ADMIN_PASSWORD`, or skip them entirely.
- Rotate `SESSION_SECRET` and remove any demo admin before accepting real users.
- Keep `SITE_URL` equal to the public frontend origin; CSRF and CORS checks
  depend on it.
- Configure Upstash for distributed rate limiting when running more than one
  instance, and Resend for confirmation email delivery.
- `docs/SECURITY-AUDIT.md` and `docs/THREAT-MODEL.md` describe the current
  controls and known gaps. This is a code-level baseline, not a certification.
