#!/usr/bin/env bash
# Regenerate platform sizes from the existing opaque Sözlər symbol.
set -euo pipefail
cd "$(dirname "$0")/../dist"
renderer=convert
if command -v magick >/dev/null; then renderer=magick; fi
for size in 152 167 180; do
  name=apple-touch-icon-$size
  if [ "$size" = 180 ]; then name=apple-touch-icon; fi
  "$renderer" icons/icon-512.png -resize "${size}x${size}" -strip -alpha off "PNG24:icons/$name.png"
done
"$renderer" icons/icon-512.png -resize 32x32 -strip -alpha off PNG24:icons/favicon-32.png
"$renderer" icons/favicon-32.png -define icon:auto-resize=32,16 -strip favicon.ico
# The maskable safe circle is 80% of the canvas width.
"$renderer" icons/icon-512.png -resize 470x470 -background '#303030' -gravity center -extent 512x512 -strip -alpha off PNG24:icons/maskable-512.png
