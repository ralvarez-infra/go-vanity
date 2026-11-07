---
adr: 2
status: accepted
date: 2026-11-07
project: go-vanity
supersedes: 1
related: 0001-serve-the-vanity-path-on-more-than-one-host.md
---

# Serve every module on every host

## Context

[ADR 0001](0001-serve-the-vanity-path-on-more-than-one-host.md) resolved each module on the one host its
`go.mod` declares. The libraries now move to `go.ralva.dev`, but released tags of 29 modules still declare
`go.ralvarez.dev`. With one host per module, either the old tags or the new ones would stop resolving.

The `go` command checks the module line of the version it fetches, not of the repository as a whole. A
host that serves a module therefore breaks only versions whose `go.mod` declares the other path, and those
fail with a clear error.

## Decision

1. Every module resolves on every host in `VANITY_HOSTS`; `MODULE_HOSTS` only pins a module to one host.
2. `VANITY_HOSTS` lists `go.ralva.dev` first (the default) and keeps `go.ralvarez.dev` for ever.
3. The rest of ADR 0001 (hosts as configuration, routes next to the list, no hostname in `src/`) stands.

## Consequences

- Old tags resolve under `go.ralvarez.dev`, new tags under `go.ralva.dev`, both from the same repository.
- `go get go.ralva.dev/<module>@<old tag>` fails with the module-path mismatch; that is the expected signal
  to move to a newer version.
