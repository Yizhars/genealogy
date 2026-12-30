#!/bin/bash
# share/start.sh [VIEW]   Puts a site online at its fixed address (Tailscale Funnel) and prints the link. Stop with share/stop.sh [VIEW]
# Needs private.json in the site's folder: {"user": "...", "password": "...", "port": 8080, "public": 443}.
# Each site has its own port and password. "public" is the port in the link: Funnel allows only 443, 8443 and 10000.
# The web part is a normal user service, so it comes back after a restart. Funnel remembers its own settings.
# Set up Tailscale once first: see "Putting a site online" in MULTI-FAMILY.md
. "$(dirname "$0")/common.sh"; command -v tailscale >/dev/null || { echo "Install Tailscale first."; exit 1; }
[ -f "$D/private.json" ] || { echo "First create $D/private.json (see the top of this script)"; exit 1; }
read -r P Q < <(python3 -c 'import json,sys;k=json.load(open(sys.argv[1]));print(k["port"],k["public"])' "$D/private.json") && [ -n "$Q" ] || { echo "private.json needs \"port\" and \"public\""; exit 1; }
"$S/update.sh" "$VIEW" || exit 1
systemctl --user stop "$UNIT-web" 2>/dev/null; systemctl --user reset-failed "$UNIT-web" 2>/dev/null
F="$HOME/.config/systemd/user/$UNIT-web.service"; mkdir -p "$(dirname "$F")"
printf '[Unit]\nDescription=Family site: %s\n[Service]\nExecStart=/usr/bin/python3 -I "%s" "%s"\nRestart=on-failure\nRestartSec=3\n[Install]\nWantedBy=default.target\n' "$VIEW" "$S/server.py" "$D" > "$F"
systemctl --user daemon-reload && systemctl --user enable --quiet --now "$UNIT-web" || exit 1
timeout 20 tailscale funnel --bg --https="$Q" "http://127.0.0.1:$P" >/dev/null </dev/null || { echo "Funnel did not start. Try: tailscale funnel status"; exit 1; }
H=$(tailscale status --json | python3 -c 'import json,sys;print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))')
[ "$Q" = 443 ] && U="https://$H" || U="https://$H:$Q"; echo "$U" | tee "$D/link.txt"
