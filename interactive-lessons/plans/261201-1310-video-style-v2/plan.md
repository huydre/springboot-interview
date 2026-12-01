# Video style v2 (ByteMonk-like, clean): threadpool pilot

Status: in progress (2026-12-01). Pilot: `threadpool-video`. Later: roll out to other lesson videos.

## Feedback on v1 (neon pilot)
- Gear icon broken (hand-drawn path) -> Lucide icons (`video-kit/lucide/`, ISC).
- No camera motion -> continuous slow drift per scene + authored push-ins (FOCUS) to the part being narrated.
- Too much glow -> thin strokes, one soft glow at most, dark negative space.
- Progress bar at the bottom -> removed.
- Motion and transitions feel cheap, "AI slop" -> no overshoot pops, no whip streak; soft blur/scale reveals, diagram morphs in place.
- Code on screen -> clean SVG illustrations (server, DB, queue, config panel...) instead.

## Reference (ByteMonk channel, studied: Discord backend, PayPal, Uber, Outlook outage)
Frames: scratchpad `ref2/shots`, `ref2/trans`, `ref2/more` (not in repo).
- Near-black navy canvas, one soft light from the top, very faint grid, lots of empty space.
- Few elements per screen; left-to-right pipelines with thin arrows and small travelling dots.
- "Glass tile" icons: rounded square, blue gradient body, white line icon inside, label under.
- Detailed but flat illustrations: server rack (rows, LEDs, "..." header), DB cylinder with lights, gateway.
- Concept title at top centre (one or two words, sometimes one word coloured) fades in then out.
- Hero numbers ("10,000,000 / CONNECTIONS").
- Red = incident (lines and rims turn red), back to blue when fixed.
- Camera: slow continuous push/drift; diagram re-centres when it grows.

## Work split
| Owner | Files | Task |
|---|---|---|
| omp | `video-kit/illustrations.py` (new), preview HTML in scratchpad | SVG illustration library, see `omp-brief.md` |
| Claude | `video-kit/build.py`, `motion.py`, `themes/neon.css`, `threadpool-video/scenes.py` | camera drift, transitions, soft reveals, glow/progress cleanup, Lucide, scenes rewritten to use illustrations |

## Acceptance
- `pipeline.py threadpool-video check` 0 errors; qc-frames read for every beat.
- No code blocks on screen in threadpool except where the API name itself is the point (short pill labels).
- User reviews the render before any web publish or rollout.
