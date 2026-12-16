#!/bin/sh
# Publish only the static build, without switching branches or staging other work.
set -eu
cd "$(dirname "$0")/.."
node studyflow/build-pages.mjs
for file in studyflow/dist/pages/*.js; do node --check "$file"; done
remote=refs/heads/gh-pages
tmp=$(mktemp -d)
trap 'rm -f "$tmp/index"; rmdir "$tmp"' EXIT
export GIT_INDEX_FILE="$tmp/index"
export GIT_DIR="$(git rev-parse --absolute-git-dir)"
export GIT_WORK_TREE="$(pwd)/studyflow/dist/pages"
cd "$GIT_WORK_TREE"
git add -f -- .
tree=$(git write-tree)
set --
if test -n "$(git ls-remote origin "$remote")"; then
  git fetch origin "$remote"
  if test "$tree" = "$(git rev-parse 'FETCH_HEAD^{tree}')"; then
    echo "Pages is already up to date."
    exit 0
  fi
  set -- -p FETCH_HEAD
fi
commit=$(git commit-tree "$tree" "$@" -m "Publish Studyflow static planner")
git ls-tree --name-only "$commit"
git push origin "$commit:$remote"
