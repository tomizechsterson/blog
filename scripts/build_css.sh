#!/bin/sh
# Compile styles/tailwind.css into static/css/site.css, the committed stylesheet
# the site serves. Vercel does not run this; commit the output.
#
# Needs the Tailwind standalone CLI on PATH as `tailwindcss` (see README.md).
# Extra arguments pass through, e.g. `build_css.sh --watch` while editing.
#
# CSS_OUTPUT overrides where the result is written. The pre-commit hook uses it
# to compile a scratch copy and compare it with the committed file.
set -eu

cd "$(dirname "$0")/.."
exec tailwindcss --input styles/tailwind.css --output "${CSS_OUTPUT:-static/css/site.css}" --minify "$@"
