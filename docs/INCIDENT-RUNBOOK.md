# Incident Runbook

## Severity

- **SEV-1:** Cross-tenant data exposure, active credential compromise, or widespread registration corruption.
- **SEV-2:** Authentication outage, capacity oversell, email failure, or moderation bypass.
- **SEV-3:** Localized UI defect, non-critical export issue, or degraded animation.

## Immediate actions

1. Assign an incident commander and record the start time.
2. Preserve logs and database snapshots before modifying state.
3. For SEV-1, disable public registration and unpublish affected events.
4. Rotate session secrets if credential or token compromise is suspected.
5. Revoke active sessions for affected users.
6. Notify organization owners when their data or events are affected.

## Cross-tenant exposure

1. Disable the affected route or deploy a deny-all guard.
2. Identify the organization IDs and records exposed.
3. Preserve audit logs and request traces.
4. Revoke sessions and rotate secrets.
5. Notify affected organizations with scope and remediation.
6. Add a regression test that reproduces the exact query path.
7. Require security review before reopening the route.

## Capacity oversell

1. Close registration for the event.
2. Compare registration count, category counts, and capacity.
3. Identify the transaction or concurrency failure.
4. Contact affected participants with an honest resolution.
5. Add a database-level or transaction-level constraint where possible.
6. Re-run concurrency tests before reopening.

## Authentication outage

1. Check environment validation, database connectivity, and cookie settings.
2. Confirm the canonical `SITE_URL` matches the deployed origin.
3. Inspect rate-limit backend health.
4. Roll back the most recent auth deployment if necessary.
5. Communicate status without revealing account existence.

## Email failure

1. Check Resend API status and sender verification.
2. Inspect suppression and bounce logs.
3. Retry from a durable queue rather than the request path.
4. Keep registration successful even if email delivery fails.
5. Tell organizers whether confirmations are delayed.

## Recovery

- Verify health checks and a complete registration smoke test.
- Confirm security headers and cache behavior.
- Re-enable routes gradually.
- Publish a post-incident summary with root cause and prevention.
- Update this runbook and the threat model.
