#!/usr/bin/env bash
# Pre-commit helper: bump turn-manners plugin version via TypeScript.
# Writes plugin.json and stages it so the bump is included in the same commit.
set -u

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
BUMP_SCRIPT="$REPO_ROOT/plugins/turn-manners/scripts/version-bump.ts"
PLUGIN_DIRECTORY="plugins/turn-manners"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

if ! command -v node >/dev/null 2>&1; then
  echo "turn-manners-plugin-version-bump: node not available" >&2
  exit 1
fi

if ! node "$BUMP_SCRIPT" "$PLUGIN_DIRECTORY"; then
  echo "turn-manners-plugin-version-bump failed" >&2
  exit 1
fi
exit 0
