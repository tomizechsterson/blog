#!/bin/sh
# Local setup, once per clone: enable the pre-commit hook by linking
# scripts/pre-commit into .git/hooks. A link, not a copy, so later edits to
# the hook take effect without rerunning this.
#
# Git LFS keeps its own hooks in the same folder; they are left alone.
set -eu

cd "$(git rev-parse --show-toplevel)"
HOOK="$(git rev-parse --git-path hooks)/pre-commit"

if [ -e "$HOOK" ] && [ ! -L "$HOOK" ]; then
  echo "install_hooks: $HOOK already exists and is not ours; leaving it alone." >&2
  exit 1
fi

ln -sf ../../scripts/pre-commit "$HOOK"
echo "pre-commit hook enabled: $HOOK -> scripts/pre-commit"
