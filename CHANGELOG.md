# Changelog

All notable changes to go-vanity, the Cloudflare Worker behind the Go vanity import hosts. Rebuilt on 2026-11-07 from the git history; the first tag is `v0.1.0`.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- **The `ralvaledger` module (2026-11-17).** The ledger's client lives in a new repository under `ralvarez-apps`; the name is the first path segment, so `go.ralva.dev/ralvaledger/client` resolves with it. The library and the service follow at E9a/E10.
- **The `MODULES_PRIVATE` Worker secret (2026-12-28).** Optional JSON (`modules`, `overrides`) merged into the allowlist per request, for modules whose repositories are not published. Unset or malformed means only the tracked modules resolve; a secret module fails closed with 404, never a 500. Tracked `OWNER_OVERRIDES` win on a name collision.

### Changed

- **The app and contracts modules left the tracked allowlist (2026-12-28).** The twelve `ralvarez-apps` modules and the two `ralvarez-apis` modules (`contracts`, `uns-contracts`) moved from `src/modules.js` and `OWNER_OVERRIDES` to the `MODULES_PRIVATE` secret, so the tracked list holds only the modules under `GITHUB_OWNER` plus `ralvaskills`. The secret must be set before the next deploy or those modules answer 404.

## [0.1.0] - 2026-11-07

### Added
- **The Worker (2026-10-31).** It answers the `?go-get=1` request of the `go` command with a `go-import` meta tag that names the module prefix and its repository, and redirects a browser to pkg.go.dev. Only the first path segment names the module, so `identity/v3/auth` resolves to the `identity` module.
- **An explicit allowlist of modules** (`src/modules.js`). A module that is not listed answers 404. It grew from the first libraries to the whole set: the libraries (2026-10-31), `outbox` and `wailskit` (2026-11-01) and `notifier` (2026-11-01), 29 modules in all.
- **The repository owner is configuration.** `GITHUB_OWNER` (in `wrangler.toml`) names the account that holds the repositories, so moving them is one value and a deploy; `OWNER_OVERRIDES` pins a module that lives elsewhere (today only `contracts`, under `ralvarez-apis`). During the first days `identityotel`, `identityclient` and `notifierclient` were pinned to `ralvarez-go` the same way, until the whole set moved to that owner (2026-10-31).
- **More than one host (2026-11-07).** The hosts are `VANITY_HOSTS` in `wrangler.toml`, with one custom domain per host; any other host answers 404. `go.ralva.dev` joins `go.ralvarez.dev` (ADR 0001).
- **Unit tests** of the handler, the allowlist, the owner overrides and the hosts, with no network. `task check` runs them and a bundle build; `task worker:verify` checks a live host (`VANITY_HOST`).
- The shared skills are pinned with `rsk` (`.rsk/`, 2026-11-06).

### Changed
- **Every module is served on every host (2026-11-07, ADR 0002).** `go.ralva.dev` is the default host and `go.ralvarez.dev` stays, so a tag that declares either path keeps resolving. `MODULE_HOSTS` only pins a module to a single host. This supersedes the rule of ADR 0001 that a module resolves only on the host its `go.mod` declares.
- The hostnames left the source: the vanity prefix comes from the request host and the checked host from `VANITY_HOST`, with no literal in `src/` or the Taskfile.

### Notes
- The repository is private today, so a consumer needs `GOPRIVATE` set for the vanity hosts and credentials for the owner account; see the README.
- `go.ralvarez.dev` is never retired: published versions of the libraries name it in their `go.mod`.
