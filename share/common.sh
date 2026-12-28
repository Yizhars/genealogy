# Shared by start.sh, stop.sh and update.sh. The first argument is the view. Each view keeps its own folder, password and services.
S="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; VIEW="${1:-}"
[ -n "$VIEW" ] && [ -f "$S/../views/$VIEW.json" ] || { echo "Give the name of a view in views/, for example: $0 example"; exit 1; }
D="$S/$VIEW"; UNIT="family-site-$VIEW"
