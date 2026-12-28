#!/bin/bash
# share/stop.sh [VIEW]   Takes a site offline. Its link stops working for good; start.sh makes a new one.
. "$(dirname "$0")/common.sh"
systemctl --user stop "$UNIT-tunnel" "$UNIT-web" 2>/dev/null; systemctl --user reset-failed "$UNIT-tunnel" "$UNIT-web" 2>/dev/null
rm -f "$D/link.txt"; echo "$VIEW is offline."
