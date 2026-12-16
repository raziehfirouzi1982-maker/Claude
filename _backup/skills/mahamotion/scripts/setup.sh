#!/bin/bash
# one-time setup per session: copy engine + identity assets, install deps, extract intro/logo clips
set -e
SK="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p /root/scripts /root/assets/lay /root/assets/spr /root/in /root/out /root/work /root/prev
cp "$SK"/scripts/*.py /root/scripts/
cp "$SK"/assets/spr/*.png /root/assets/spr/
cp "$SK"/assets/fonts/*.ttf /root/assets/
cp "$SK"/assets/logo.png /root/assets/
pip install --break-system-packages -q scikit-image scipy opencv-python-headless pillow numpy >/dev/null 2>&1 || true
# clips (if provided): intro pen-writing video -> v00 frames, end logo motion -> v10full frames
if [ -f /root/in/intro.mp4 ]; then mkdir -p /root/assets/v00 && ffmpeg -v error -y -i /root/in/intro.mp4 -q:v 2 /root/assets/v00/%04d.jpg; fi
if [ -f /root/in/logo_motion.mp4 ]; then rm -rf /root/assets/v10full && mkdir -p /root/assets/v10full && ffmpeg -v error -y -i /root/in/logo_motion.mp4 -q:v 2 /root/assets/v10full/%04d.jpg; fi
echo "mahamotion ready"
