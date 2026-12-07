#!/bin/sh
# Vercel install step: fetch the pinned Zola release and refuse to extract it
# unless it matches the pinned SHA-256. Lives in a script because vercel.json
# caps installCommand at 256 characters.
#
# Upgrading Zola: change VERSION and SHA256 together. The hash is the digest
# GitHub lists for the release asset.
set -eu

VERSION=v0.23.6
SHA256=7d77a4220a4f699cba2fc0e0c7859f780e887e269159ad4fab90e11ea16c906f
# Outside the checkout: the tarball's `zola` binary would collide with the zola/ directory.
DEST=${1:-/tmp}

ARCHIVE="$DEST/zola.tar.gz"
URL="https://github.com/getzola/zola/releases/download/$VERSION/zola-$VERSION-x86_64-unknown-linux-musl.tar.gz"

curl -fsSL "$URL" -o "$ARCHIVE"
echo "$SHA256  $ARCHIVE" | sha256sum -c -
tar -xzf "$ARCHIVE" -C "$DEST" zola
