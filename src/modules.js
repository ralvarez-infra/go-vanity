// The explicit allowlist of Go modules served on the vanity hosts (VANITY_HOSTS, wrangler.toml).
// One entry per module (a directory with a go.mod), never per subpackage.
// A module that is not listed here does not resolve.
//
// The repository of a module is `https://github.com/<GITHUB_OWNER>/<name>`. The owner is an
// env var (wrangler.toml), so moving the repositories to another organization is one value
// and a deploy; no import path changes.
// The vanity prefix is `<host>/<name>`, the repository root; the host is the module's own
// (MODULE_HOSTS) or the first of VANITY_HOSTS.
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
]

// Modules whose repository is not under GITHUB_OWNER. Every other module uses it.
export const OWNER_OVERRIDES = {
	contracts: 'ralvarez-apis',
}

// Modules whose go.mod declares a host other than the first of VANITY_HOSTS, by name.
// Empty today: every module declares the first host. A new module that declares another
// configured host is listed here with that host.
export const MODULE_HOSTS = {}
