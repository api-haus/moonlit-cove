#!/usr/bin/env bash
set -euo pipefail

mode=${1:-}
case "$mode" in
  compare|water-test|stir-test|materials-test|materials|room-test|room|bowl|night) ;;
  *)
    printf 'Usage: npm run simulate -- {compare|water-test|stir-test|materials-test|materials|room-test|room|bowl|night} [output directory]\n' >&2
    exit 2
    ;;
esac

root=$(cd -- "$(dirname -- "$0")/.." && pwd)
output=${2:-"$root/simulations/out/$mode"}
mkdir -p -- "$output"
output=$(cd -- "$output" && pwd)

if [[ "$mode" == compare ]]; then
  # The archived header implements the same ABI. Keep the experiment away
  # from the production sources and give each model its own output.
  scratch=$(mktemp -d)
  trap 'rm -rf "$scratch"' EXIT
  cp "$root"/{build.sh,water.c,ambience.h,spatial.h,room.h,rim.h,shore.h,purr.h,materials.h} "$scratch/"
  cp "$root/simulations/bowl-sparse.h" "$scratch/bowl.h"
  # Supply the mixer's room state without modifying the archived model.
  printf '\n#include "spatial.h"\n' >> "$scratch/bowl.h"
  KERNEL_ONLY=1 CHECK_OUT="$output/sparse" bash "$scratch/build.sh"
  KERNEL_ONLY=1 CHECK_OUT="$output/current" bash "$root/build.sh"
  for model in sparse current; do
    printf '\n%s model\n' "$model"
    node "$root/audition.mjs" "$output/$model" water-counts
  done
else
  KERNEL_ONLY=1 CHECK_OUT="$output" bash "$root/build.sh"
  if [[ "$mode" == night ]]; then
    node "$root/audition.mjs" "$output"
  else
    node "$root/audition.mjs" "$output" "$mode"
  fi
fi
