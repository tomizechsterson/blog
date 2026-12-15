#!/bin/sh
# Local setup only: install the pinned Biome binary (Linux x64) as `biome`,
# refusing a download that does not match the pinned SHA-256. Biome lints and
# formats static/js, styles/, and the JSON config; see scripts/lint.sh.
#
# Upgrading Biome: change VERSION and SHA256 together (the hash is the digest
# GitHub lists for the release asset), update "$schema" in biome.json to the
# same version, and rerun this.
set -eu

VERSION=2.6.9
SHA256=5409e32eb17b47e0d1d9bbf213b749eba1f9c35d8b18fbd2ee55971157918a57
DEST=${1:-$HOME/.local/bin}

TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

# Biome's release tags are "@biomejs/biome@<version>", URL-encoded here.
curl -fsSL "https://github.com/biomejs/biome/releases/download/%40biomejs%2Fbiome%40$VERSION/biome-linux-x64" -o "$TMP"
echo "$SHA256  $TMP" | sha256sum -c -
install -m 755 "$TMP" "$DEST/biome"
"$DEST/biome" --version
