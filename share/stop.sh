#!/bin/bash
# share/stop.sh [VIEW]   Takes a site offline. start.sh brings it back at the same address.
. "$(dirname "$0")/common.sh"
Q=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1])).get("public",""))' "$D/private.json" 2>/dev/null)
[ -n "$Q" ] && timeout 20 tailscale funnel --https="$Q" off >/dev/null 2>&1 </dev/null
systemctl --user disable --quiet --now "$UNIT-web" 2>/dev/null; systemctl --user stop "$UNIT-tunnel" "$UNIT-web" 2>/dev/null   # "-tunnel" is from older versions that used cloudflared
systemctl --user reset-failed "$UNIT-tunnel" "$UNIT-web" 2>/dev/null
rm -f "$D/link.txt"; echo "$VIEW is offline."
