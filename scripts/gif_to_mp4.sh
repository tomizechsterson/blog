#!/bin/sh
# Convert a GIF into a small silent MP4 for the `clip` component, which gives
# readers a play/pause control that a GIF cannot.
#
#   scripts/gif_to_mp4.sh recording.gif static/static/videos/post-name/recording.mp4
#
# With no second argument, the MP4 is written beside the GIF. Prints the width
# and height attributes to paste into the component. Needs ffmpeg on PATH.
set -eu

if [ $# -lt 1 ] || [ $# -gt 2 ]; then
  echo "usage: $0 input.gif [output.mp4]" >&2
  exit 2
fi

INPUT=$1
OUTPUT=${2:-${INPUT%.*}.mp4}

if [ ! -f "$INPUT" ]; then
  echo "gif_to_mp4: no such file: $INPUT" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "gif_to_mp4: ffmpeg is not installed (on Ubuntu: sudo apt install ffmpeg)." >&2
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT")"

# -an                    no audio track
# -pix_fmt yuv420p       the only pixel format every browser plays, Safari included
# scale=...              H.264 needs even dimensions; round each down to an even number
# -movflags +faststart   index at the front, so the first frame shows before the rest arrives
ffmpeg -loglevel error -y -i "$INPUT" -an -pix_fmt yuv420p \
  -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -movflags +faststart "$OUTPUT"

# Printed as WIDTHxHEIGHT, e.g. 600x338.
SIZE=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$OUTPUT")
echo "$OUTPUT ($(du -h "$OUTPUT" | cut -f1))"
echo "width={${SIZE%x*}} height={${SIZE#*x}}"
