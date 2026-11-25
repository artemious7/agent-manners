#!/usr/bin/env bash
# Pre-commit helper: bump a plugin version via TypeScript.
# Writes plugin.json and stages it so the bump is included in the same commit.
# Usage: version-bump.sh <plugin-directory-relative-to-repo-root>
set -u

PLUGIN_DIRECTORY="${1:-}"
if [ -z "$PLUGIN_DIRECTORY" ]; then
  echo "usage: version-bump.sh <plugin-directory-relative-to-repo-root>" >&2
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUMP_SCRIPT="$REPO_ROOT/scripts/version-bump.ts"
PLUGIN_NAME="$(basename "$PLUGIN_DIRECTORY")"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

if ! command -v node >/dev/null 2>&1; then
  echo "${PLUGIN_NAME}-plugin-version-bump: node not available" >&2
  exit 1
fi

if ! node "$BUMP_SCRIPT" "$PLUGIN_DIRECTORY"; then
  echo "${PLUGIN_NAME}-plugin-version-bump failed" >&2
  exit 1
fi
exit 0
