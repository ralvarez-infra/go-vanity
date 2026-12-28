#!/usr/bin/env bash
# Moves one consuming project's imports and requires from github.com/ralvarezdev/<lib>
# to go.ralva.dev/<lib>, at the migrated versions, then tidies and builds.
# The project's own module path is kept. Stops at the first failure and leaves the
# working tree for inspection (it never commits).
#
# usage: migrate-consumer.sh <project-dir>
set -u

dir=$1
export GOPRIVATE='go.ralva.dev/*'

declare -A VER=(
	[go.ralva.dev/connectrpckit]=v0.3.1
	[go.ralva.dev/contracts]=v0.29.0
	[go.ralva.dev/corekit]=v0.5.0
	[go.ralva.dev/email]=v0.6.0
	[go.ralva.dev/ginkit]=v0.18.0
	[go.ralva.dev/grpckit]=v0.9.1
	[go.ralva.dev/identity/v3]=v3.0.1
	[go.ralva.dev/identityclient]=v0.12.0
	[go.ralva.dev/identitygin]=v0.7.0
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

fail() { echo "FAIL $dir: $1"; exit 1; }

cd "$dir" || fail "no directory"
[ -f go.mod ] || fail "no go.mod"

own=$(head -1 go.mod | awk '{print $2}')
# Only github.com/ralvarezdev/* is rewritten. A module under another path (or with
# no host) has nothing of ours to exclude.
case "$own" in
	github.com/ralvarezdev/*) own_name=${own#github.com/ralvarezdev/}; own_name=${own_name%%/*} ;;
	*) own_name="__none__" ;;
esac

# 1. Imports in Go files and requires in go.mod. The module line and this
#    project's own packages (github.com/ralvarezdev/<own_name>) keep their path.
mapfile -t gofiles < <(git ls-files '*.go')
[ ${#gofiles[@]} -gt 0 ] && perl -pi -e \
	"s{github\\.com/ralvarezdev/identity/v2}{go.ralva.dev/identity/v3}g; s{github\\.com/ralvarezdev/(?!${own_name}\\b)}{go.ralva.dev/}g" \
	"${gofiles[@]}"
perl -pi -e \
	"next if /^module /; s{github\\.com/ralvarezdev/identity/v2}{go.ralva.dev/identity/v3}g; s{github\\.com/ralvarezdev/(?!${own_name}\\b)}{go.ralva.dev/}g" \
	go.mod
# The identity require carries v2 versions over to the v3 path: the version must follow.
sed -i -E 's#(go\.ralvarez\.dev/identity/v3) v2\.[0-9.]+#\1 v3.0.1#' go.mod

# 2. Requires at the migrated versions. An unknown library stops the run.
mapfile -t deps < <(awk '/^module /{next} { for(i=1;i<=NF;i++) if($i ~ /^go\.ralvarez\.dev\//){print $i; break} }' go.mod | sort -u)
for d in "${deps[@]}"; do
	[ -n "${VER[$d]:-}" ] || fail "no target version for $d"
	go mod edit -droprequire="$d" || fail "droprequire $d"
done
args=(); for d in "${deps[@]}"; do args+=("$d@${VER[$d]}"); done
[ ${#args[@]} -gt 0 ] && { go get "${args[@]}" >/tmp/cons-$own_name.log 2>&1 || { tail -4 /tmp/cons-$own_name.log; fail "go get"; }; }
go mod tidy >>/tmp/cons-$own_name.log 2>&1 || { tail -4 /tmp/cons-$own_name.log; fail "go mod tidy"; }

# 3. Build. Compile errors here are the identity v3 API changes, not path errors.
if ! go build ./... >/tmp/cons-$own_name-build.log 2>&1; then
	echo "BUILD FAILED: $(grep -c '' /tmp/cons-$own_name-build.log) lines in /tmp/cons-$own_name-build.log"
	head -12 /tmp/cons-$own_name-build.log
	exit 2
fi
echo "OK build $dir (own module $own, deps ${#deps[@]})"
