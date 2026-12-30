#!/bin/bash
# Checks and builds everything, then runs the tests. No internet, no packages. Needs Node 18+ and Python 3.9+.
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
node tools/build.mjs || exit 1
bad=0; pids=()
python3 tools/test-views.py & pids+=($!)
node tools/test-relations.mjs & pids+=($!)
node tools/test-wheel.mjs & pids+=($!)
node tools/test-saved.mjs & pids+=($!)
node tools/test-clues.mjs & pids+=($!)
python3 tools/test-privacy-audit.py & pids+=($!)
bash tools/test-update.sh & pids+=($!)
python3 tools/search-log.py --test & pids+=($!)
for f in families/*/site/data/meta.json; do n=${f#families/}; python3 tools/name-variants.py --test --family "${n%%/*}" & pids+=($!); done
for p in "${pids[@]}"; do wait "$p" || bad=1; done
[ $bad = 0 ] && echo "ALL TESTS PASSED" || echo "SOMETHING FAILED, see above"; exit $bad
