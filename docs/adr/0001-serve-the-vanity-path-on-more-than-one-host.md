---
adr: 1
status: superseded
superseded_by: 2
date: 2026-11-07
project: go-vanity
related: ../../../../libraries/ralvarez-go/identity/docs/adr/0005-vanity-import-path-and-publication.md
---

# Serve the vanity path on more than one host

## Context

ADR 0005 of the `identity` repository publishes the Go libraries under `go.ralvarez.dev/<module>` and
has the Worker serve that one host. The owner moved the product names to `ralva.dev` and `ralva.app`
and wants hostnames to be configuration, never code. `go.ralvarez.dev` cannot be retired: released tags
of 29 modules declare it in their `module` line, and old tags stay valid under the old path.

The `go` command rejects a repository whose `go.mod` declares a path other than the one it was required
under ("module declares its path as X but was required as Y"). So a second host cannot simply alias the
first: a module resolves on a host only if its `go.mod` declares that host.

## Options considered

- **Keep one host and rename nothing** — nothing to operate, but new modules would carry a name the
  owner no longer uses.
- **Alias every module on both hosts** — fails: `go get go.ralva.dev/identity` would hit the module-path
  mismatch above.
- **Serve several hosts, each module on the host it declares** — old modules stay where they are, new
  modules can declare `go.ralva.dev`, and moving a module is a `go.mod` change plus one line here.

## Decision

1. The Worker serves the hosts listed in the variable `VANITY_HOSTS` (comma separated, `wrangler.toml`);
   any other host answers 404. The first host is the default of every module.
2. A module resolves only on the host it declares: the default, or the one named for it in
   `MODULE_HOSTS` (`src/modules.js`). `go.ralva.dev` is added now with no module on it; modules that
   declare it are listed when they exist.
3. `go.ralvarez.dev` stays served for ever. This supersedes decision 1 of ADR 0005 of `identity` only in
   that the vanity host is no longer unique; the rest of that record is unchanged.
4. No hostname appears in `src/`; the routes live next to `VANITY_HOSTS` in `wrangler.toml`.

## Consequences

- Adding a host is two lines in `wrangler.toml` (a route and the list entry) and a deploy.
- Routes and `VANITY_HOSTS` must be kept in step: a host in one and not the other answers 404.
- `task worker:verify` takes the host to check from `VANITY_HOST`.
- The two ways of numbering or relocating a module (changing its `module` line) stay with the library
  that does it; this repository only follows.
