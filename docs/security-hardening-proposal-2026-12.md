# Security hardening proposal — follow-up to Phase 2 (December 2026)

Phase 2 fixed the confirmed, low-risk contact and analytics issues. This proposal lists the
remaining advisories that need infrastructure changes or staged rollout, so each can ship as its
own reviewed pull request. None is CRITICAL or HIGH; `npm audit --omit=dev` reported 0
vulnerabilities on 4 December 2026. Email DNS (SPF, DKIM, DMARC) is already published, so no DNS
change is proposed.

## 1. Remove `'unsafe-inline'` from `script-src` (MEDIUM)

**Current:** `next.config.ts` sends a static CSP with `script-src 'self' 'unsafe-inline'`, because
Next.js inlines hydration scripts.

**Why not nonces:** a nonce must be generated per request in middleware, and the Next 16
guide (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`) states that
doing so forces dynamic rendering of every page. That would remove CDN caching for the static
marketing pages and add server work to `/studio`, with a real risk to Lighthouse and field LCP.

**Proposal:**
1. Try `experimental.sri` (hash-based Subresource Integrity, static-compatible) on a preview.
2. Send the stricter policy as `Content-Security-Policy-Report-Only` next to the current policy,
   with a `report-to` endpoint (see 2), for at least two weeks.
3. Check WebGL/Three.js, the analytics beacon, the animated logo and the service ticker on the
   preview; then enforce. Roll back by restoring the current header.

## 2. CSP violation reporting (LOW)

`CSP_REPORT_ONLY` switches the header to report-only but sets no `report-to`/`report-uri`, so
violations are not collected anywhere. Add a small `/api/csp-report` route (size-limited,
rate-limited, no PII stored) or a hosted collector before step 1.3 above.

## 3. Rate-limit store outage backoff for contact (MEDIUM)

When Upstash is unreachable, every contact request waits for the store timeout (up to 3 s)
before falling back to the per-instance memory limiter. Analytics already backs off after one
failure. Apply the same backoff to contact, with an exported test-only reset so the module-level
state does not leak between tests. The memory fallback remains per-instance only.

## 4. Memory-table pressure (MEDIUM)

The per-instance fallback table is bounded; when full, new clients may be limited. Prefer a
least-recently-used eviction, and confirm Upstash credentials are set in Production so the
fallback is rarely used.

## 5. Honeypot timing and response (LOW)

A filled honeypot field returns success without sending. Browser autofill can occasionally fill
hidden fields and silently drop a genuine lead. Add a minimum time-to-submit check, keep the
honeypot field out of autofill (`autocomplete="off"`, non-standard name), and log honeypot hits
as a count only.

## 6. Analytics endpoint input (LOW)

`/api/analytics` accepts unauthenticated events by design (first-party beacon), so counts can
be inflated by a script. It already checks origin, size and rate. Optional: require
`Content-Type: application/json` or `text/plain` from `sendBeacon`, and filter known bot user
agents at query time rather than at write time.

## 7. `img-src` breadth (LOW)

`img-src 'self' data: https:` allows any HTTPS image. Narrow it to the hosts actually used once
step 1 is in report-only mode, so violations reveal any missing host.

## Order

2 → 1 (report-only) → 3 → 5 → 1 (enforce) → 4, 6, 7. Each step: preview deployment, Playwright
suites, Studio WebGL check, then production with an immediate rollback path.
