#!/bin/bash
set -eu
cd "$(dirname "$0")"
export CHECK_OUT="${1:-/tmp/night-check}"
KERNEL_ONLY=1 bash build.sh
node audition.mjs "$CHECK_OUT"
for n in entry low seam late; do
 ffmpeg -v error -y -i "$CHECK_OUT/$n.wav" -ar 16000 "$CHECK_OUT/$n-ears.wav"
done
