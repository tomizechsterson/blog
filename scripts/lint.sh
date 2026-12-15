#!/bin/sh
# Lint and format-check the hand-written JavaScript, the stylesheet source, and
# the JSON config with Biome. Nothing runs this automatically; run it before
# committing a change to those files.
#
#   scripts/lint.sh           report problems
#   scripts/lint.sh --write   also apply formatting and safe fixes
#
# Which files and rules apply is set in biome.json.
set -eu

cd "$(dirname "$0")/.."
exec biome check "$@"
