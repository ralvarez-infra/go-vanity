# go-vanity

The Cloudflare Worker behind the vanity import hosts (`go.ralvarez.dev`, and `go.ralva.dev` for modules that declare it; `docs/adr/0001-*`), the vanity import host of ADR 0005
(`identity/docs/adr/0005-vanity-import-path-and-publication.md`). It answers the
`?go-get=1` requests of the `go` command with a `go-import` meta tag that names the
module prefix and its repository. A browser is redirected to pkg.go.dev.

Only modules listed in `src/modules.js` resolve. Adding a module is one line there,
then a deploy.

## Layout

- `src/index.js`: the Worker (`fetch` handler and the meta page).
- `src/modules.js`: the allowlist of module names.
- `wrangler.toml`: the custom domains, `VANITY_HOSTS` (the hosts it answers for, the first is the default) and `GITHUB_OWNER`, the account that owns the repositories. Hostnames live here and nowhere in `src/`.
- `test/index.test.js`: unit tests of the handler, no network needed.

## Before the first deploy (owner, in Cloudflare)

1. The domain `ralvarez.dev` is in your Cloudflare account, with registrar lock,
   auto-renewal paid for several years, 2FA on the account and DNSSEC when available.
   ADR 0005 decision 3.
2. Authenticate Wrangler with `npx wrangler login`, or set `CLOUDFLARE_API_TOKEN` with
   the Workers edit permission for the zone `ralvarez.dev`.

## Deploy

```sh
npm install
npm test
npx wrangler deploy
```

`wrangler deploy` creates the Worker `go-vanity` and binds it to `go.ralvarez.dev`.

## Verify

```sh
# VANITY_HOST is any host of VANITY_HOSTS: `VANITY_HOST=go.ralvarez.dev task worker:verify`
curl -s "https://go.ralvarez.dev/identity/v3?go-get=1" | grep go-import
# <meta name="go-import" content="go.ralvarez.dev/identity git https://github.com/ralvarez-go/identity">

curl -sI "https://go.ralvarez.dev/unlisted/v1?go-get=1" | head -1
# HTTP/2 404
```

After the `v3.0.0` tag exists, from a machine that can read the repository:

```sh
GOPROXY=direct go list -m go.ralvarez.dev/identity/v3@v3.0.0
```

## Private repository

The repository `github.com/ralvarez-go/identity` is private today. The Go module proxy
(`proxy.golang.org`) cannot read private repositories, so the vanity host alone does not
make the module installable by others. Until the repository is public, a consumer needs:

```sh
export GOPRIVATE=go.ralvarez.dev/*
```

and git credentials for `github.com/ralvarez-go`. Publishing the repository is a
separate decision (ADR 0005, decision 6).

## Adding a module

1. Add the module name to `MODULES` in `src/modules.js`:
   `'email'`
2. `npm test`, then `npx wrangler deploy`.
3. Verify with the `go-get` request above.

The name is the first path segment only. Subpackages never get their own entry.

## Moving the repositories to another organization

The repository of a module is `https://github.com/<GITHUB_OWNER>/<name>`. To move everything
to `ralvarez-go`:

1. Transfer the repositories on GitHub (the old URLs keep redirecting for git).
2. Set `GITHUB_OWNER = "ralvarez-go"` in `wrangler.toml`, then `pnpm run deploy`.
3. Check with the `go-get` request above; the meta tag now names `ralvarez-go`.

No `import` in any Go module changes, because the import path is the vanity host.

## Adding a host

1. Add a route and the host to `VANITY_HOSTS` in `wrangler.toml`; deploy.
2. A module resolves only on the host its `go.mod` declares: list it in `MODULE_HOSTS` (`src/modules.js`) when that is not the first host.
