#!/bin/bash
# share/update.sh [VIEW]   Builds the view and copies it to its online folder. Only after a person in the family approves.
# If that site is online, only its web part restarts, so the link stays the same. If anything fails, the old site stays.
. "$(dirname "$0")/common.sh"; mkdir -p "$D"; N="$D/site.new"; rm -rf "$N"
FILTER=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1])).get("filter",""))' "$S/../views/$VIEW.json")   # a family's own script, if the view names one
if [ -n "$FILTER" ]; then python3 "$S/../$FILTER" "$N"; else node "$S/../tools/build.mjs" "$VIEW" --export "$N"; fi || { rm -rf "$N"; echo "Not updated."; exit 1; }
[ "$(grep -o '?v=' "$N/index.html" | wc -l)" = 5 ] || { rm -rf "$N"; echo "index.html: version stamps missing"; exit 1; }
rm -rf "$D/site" && mv "$N" "$D/site"
systemctl --user is-active --quiet "$UNIT-web" && systemctl --user restart "$UNIT-web"; echo "Updated $VIEW."; exit 0
