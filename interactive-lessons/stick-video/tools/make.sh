#!/usr/bin/env bash
# Full build of one stick-figure video: narration, frames, sound effects, final mux -> <topic>/<topic>.mp4
#   RENDER_HOST=user@host RENDER_KEY=~/.ssh/key PLAYWRIGHT_CORE=/path/to/playwright-core tools/make.sh <topic>
set -euo pipefail
cd "$(dirname "$0")/.."
T=${1:?topic folder}
PY=../.tts-env/bin/python
$PY tools/voice.py "$T"
node tools/render.js "$T" video
$PY tools/sfx.py "$T"
ffmpeg -v error -y -i "$T/silent.mp4" -i "$T/audio/mix.wav" -c:v libx264 -preset slow -crf 27 -tune animation -pix_fmt yuv420p \
  -c:a aac -b:a 128k -af loudnorm=I=-14:TP=-1.5 -shortest -movflags +faststart "$T/$T.mp4"
rm "$T/silent.mp4"
ls -la "$T/$T.mp4"
