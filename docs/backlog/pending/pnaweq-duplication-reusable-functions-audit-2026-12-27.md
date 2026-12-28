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
