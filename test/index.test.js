import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker, { goImportPage, moduleName, vanityHosts } from '../src/index.js'
import { MODULE_HOSTS } from '../src/modules.js'

const env = { GITHUB_OWNER: 'ralvarez-go', VANITY_HOSTS: 'go.ralva.dev,go.ralvarez.dev' }
const get = (path, init, vars = env, host = 'go.ralvarez.dev') =>
	worker.fetch(new Request(`https://${host}${path}`, init), vars)

test('moduleName returns the first path segment', () => {
	assert.equal(moduleName('/identity/v3/auth'), 'identity')
	assert.equal(moduleName('/'), '')
})

test('go-get for a listed module serves the go-import tag for its repository', async () => {
	const res = await get('/identity/v3?go-get=1')
	assert.equal(res.status, 200)
	assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8')
	const body = await res.text()
	assert.ok(
		body.includes(
			'<meta name="go-import" content="go.ralvarez.dev/identity git https://github.com/ralvarez-go/identity">',
		),
		body,
	)
})

test('go-get for a package inside a listed module serves the module prefix, not the package', async () => {
	const body = await (await get('/identity/v3/auth/postgres?go-get=1')).text()
	assert.ok(body.includes('content="go.ralvarez.dev/identity git '), body)
})

test('go-get for an unlisted module is a 404', async () => {
	const res = await get('/secret-repo/v1?go-get=1')
	assert.equal(res.status, 404)
})

test('go-get for an empty path is a 404', async () => {
	const res = await get('/?go-get=1')
	assert.equal(res.status, 404)
})

test('a browser is redirected to pkg.go.dev', async () => {
	const res = await get('/identity/v3', { redirect: 'manual' })
	assert.equal(res.status, 302)
	assert.equal(res.headers.get('location'), 'https://pkg.go.dev/go.ralvarez.dev/identity/v3')
})

test('methods other than GET and HEAD are refused', async () => {
	const res = await get('/identity/v3?go-get=1', { method: 'POST' })
	assert.equal(res.status, 405)
	assert.equal(res.headers.get('allow'), 'GET, HEAD')
})

test('goImportPage names the vanity prefix and the repository', () => {
	const page = goImportPage('go.ralvarez.dev', 'identity', 'https://github.com/ralvarez-go/identity')
	assert.ok(page.includes('<meta name="go-import" content="go.ralvarez.dev/identity git https://github.com/ralvarez-go/identity">'))
})

test('the repository follows GITHUB_OWNER, so moving the organization is one value', async () => {
	const body = await (await get('/identity/v3?go-get=1', undefined, { ...env, GITHUB_OWNER: 'ralvarez-apis' })).text()
	assert.ok(body.includes('content="go.ralvarez.dev/identity git https://github.com/ralvarez-apis/identity"'), body)
})

test('without GITHUB_OWNER the Worker fails closed with a 500', async () => {
	const res = await get('/identity/v3?go-get=1', undefined, {})
	assert.equal(res.status, 500)
})

test('a module with an owner override is served from that owner', async () => {
	const body = await (await get('/identityotel?go-get=1')).text()
	assert.ok(body.includes('content="go.ralvarez.dev/identityotel git https://github.com/ralvarez-go/identityotel"'), body)
})

test('a module moved outside GITHUB_OWNER keeps its override', async () => {
	const body = await (await get('/contracts?go-get=1')).text()
	assert.ok(body.includes('content="go.ralvarez.dev/contracts git https://github.com/ralvarez-apis/contracts"'), body)
})

test('vanityHosts reads the comma list, trimmed and lowercased', () => {
	assert.deepEqual(vanityHosts({ VANITY_HOSTS: ' Go.A.dev , go.b.dev ,' }), ['go.a.dev', 'go.b.dev'])
	assert.deepEqual(vanityHosts({}), [])
})

test('without VANITY_HOSTS the Worker fails closed with a 500', async () => {
	const res = await get('/identity/v3?go-get=1', undefined, { GITHUB_OWNER: 'ralvarez-go' })
	assert.equal(res.status, 500)
})

test('a host that is not configured is a 404', async () => {
	const res = await get('/identity/v3?go-get=1', undefined, env, 'go-vanity.example.workers.dev')
	assert.equal(res.status, 404)
})

test('a module resolves on every served host', async () => {
	for (const host of ['go.ralva.dev', 'go.ralvarez.dev']) {
		const res = await get('/identity/v3?go-get=1', undefined, env, host)
		assert.equal(res.status, 200)
		assert.ok((await res.text()).includes(`content="${host}/identity git `))
	}
})

test('a module pinned in MODULE_HOSTS resolves only on that host', async () => {
	MODULE_HOSTS.identity = 'go.ralva.dev'
	try {
		assert.equal((await get('/identity/v3?go-get=1', undefined, env, 'go.ralva.dev')).status, 200)
		assert.equal((await get('/identity/v3?go-get=1', undefined, env, 'go.ralvarez.dev')).status, 404)
	} finally {
		delete MODULE_HOSTS.identity
	}
})

test('a browser on the second host goes to pkg.go.dev under that host', async () => {
	const res = await get('/identity/v3', { redirect: 'manual' }, env, 'go.ralva.dev')
	assert.equal(res.headers.get('location'), 'https://pkg.go.dev/go.ralva.dev/identity/v3')
})

test('an app resolves to its repository in its own organization', async () => {
	const body = await (await get('/ralvaskills/v3?go-get=1', undefined, env, 'go.ralva.dev')).text()
	assert.ok(body.includes('content="go.ralva.dev/ralvaskills git https://github.com/ralvarez-ai/ralvaskills"'), body)
})

test('ralvabacklog resolves under ralvarez-apps', async () => {
	const body = await (await get('/ralvabacklog/cmd/rbg?go-get=1', undefined, env, 'go.ralva.dev')).text()
	assert.ok(body.includes('content="go.ralva.dev/ralvabacklog git https://github.com/ralvarez-apps/ralvabacklog"'), body)
})

test('fx resolves under ralvarez-go', async () => {
	const body = await (await get('/fx?go-get=1', undefined, env, 'go.ralva.dev')).text()
	assert.ok(body.includes('content="go.ralva.dev/fx git https://github.com/ralvarez-go/fx"'), body)
})

test('commerce resolves under ralvarez-go', async () => {
	const body = await (await get('/commerce?go-get=1', undefined, env, 'go.ralva.dev')).text()
	assert.ok(body.includes('content="go.ralva.dev/commerce git https://github.com/ralvarez-go/commerce"'), body)
})

test('ralvarates, ralvamedia and ralvacommerce resolve under ralvarez-apps', async () => {
	for (const [path, repo] of [
		['/ralvarates/client?go-get=1', 'ralvarates'],
		['/ralvamedia/client?go-get=1', 'ralvamedia'],
		['/ralvacommerce/client?go-get=1', 'ralvacommerce'],
	]) {
		const body = await (await get(path, undefined, env, 'go.ralva.dev')).text()
		assert.ok(body.includes(`content="go.ralva.dev/${repo} git https://github.com/ralvarez-apps/${repo}"`), body)
	}
})
