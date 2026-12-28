#!/usr/bin/env bash
# Moves one library from github.com/ralvarezdev/<name> to go.ralva.dev/<name>,
# verifies it, commits, tags with the new minor version, pushes, and checks the
# tag resolves through the vanity host. Stops at the first failure without tagging.
#
# usage: migrate-lib.sh <name>
set -u

name=$1
ROOT=/home/ralvarezdev/Dev/active/libraries/go
DIR=$ROOT/$name
TODAY=2026-10-31
export GOPRIVATE='go.ralva.dev/*'

# Target versions, keyed by the module path each library has after the move.
declare -A VER=(
	[go.ralva.dev/connectrpckit]=v0.3.1
	[go.ralva.dev/contracts]=v0.29.0
	[go.ralva.dev/corekit]=v0.5.0
	[go.ralva.dev/email]=v0.6.0
	[go.ralva.dev/ginkit]=v0.18.0
	[go.ralva.dev/grpckit]=v0.9.1
	[go.ralva.dev/identity/v3]=v3.0.0
	[go.ralva.dev/identitygin]=v0.7.0
	[go.ralva.dev/identityclient]=v0.12.0
	[go.ralva.dev/identityotel]=v0.1.0
	[go.ralva.dev/mcpkit]=v0.10.0
	[go.ralva.dev/natskit]=v0.4.0
	[go.ralva.dev/notifierclient]=v0.4.0
	[go.ralva.dev/pgkit]=v0.12.0
	[go.ralva.dev/protokit]=v0.2.0
	[go.ralva.dev/ratelimit]=v0.7.0
	[go.ralva.dev/repokit]=v0.2.0
	[go.ralva.dev/resilience]=v0.3.0
	[go.ralva.dev/restkit]=v0.18.1
	[go.ralva.dev/sqlitekit]=v0.2.0
	[go.ralva.dev/stylekit]=v0.2.0
	[go.ralva.dev/svckit]=v0.4.0
	[go.ralva.dev/termkit]=v0.66.0
	[go.ralva.dev/tick]=v0.2.0
	[go.ralva.dev/viperkit]=v0.3.0
	[go.ralva.dev/webpush]=v0.7.0
)

fail() { echo "FAIL $name: $1"; exit 1; }

cd "$DIR" || fail "no directory $DIR"
[ -f go.mod ] || fail "no go.mod"
branch=$(git symbolic-ref --short HEAD) || fail "detached HEAD"

self=go.ralva.dev/$name
ver=${VER[$self]:-}
[ -n "$ver" ] || fail "no target version for $self"
git rev-parse -q --verify "refs/tags/$ver" >/dev/null && fail "tag $ver already exists"

# A migration commit at HEAD means this library is done. Uncommitted leftovers
# from a failed run are not a reason to skip: the rewrite below is idempotent.
if git log -1 --format=%s | grep -q '^feat!: move the module path'; then
	echo "SKIP $name: migration commit already at HEAD"; exit 0
fi

# 1. Rewrite the paths in every tracked file except the released CHANGELOG
#    history and docs. Repository URLs (github.com/...) keep their form because
#    they are preceded by "/".
files=$(git grep -l -e 'github\.com/ralvarezdev/' -- ':!CHANGELOG.md' ':!docs' || true)
for f in $files; do
	sed -i -E \
		-e 's#github\.com/ralvarezdev/identity/v2#go.ralva.dev/identity/v3#g' \
		-e 's#(^|[^/])github\.com/ralvarezdev/#\1go.ralva.dev/#g' "$f"
done

# The v2 require of identity carries over with a v3 path; its version must follow.
sed -i -E 's#(go\.ralvarez\.dev/identity/v3) v2\.[0-9.]+#\1 v3.0.0#' go.mod

# 2. Bump every vanity dependency to its target version, then tidy.
deps=$(awk 'NR>1 { for (i=1;i<=NF;i++) if ($i ~ /^go\.ralvarez\.dev\//) { print $i; break } }' go.mod | sort -u)
# Drop every rewritten old requirement before any go get: go loads the go.mod
# of each pinned version, and an old tag still declares the github.com path.
for dep in $deps; do
	[ "$dep" = "$self" ] && continue
	[ -n "${VER[$dep]:-}" ] || fail "unknown dependency $dep"
	go mod edit -droprequire="$dep" || fail "droprequire $dep"
done
for dep in $deps; do
	[ "$dep" = "$self" ] && continue
	v=${VER[$dep]}
	go get "$dep@$v" >/tmp/mig-$name.log 2>&1 || { tail -5 /tmp/mig-$name.log; fail "go get $dep@$v"; }
done
go mod tidy >>/tmp/mig-$name.log 2>&1 || { tail -5 /tmp/mig-$name.log; fail "go mod tidy"; }

# 3. Verify.
go build ./... >/tmp/mig-$name.log 2>&1 || { tail -8 /tmp/mig-$name.log; fail "build"; }
go vet ./... >>/tmp/mig-$name.log 2>&1 || { tail -8 /tmp/mig-$name.log; fail "vet"; }
go test -count=1 ./... >/tmp/mig-$name.log 2>&1 || { grep -E '^(--- FAIL|FAIL|panic)' /tmp/mig-$name.log | head -5; fail "tests"; }

# 4. Changelog: a released section above the previous version, Unreleased untouched.
/usr/bin/python3 - "$ver" "$name" "$TODAY" <<'PY' || fail "changelog"
import pathlib, sys
ver, name, today = sys.argv[1:4]
path = pathlib.Path("CHANGELOG.md")
if not path.exists():
    sys.exit(0)
text = path.read_text()
section = (
    f"## [{ver[1:]}] - {today}\n\n### Changed\n"
    f"- **Breaking:** the module path is `go.ralva.dev/{name}` (was `github.com/ralvarezdev/{name}`); every import changes. Minor bump.\n\n"
)
lines = text.splitlines(keepends=True)
for i, line in enumerate(lines):
    if line.startswith("## [") and not line.startswith("## [Unreleased]"):
        lines.insert(i, section)
        break
else:
    lines.append("\n" + section)
path.write_text("".join(lines))
PY

# 5. Commit every changed file that now carries the new path. Not the files from
#    the grep above: a retry finds nothing left to rewrite and would commit only
#    go.mod. Pre-existing unrelated edits carry no go.ralva.dev/ and stay out.
changed=$(git diff --name-only HEAD -- . ':!docs' ':!CHANGELOG.md')
add=$(for f in $changed go.mod go.sum CHANGELOG.md; do [ -e "$f" ] && grep -qs 'go.ralva.dev/' "$f" && echo "$f"; done | sort -u)
git add -- $add || fail "git add"
git commit -q -m "feat!: move the module path to go.ralva.dev/$name

Every import of github.com/ralvarezdev/$name changes to go.ralva.dev/$name.
Released as $ver, a minor bump under the new path." || fail "commit"

# 6. Tag and push, then check the tag resolves through the vanity host.
git tag -a "$ver" -m "$ver" || fail "tag"
git push -q origin "$branch" || fail "push $branch"
git push -q origin "$ver" || fail "push tag"
GOPROXY=direct go list -m "$self@$ver" >/tmp/mig-$name.log 2>&1 || { tail -3 /tmp/mig-$name.log; fail "vanity resolve $self@$ver"; }

echo "OK $name -> $self@$ver ($(git rev-parse --short HEAD))"
