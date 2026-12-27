#!/bin/bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

out=report/published
# Use Git's staged blob IDs, so filenames, deletions and partial staging count.
inputs() {
  git ls-files --stage -z -- . ':(exclude)report/published/**' \
    ':(exclude).github/**' ':(exclude).githooks/**' ':(exclude)docs/agents/**' \
    ':(exclude)AGENTS.md' | git hash-object --stdin
}

current() {
  local html stamp
  html=$(git rev-parse --verify ":$out/index.html" 2>/dev/null) || return 1
  stamp=$(git show ":$out/build" 2>/dev/null) || return 1
  [[ "$stamp" == "$source_id $html" ]]
}

source_id=$(inputs)
case "${1:-}" in
  check)
    if ! current; then
      echo 'Missing or stale Pages report. Run bash report/pages.sh prepare and commit the result.' >&2
      exit 1
    fi
    exit 0 ;;
  prepare) if current; then exit 0; fi ;;
  *) echo 'Usage: bash report/pages.sh prepare|check' >&2; exit 2 ;;
esac

check_output() {
  if ! git diff --quiet -- "$out" || [[ -n $(git ls-files --others -- "$out") ]]; then
    echo "Save changes in $out before rebuilding the report." >&2
    exit 1
  fi
}

check_output
# The builder reads relative assets and imports JS modules. Isolate the entire index.
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
git checkout-index --all --prefix="$tmp/"
(
  # Changed rendering code or libraries require fresh screenshots.
  if [[ -f "$tmp/$out/index.html" ]] && git diff --cached --quiet -- "$out" report.html report/build.mjs report/package-lock.json; then
    export REPORT_REUSE_PREVIEWS=1
  fi
  GIT_DIR=$(git rev-parse --absolute-git-dir)
  GIT_INDEX_FILE=$(git rev-parse --path-format=absolute --git-path index)
  export GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE="$tmp"
  cd "$tmp"
  npm ci --prefix breakout --ignore-scripts --no-audit --no-fund
  npm ci --prefix report --ignore-scripts --no-audit --no-fund
  REPORT_DATE=$(date +%F) npm run build --prefix report
  npm test --prefix report
)
if [[ $(inputs) != "$source_id" ]]; then
  echo 'Staged files changed during the build. Retry the commit.' >&2
  exit 1
fi

check_output
mkdir -p "$out"
cp "$tmp/report/_site/index.html" "$out/index.html"
printf '%s %s\n' "$source_id" "$(git hash-object "$out/index.html")" > "$out/build"
git add -- "$out/index.html" "$out/build"
current
