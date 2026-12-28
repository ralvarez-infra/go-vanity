---
title: Duplication -> reusable functions (audit 2026-12-27)
priority: p2
section: tech-debt
topics:
    - audit-2026-12-27
---
Audit 2026-12-27 — Duplication -> reusable functions.

- `src/index.js:48,52,61,71` — same error response shape (status + body) repeated — `errorRes(msg)` helper.

Source: repo-audit-2026-12-27/cluster reports

## Resolution (2026-12-28): fixed

Added `errorRes(body, status)` in `src/index.js`; the four repeated
`new Response(msg, { status })` error shapes now use it. 23/23 unit tests pass.
