// Serves the go-import meta tags for the vanity host go.ralvarez.dev (ADR 0005).
//
// `go` sends `?go-get=1` and reads the <meta name="go-import"> tag, which names the
// module prefix and the repository that holds it. A browser is redirected to pkg.go.dev.
import { MODULES, OWNER_OVERRIDES } from './modules.js'

const VANITY_HOST = 'go.ralvarez.dev'

// The first path segment names the module; everything after it is a package path
// inside that module and is not needed for the meta tag.
export function moduleName(pathname) {
	return pathname.split('/').filter(Boolean)[0] ?? ''
}

export function goImportPage(name, repository) {
	const prefix = `${VANITY_HOST}/${name}`
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="go-import" content="${prefix} git ${repository}">
</head>
<body>
<a href="https://pkg.go.dev/${prefix}">${prefix}</a>
</body>
</html>
`
}

export default {
	async fetch(request, env) {
		if (!env.GITHUB_OWNER) {
			return new Response('GITHUB_OWNER is not set', { status: 500 })
		}
		if (request.method !== 'GET' && request.method !== 'HEAD') {
			return new Response('method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })
		}

		const url = new URL(request.url)
		const goGet = url.searchParams.get('go-get') === '1'

		if (!goGet) {
			return Response.redirect(`https://pkg.go.dev/${VANITY_HOST}${url.pathname}`, 302)
		}

		const name = moduleName(url.pathname)
		if (!MODULES.includes(name)) {
			return new Response('module not listed', { status: 404 })
		}
		const owner = OWNER_OVERRIDES[name] ?? env.GITHUB_OWNER
		const repository = `https://github.com/${owner}/${name}`

		return new Response(goImportPage(name, repository), {
			status: 200,
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
				'Cache-Control': 'public, max-age=300',
			},
		})
	},
}
