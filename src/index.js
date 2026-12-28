// Serves the go-import meta tags for the vanity hosts named in VANITY_HOSTS (wrangler.toml).
//
// `go` sends `?go-get=1` and reads the <meta name="go-import"> tag, which names the
// module prefix and the repository that holds it. A browser is redirected to pkg.go.dev.
import { MODULES, MODULE_HOSTS, OWNER_OVERRIDES } from './modules.js'

const PKG_GO_DEV = 'https://pkg.go.dev'
const CACHE_CONTROL = 'public, max-age=300'

function errorRes(body, status) {
	return new Response(body, { status })
}

function repoUrl(owner, name) {
	return `https://github.com/${owner}/${name}`
}

// The hosts come from configuration, never from this file: VANITY_HOSTS is a comma list and
// the first one is the default host of every module.
export function vanityHosts(env) {
	return (env.VANITY_HOSTS ?? '')
		.split(',')
		.map((h) => h.trim().toLowerCase())
		.filter(Boolean)
}

// A module resolves on every served host unless MODULE_HOSTS pins it to one. The `go`
// command rejects a version whose go.mod declares another path than the one required, so
// a version resolves only under the host its own go.mod declares; serving both hosts lets
// old tags keep working under the old host and new tags under the new one (ADR 0002).
export function servesOn(name, host) {
	return MODULE_HOSTS[name] === undefined || MODULE_HOSTS[name] === host
}

// The first path segment names the module; everything after it is a package path
// inside that module and is not needed for the meta tag.
export function moduleName(pathname) {
	return pathname.split('/').filter(Boolean)[0] ?? ''
}

// The MODULES_PRIVATE secret: JSON `{modules: string[], overrides: {[name]: owner}}`.
// It extends the tracked allowlist with modules whose repositories are not published
// (apps or APIs under another organization). Unset or malformed means the tracked
// modules only; a secret module then fails closed with 404, never a 500. Tracked
// OWNER_OVERRIDES win over the secret's on a name collision; the tracked file stays
// the source of truth.
export function privateModules(env) {
	const empty = { modules: [], overrides: {} }
	const raw = env.MODULES_PRIVATE
	if (!raw) return empty
	let parsed
	try {
		parsed = JSON.parse(raw)
	} catch {
		console.error('MODULES_PRIVATE is not valid JSON; serving only the tracked modules')
		return empty
	}
	const modules = Array.isArray(parsed?.modules)
		? parsed.modules.filter((name) => typeof name === 'string' && name.length > 0)
		: []
	const overrides =
		parsed?.overrides !== null && typeof parsed?.overrides === 'object' && !Array.isArray(parsed.overrides)
			? parsed.overrides
			: {}
	return { modules, overrides }
}

export function goImportPage(host, name, repository) {
	const prefix = `${host}/${name}`
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="go-import" content="${prefix} git ${repository}">
</head>
<body>
<a href="${PKG_GO_DEV}/${prefix}">${prefix}</a>
</body>
</html>
`
}

export default {
	async fetch(request, env) {
		if (!env.GITHUB_OWNER) {
			return errorRes('GITHUB_OWNER is not set', 500)
		}
		const hosts = vanityHosts(env)
		if (hosts.length === 0) {
			return errorRes('VANITY_HOSTS is not set', 500)
		}
		if (request.method !== 'GET' && request.method !== 'HEAD') {
			return new Response('method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })
		}

		const url = new URL(request.url)
		const host = url.hostname.toLowerCase()
		if (!hosts.includes(host)) {
			return errorRes('host not served', 404)
		}
		const goGet = url.searchParams.get('go-get') === '1'

		if (!goGet) {
			return Response.redirect(`${PKG_GO_DEV}/${host}${url.pathname}`, 302)
		}

		const name = moduleName(url.pathname)
		const priv = privateModules(env)
		if ((!MODULES.includes(name) && !priv.modules.includes(name)) || !servesOn(name, host)) {
			return errorRes('module not listed', 404)
		}
		const owner = OWNER_OVERRIDES[name] ?? priv.overrides[name] ?? env.GITHUB_OWNER
		const repository = repoUrl(owner, name)

		return new Response(goImportPage(host, name, repository), {
			status: 200,
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
				'Cache-Control': CACHE_CONTROL,
			},
		})
	},
}
