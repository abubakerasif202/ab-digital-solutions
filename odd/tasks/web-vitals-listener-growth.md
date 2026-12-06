# Follow-up: intermittent window listener growth on client navigation

Status: open, not started. Separate from pull request 89. Found 6 December 2026.

## Symptom

`tests/e2e/web-vitals-listeners.spec.mjs` sometimes ends with one or two more `window` listeners than it started with (`Expected: <= 24, Received: 25`).

## Evidence

- Untouched base `0acbdea`: 1 of 30 probe runs grew, by two `visibilitychange` listeners. 8 of 8 runs of the spec itself passed.
- PR 89 build: failed once in the full Chromium suite on `5b301db`, once in 8 repeats of the spec on the same build, and 0 of 30 probe runs.
- The probe repeats the spec's steps (`/services` ⇄ `/work`) in a fresh context and compares CDP `DOMDebugger.getEventListeners` counts by type.

## Spec

- S1 Find what registers the extra `visibilitychange` listeners (candidates, unproven: `app/web-vitals.tsx`, Vercel Speed Insights, ambient motion pause handlers, prefetch).
- S2 Fix the cause. Do not raise the limit, loosen the assertion or add retries to hide it.
- S3 The spec passes 30 repeats in a row.

## Tasks

- T1 (S1) capture listener stack traces on a failing run — pending
- T2 (S2, S3) fix and repeat — pending
