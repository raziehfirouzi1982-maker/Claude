#!/bin/bash
# Copies the 3D models + fonts the motion needs into web/assets and web/fonts, then bundles.
# Run from anywhere: bash aktischicht/motion/src/setup_assets.sh
set -e
cd "$(dirname "$0")"; R=../..   # R = aktischicht/
mkdir -p web/assets web/fonts
cp $R/packaging/models/nanoex_packaging_full.glb web/assets/
cp $R/leg/leg_foot_ulcer.glb $R/leg/wound_cover_guide.glb web/assets/
cp $R/hand/hand_rigged.glb web/assets/
cp $R/hand/mocap/mocap.glb web/assets/
[ -d node_modules ] || npm i
for w in 400 500 600 700 800; do cp node_modules/@fontsource/poppins/files/poppins-latin-$w-normal.woff2 web/fonts/; done
npx esbuild web/main.js --bundle --format=esm --outfile=web/bundle.js --supported:top-level-await=true
echo "ready: node render.js 0 6258"
