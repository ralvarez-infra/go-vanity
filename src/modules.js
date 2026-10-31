// The explicit allowlist of Go modules served under go.ralvarez.dev (ADR 0005).
// One entry per module (a directory with a go.mod), never per subpackage.
// A module that is not listed here does not resolve.
//
// The repository of a module is `https://github.com/<GITHUB_OWNER>/<name>`. The owner is an
// env var (wrangler.toml), so moving the repositories to another organization is one value
// and a deploy; no import path changes.
// The vanity prefix is always `go.ralvarez.dev/<name>`, the repository root.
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
	'notifierclient',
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
	'webpush',
]

// Modules whose repository is not under GITHUB_OWNER. Every other module uses it.
export const OWNER_OVERRIDES = {
	identityotel: 'ralvarez-go',
	contracts: 'ralvarez-apis',
	identityclient: 'ralvarez-go',
	notifierclient: 'ralvarez-go',
}
