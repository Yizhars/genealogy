#!/bin/bash
# Tests tools/update-template.sh on two small invented repositories in a temporary folder.
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; t=$(mktemp -d) || exit 1; trap 'rm -rf "$t"' EXIT
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@localhost GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@localhost
bad() { echo "WRONG update: $1"; exit 1; }
g() { git -C "$t/$1" "${@:2}" >/dev/null 2>&1; }
save() { g "$1" add -A; g "$1" commit -m x; }
up() { bash "$t/mine/tools/update-template.sh" >"$t/log" 2>&1; }
mkdir -p "$t/up"/{viewer,tools,docs,share,families/example}; git init -q -b main "$t/up" 2>/dev/null || bad "git init"
cp "$here/update-template.sh" "$t/up/tools/"; seq 20 > "$t/up/viewer/app.js"; echo one > "$t/up/docs/a.md"; echo s > "$t/up/share/s.sh"; echo example > "$t/up/families/example/x.json"; echo r > "$t/up/AGENTS.md"; save up
git clone -q -o template "$t/up" "$t/mine"
rm -r "$t/mine/families/example"; mkdir -p "$t/mine/families/ours"; echo ours > "$t/mine/families/ours/x.json"; sed -i.bak 's/^2$/two/' "$t/mine/viewer/app.js"; rm "$t/mine/viewer/app.js.bak"; save mine
seq 20 | sed 's/^18$/eighteen/' > "$t/up/viewer/app.js"; echo new > "$t/up/docs/b.md"; echo changed > "$t/up/families/example/x.json"; echo r2 > "$t/up/AGENTS.md"; save up
echo x > "$t/mine/dirty"; up && bad "ran over uncommitted work"; rm "$t/mine/dirty"
up || bad "failed: $(cat "$t/log")"
grep -q two "$t/mine/viewer/app.js" && grep -q eighteen "$t/mine/viewer/app.js" || bad "own change or new change lost"
[ -f "$t/mine/docs/b.md" ] || bad "new file missing"; [ ! -e "$t/mine/families/example" ] || bad "examples came back"
[ "$(cat "$t/mine/families/ours/x.json")" = ours ] || bad "family data changed"; [ "$(cat "$t/mine/AGENTS.md")" = r ] || bad "copied more than the shared folders"
grep -q '  AGENTS.md' "$t/log" || bad "did not mention other changes"; save mine
up; grep -q 'up to date' "$t/log" || bad "second run is not up to date"
seq 20 | sed 's/^2$/zwei/' > "$t/up/viewer/app.js"; save up
up && bad "conflict not reported"; grep -q CONFLICTS "$t/log" || bad "no conflict message"
echo "ok: template update"
