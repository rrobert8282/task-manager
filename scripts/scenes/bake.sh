#!/bin/sh
# Bakes the scenes into public/scenes/*.asca with asca_convert from asciiwall:
#   ASCA_CONVERT=~/Chambing/ASCII-Converter/core/build/asca_convert scripts/scenes/bake.sh
set -eu
here=$(dirname "$0")
conv=${ASCA_CONVERT:?set ASCA_CONVERT to the asca_convert binary}
mkdir -p "$here/../../public/scenes"
for scene in ocean space aurora; do
  node "$here/scenes.mjs" "$scene" |
    "$conv" --in 400x336 --cols 100 --rows 42 --fps 12 --stable 6 -o "$here/../../public/scenes/$scene.asca"
done
ls -l "$here/../../public/scenes"
