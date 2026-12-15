#!/bin/bash
# Final assembly: frames (/tmp/frames/f%05d.jpg) + narration + fx/music (/tmp/fx.wav) -> MP4
# Output spec of the delivered file: H.264 High yuv420p 1920x1080 30fps ~1.6 Mbps, AAC-LC 48 kHz stereo ~200 kbps, 208.6 s.
set -e
cd "$(dirname "$0")"
NARR=${NARR:-../../references/audio/narration_en.wav}
OUT=${OUT:-../output/NanoEx_motion.mp4}
ffmpeg -y -framerate 30 -i /tmp/frames/f%05d.jpg -i "$NARR" -i /tmp/fx.wav \
  -filter_complex "[1:a]aresample=48000,apad[n];[n][2:a]amix=inputs=2:duration=longest:normalize=0[a]" \
  -map 0:v -map "[a]" -t 208.6 -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 23 -preset slow \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT"
