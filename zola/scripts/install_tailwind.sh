#!/bin/sh
# Local setup only: install the pinned Tailwind standalone CLI (Linux x64) as
# `tailwindcss`, refusing a download that does not match the pinned SHA-256.
# Vercel never runs Tailwind; it serves the committed static/css/site.css.
#
# Upgrading Tailwind: change VERSION and SHA256 together (the hash is in the
# release's sha256sums.txt), rerun this, then rerun build_css.sh and commit.
set -eu

VERSION=v4.3.5
SHA256=e47695cee3f0d90623a91f3939b08bdee610eb5ad99340adff9d4145b284d6cc
DEST=${1:-$HOME/.local/bin}

TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

curl -fsSL "https://github.com/tailwindlabs/tailwindcss/releases/download/$VERSION/tailwindcss-linux-x64" -o "$TMP"
echo "$SHA256  $TMP" | sha256sum -c -
install -m 755 "$TMP" "$DEST/tailwindcss"
"$DEST/tailwindcss" --help | head -1
