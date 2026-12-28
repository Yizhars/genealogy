#!/bin/bash
# Brings in a newer version of the template: only viewer/, tools/, docs/ and share/. Family data is never touched.
#   bash tools/update-template.sh                 compare with the last update (or with the version you cloned)
#   bash tools/update-template.sh --from COMMIT   say which template version you have, if the script can't tell
# Your own changes in those folders are kept; where both sides changed the same lines, Git marks a conflict.
# Nothing is committed: look at the changes, run the tests, then commit.
main() {
  cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
  local paths=(viewer tools docs share) mark=.template-version from="" new
  if [ "$1" = --from ]; then from="$2"; [ -n "$from" ] || { echo "--from needs a commit."; exit 1; }; elif [ -n "$1" ]; then echo "Unknown option: $1"; exit 1; fi
  [ -z "$(git status --porcelain)" ] || { echo "Commit your work first, so an update can be undone."; exit 1; }
  git remote get-url template >/dev/null 2>&1 || { echo "No remote called template. Add it once:"; echo "  git remote add template https://github.com/Yizhars/genealogy.git"; echo "  git remote set-url --push template DISABLED"; exit 1; }
  git fetch -q --no-tags template main || { echo "Could not reach the template."; exit 1; }
  new=$(git rev-parse FETCH_HEAD)
  [ -n "$from" ] || { [ -f $mark ] && from=$(tr -d '[:space:]' < $mark); }
  [ -n "$from" ] || from=$(git merge-base HEAD "$new")
  from=$(git rev-parse -q --verify "$from^{commit}") || { echo "Can't tell which template version you have. Look at: git log $new   and use --from COMMIT"; exit 1; }
  [ "$from" != "$new" ] || { echo "Already up to date."; exit 0; }
  local patch ok=0; patch=$(mktemp)
  git diff --binary "$from" "$new" -- "${paths[@]}" > "$patch"
  if [ -s "$patch" ]; then git apply --3way --whitespace=nowarn "$patch"; ok=$?; fi
  rm -f "$patch"
  if [ $ok != 0 ] && [ -z "$(git status --porcelain)" ]; then echo "The update could not be applied. Nothing was changed."; exit 1; fi
  echo "$new" > $mark; git add $mark
  echo; git status --short
  local other; other=$(git diff --name-only "$from" "$new" -- . ':!viewer' ':!tools' ':!docs' ':!share' ':!families' ':!views')
  [ -z "$other" ] || { echo; echo "Also changed in the template, NOT copied. Compare with: git diff $from $new -- FILE"; echo "$other" | sed 's/^/  /'; }
  echo
  if [ $ok != 0 ]; then echo "CONFLICTS: settle the files marked UU, then git add them."; fi
  echo "Next: bash tools/test-all.sh, look at the site, then commit. To undo everything: git reset --hard"
  exit $ok
}
main "$@"
