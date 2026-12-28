---
title: Constants & magic values (audit 2026-12-27)
priority: p2
section: tech-debt
topics:
    - audit-2026-12-27
---
Audit 2026-12-27 — Constants & magic values.

- `src/index.js:66` — `https://pkg.go.dev/...` inline — `PKG_GO_DEV` constant/builder.
- `src/index.js:74` — `https://github.com/${owner}/${name}` inline — `repo_url(owner, name)` builder.
- `src/index.js:80` — `public, max-age=300` inline — `CACHE_CONTROL` constant.

Source: repo-audit-2026-12-27/cluster reports
