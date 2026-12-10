#!/bin/sh
# Bakes scripts/scenes/list/*.mjs into public/scenes/*.asca with asca_convert from asciiwall:
#   ASCA_CONVERT=~/Chambing/ASCII-Converter/core/build/asca_convert scripts/scenes/bake.sh [name...]
set -eu
here=$(dirname "$0")
conv=${ASCA_CONVERT:?set ASCA_CONVERT to the asca_convert binary}
out="$here/../../public/scenes"
mkdir -p "$out"
names=${*:-$(cd "$here/list" && ls *.mjs | sed 's/\.mjs$//')}
for name in $names; do
  printf "%-8s " "$name"
  node "$here/render.mjs" "$here/list/$name.mjs" |
    "$conv" --in 400x336 --cols 100 --rows 42 --fps 12 --stable 6 -o "$out/$name.asca" 2>&1 | grep -E "size|changed" | tr '\n' ' '
  echo
done
