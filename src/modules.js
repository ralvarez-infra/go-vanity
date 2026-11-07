// The explicit allowlist of Go modules served on the vanity hosts (VANITY_HOSTS, wrangler.toml).
// One entry per module (a directory with a go.mod), never per subpackage.
// A module that is not listed here does not resolve.
//
// The repository of a module is `https://github.com/<GITHUB_OWNER>/<name>`. The owner is an
// env var (wrangler.toml), so moving the repositories to another organization is one value
// and a deploy; no import path changes.
// The vanity prefix is `<host>/<name>`, the repository root; the host is the one requested.
export const MODULES = [
	'connectrpckit',
	'contracts',
	'corekit',
	'email',
	'ginkit',
	'grpckit',
	'identity',
	'identityclient',
	'identityotel',
	'identitygin',
	'mcpkit',
	'natskit',
	'notifier',
	'notifierclient',
	'outbox',
	'pgkit',
	'protokit',
	'ratelimit',
	'repokit',
	'resilience',
	'restkit',
	'sqlitekit',
	'stylekit',
	'svckit',
	'termkit',
	'tick',
	'viperkit',
	'wailskit',
	'webpush',
	// Apps (go.ralva.dev/<name>); their repositories are under another organization.
	'autobacklog',
	'autoreports',
	'ralvadocket',
	'ralvafi',
	'ralvagym',
	'ralvapass',
	'ralvasend',
	'ralvaskills',
]

// Modules whose repository is not under GITHUB_OWNER. Every other module uses it.
export const OWNER_OVERRIDES = {
	contracts: 'ralvarez-apis',
	autobacklog: 'ralvarez-apps',
	autoreports: 'ralvarez-apps',
	ralvadocket: 'ralvarez-apps',
	ralvafi: 'ralvarez-apps',
	ralvagym: 'ralvarez-apps',
	ralvapass: 'ralvarez-apps',
	ralvasend: 'ralvarez-apps',
	ralvaskills: 'ralvarez-ai',
}

// Modules pinned to one host, by name. Empty: every module resolves on every served host, so
// tags that declare either path keep working (docs/adr/0002). Pin a module only when it must
// not be served on the other host.
export const MODULE_HOSTS = {}
