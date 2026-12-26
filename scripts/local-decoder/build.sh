#!/bin/sh
# Rebuild the preview worker using Zig 0.14.1's bundled Clang.
set -eu
cd "$(dirname "$0")"
zig cc -target wasm32-freestanding -msimd128 -nostdlib -Wl,--no-entry \
  -fno-builtin -O3 -ffast-math -Wl,--export-memory -s -o ../../dist/translator/ranked.wasm model.c
chmod 644 ../../dist/translator/ranked.wasm
