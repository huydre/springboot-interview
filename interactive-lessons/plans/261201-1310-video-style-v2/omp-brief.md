# omp task: SVG illustration library for lesson videos (ByteMonk-like, clean)

You build ONE new file: `/Users/hnam/orca/projects/springboot-interview/interactive-lessons/video-kit/illustrations.py`,
plus a preview page. Another agent (Claude) edits build.py, motion.py, themes/neon.css and the scenes at the same time:
do NOT edit any other file in the repo. Do not commit, push, render or deploy.

## Context
- Lesson explainer videos are HTML (HyperFrames + GSAP), authored in Python: `<topic>-video/scenes.py` builds markup with
  helpers from `video-kit/motion.py` (read it: `el`, `box`, `icon`, `nicon`, `zone`, `slot`, `task`, `bignum`).
- Canvas 1920x1080, theme `video-kit/themes/neon.css` (read it for colours: `--cyan #5b8cff`, `--green #3ee08f`,
  `--red #ff4f6d`, `--amber #ffb547`, `--violet #a879ff`; `.cyan/.green/...` classes set `--tone`).
- Icons: `motion.icon(name, size)` returns a Lucide line icon (files in `video-kit/lucide/*.svg`, ISC). More Lucide icons
  can be copied from `/private/tmp/claude-501/-Users-hnam-orca-projects-springboot-interview/c087c8d3-28e2-41a2-bb7c-a8f314b55758/scratchpad/icons/x/package/icons/` into `video-kit/lucide/`.
- Plan and feedback: `plans/261201-1310-video-style-v2/plan.md` (read it).
- Reference frames (look at them, they are the target look):
  `/private/tmp/claude-501/-Users-hnam-orca-projects-springboot-interview/c087c8d3-28e2-41a2-bb7c-a8f314b55758/scratchpad/ref2/shots/sheet1.png`, `sheetB.png`,
  `.../ref2/more/sheet-pp.png`, `sheet-ol.png`, `.../ref2/trans/strip-d.png`, `strip-e.png`.
- Our current (rejected as too glowy / AI-slop) frames: `/Users/hnam/orca/projects/springboot-interview/interactive-lessons/threadpool-video/.hyperframes/qc-frames/contact-sheet-*.jpg`.

## Style rules
- Clean, flat-ish, premium. Thin strokes (1.5 to 2.5 px at 1080p), at most ONE subtle glow per illustration
  (e.g. `drop-shadow(0 0 8px rgba(91,140,255,.35))`), no neon overdose, no thick outlines.
- Colour through `var(--tone)` (fallback `#5b8cff`) so a scene can retint red/green by changing `--tone`.
- Dark bodies (`#0b0f2a` to `#141a3d`), light rims (`rgba(150,170,255,.35)`), white/near-white glyphs, tiny uppercase
  labels (Be Vietnam Pro 600, 18 to 20 px, letter-spacing .12em, colour `#9aa3d6`).
- Deterministic: no random, no time. Pure functions returning strings.
- Every animatable sub-part has its own id `f"{id_}-<part>"` (documented in the docstring), e.g. LEDs, rows, slider knobs,
  so scenes can light or move them. Wrapper elements carry class `r` (hidden until revealed), like motion.el does.

## Functions to provide (signatures can add optional args; keep these names)
Each returns markup positioned absolutely at (x, y) in the 1920x1080 world, via `motion.el` or the same pattern.
1. `glass_tile(id_, x, y, size, icon_name, label="", tone="cyan")` – ByteMonk/PayPal "glass tile": rounded-square body
   with a vertical gradient of the tone, soft inner highlight on top, white Lucide icon centred, label under.
2. `server_rack(id_, x, y, w=150, h=190, label="", tone="cyan", rows=4)` – front view: header with status dot and "•••",
   `rows` drive bays with a small LED (`-led0..`) and slot lines. Optional state "busy" (LEDs lit).
3. `database(id_, x, y, w=130, label="", tone="cyan")` – stacked cylinder (3 discs) with small amber lights.
4. `worker(id_, x, y, w=180, h=210, label="", tone="green")` – one thread of a pool: card with a cog glyph (Lucide `cog`),
   a thin activity bar (`-bar`, width animatable) and a slot area where a task chip sits; variants solid / dashed (not yet created).
5. `queue_lane(id_, x, y, cells=10, cell=72, gap=14, label="", tone="cyan", unbounded=False)` – container with cells
   (`-c0..`); `unbounded=True` fades the right end out to suggest "no limit".
6. `job(id_, x, y, n, tone="cyan", size=58)` – a task/job chip that reads as a "ticket" (small notch or fold), number inside.
7. `config_panel(id_, x, y, w, rows, title="", tone="cyan")` – replaces code on screen. rows = [(label, value, kind)] with
   kind "slider" (track + knob at a fraction, value text), "toggle", "pill" (text value). Ids `-r0..`, knob `-k0..`.
8. `client(id_, x, y, kind="laptop"|"phone"|"monitor"|"users", label="", tone="cyan", size=110)` – client devices.
9. `badge(id_, x, y, kind="clock"|"error"|"ok"|"warn", text="", tone=None)` – small rounded pill with icon + text.
10. `burst(id_, x, y, tone="red")` – small impact mark for "rejected/crash" (thin rays + ring), seek-safe (static shape).
11. `title_word(id_, text, y=120, accent=None)` – concept title at top centre; `accent` = substring coloured with tone.

## Preview and verification
- Write `video-kit/illustrations_preview.py` that renders every function (with a few states/tones) into
  `/private/tmp/claude-501/-Users-hnam-orca-projects-springboot-interview/c087c8d3-28e2-41a2-bb7c-a8f314b55758/scratchpad/illus-preview.html` (1920x1080 pages,
  includes `video-kit/template.html`'s CSS + `themes/neon.css`, all `.r` forced visible).
- Screenshot it if you can (e.g. `npx --yes playwright@1 screenshot --viewport-size=1920,1080 file://... out.png`),
  look at it, and iterate until it is clean. Compare with the reference sheets.
- `python3 -c "import sys; sys.path.insert(0,'video-kit'); import illustrations"` must import cleanly.

## Report
Write `plans/261201-1310-video-style-v2/omp-illustrations-report.md`: functions, ids per function, screenshots path,
open issues. End with `Status: DONE | DONE_WITH_CONCERNS | BLOCKED` and a one-line summary.
