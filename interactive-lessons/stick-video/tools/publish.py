"""Put a finished stick-figure video into a web lesson as one scene's clip.

    python3 tools/publish.py <topic> <lesson-file> <scene-id> <poster-second>
    e.g. python3 tools/publish.py deadlock deadlock dl 20.6

Copies <topic>/<topic>.mp4 over web/public/videos/<videoDir>/<scene>.mp4, grabs the poster frame, bumps the
lesson's videoVersion (cache buster) and adds a comment saying where that clip comes from.
"""
import hashlib
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parent / "web"
topic, lesson, scene, at = sys.argv[1:5]
ts = WEB / "src/data/lessons" / f"{lesson}.ts"
s = ts.read_text(encoding="utf-8")
video_dir = re.search(r'videoDir: "/videos/([^"]+)"', s).group(1)
slug = re.search(r'slug: "([^"]+)"', s).group(1)
dst = WEB / "public/videos" / video_dir
shutil.copyfile(ROOT / topic / f"{topic}.mp4", dst / f"{scene}.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", at, "-i", str(ROOT / topic / f"{topic}.mp4"), "-frames:v", "1", "-vf", "scale=1280:-1", "-q:v", "4",
                str(WEB / "public/posters" / slug / f"{scene}.jpg")], check=True)
h = hashlib.sha1()
for f in sorted(dst.glob("*.mp4")):
    h.update(f.read_bytes())
s = re.sub(r'videoVersion: "[0-9a-f]{8}"', f'videoVersion: "{h.hexdigest()[:8]}"', s, count=1)
note = f"  // {scene}.mp4 is the stick-figure clip rendered in stick-video/{topic}, not part of the HyperFrames render: re-copy it after a publish.\n"
if note not in s:
    anchor = "  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.\n"
    s = s.replace(anchor, anchor + note, 1) if anchor in s else s.replace(f'  videoDir: "/videos/{video_dir}",\n', note + f'  videoDir: "/videos/{video_dir}",\n', 1)
ts.write_text(s, encoding="utf-8")
print(f"{scene}.mp4 -> {dst.relative_to(WEB)}, videoVersion {h.hexdigest()[:8]}")
