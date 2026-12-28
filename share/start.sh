#!/bin/bash
# share/start.sh [VIEW]   Puts a site online and prints a new link. Stop with share/stop.sh [VIEW]
# Needs private.json in the site's folder: {"user": "...", "password": "...", "port": 8080}. Each site has its own port and password.
. "$(dirname "$0")/common.sh"; CF=$(command -v cloudflared) || { echo "Install cloudflared first."; exit 1; }
[ -f "$D/private.json" ] || { echo "First create $D/private.json (see the top of this script)"; exit 1; }
"$S/stop.sh" "$VIEW" >/dev/null 2>&1; "$S/update.sh" "$VIEW" || exit 1
P=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["port"])' "$D/private.json") || exit 1
systemd-run --user --quiet --unit="$UNIT-web" -p Restart=on-failure python3 -I "$S/server.py" "$D" || exit 1
rm -f "$D/tunnel.log"
systemd-run --user --quiet --unit="$UNIT-tunnel" -p "StandardError=append:$D/tunnel.log" "$CF" tunnel --no-autoupdate --url "http://127.0.0.1:$P" || exit 1
for i in $(seq 30); do U=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$D/tunnel.log" 2>/dev/null | head -1); [ -n "$U" ] && break; sleep 1; done
[ -n "$U" ] && echo "$U" | tee "$D/link.txt" || { echo "No link yet. See $D/tunnel.log"; exit 1; }
