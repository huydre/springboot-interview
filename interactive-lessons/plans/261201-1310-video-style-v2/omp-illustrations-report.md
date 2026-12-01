# SVG illustration handoff

`video-kit/illustrations.py` exports 11 helpers. Every wrapper has `id_` and class `r`. Coordinates mark the body’s top-left corner; `title_word` spans the canvas. Child IDs append the suffixes below to `id_`. Reveal the wrapper; target child IDs for state changes. Retint the wrapper with `--tone`.

| Function | Child ID suffixes | State / placement |
| --- | --- | --- |
| `glass_tile` | `-body`, `-glyph`, optional `-label` | `icon_name` uses bundled Lucide names or aliases. |
| `server_rack` | `-body`, `-header`, `-status`, `-dots`, `-rowN`, `-ledN`, `-ventsN`, optional `-label` | `state="busy"` lights bay LEDs; default `"idle"` dims them. |
| `database` | `-disc0`…`-disc2`, `-led0`…`-led2`, optional `-label` | Top-down indices; LEDs stay amber through body retints. |
| `worker` | `-body`, `-glyph`, `-track`, `-bar`, `-slot`, optional `-label` | `dashed=True` for not created. Animate `-bar` CSS width. Slot center is `(x + w/2, y + h - 50)`. |
| `queue_lane` | `-body`, `-cN`, optional `-label` | Cell `N` starts at `(x + 12 + N*(cell+gap), y + 12)`. `unbounded=True` masks the right edge; sibling jobs are not masked. |
| `job` | `-body`, `-number` | Notched square ticket. |
| `config_panel` | `-body`, optional `-title`, `-rN`, `-nameN`, `-vN`, plus `-tN`, `-kN` for sliders/toggles | Slider value is a fraction in `[0,1]` or `(fraction, display_value)`. Toggle value is `bool`. Pill value is text. Animate knob CSS `left` relative to its track. |
| `client` | `-body`, `-screen` and `-detail` for devices, `-glyph` for users, optional `-label` | `laptop`, `phone`, `monitor`, `users`. |
| `badge` | `-glyph`, optional `-text` | `clock`, `error`, `ok`, `warn`; tone defaults by kind. |
| `burst` | `-ring`, `-rays` | Static marks, no time-dependent state. |
| `title_word` | `-accent` when matched | Colors the first occurrence of `accent`. |

`N` is zero-based. Run `python3 video-kit/illustrations_preview.py` to rebuild both pages. Preview and screenshots are in:

```text
/private/tmp/claude-501/-Users-hnam-orca-projects-springboot-interview/c087c8d3-28e2-41a2-bb7c-a8f314b55758/scratchpad/
  illus-preview.html
  illus-preview-hardware.png
  illus-preview-pool-states.png
```

**Verified:** Python import; Chromium page switching; 35 visible illustrations across two 1920×1080 pages; 204 unique IDs; no clipped wrappers or labels and no overlapping labels. Browser checks exercised rack busy/idle contrast and live retint, bounded/unbounded mask, worker slot fit and bar width, slider knob movement, and settings text. Both screenshots saved at 1920×1080. No video render run.

**Open issue:** Browser captured screenshots and loaded the reference/rejected sheets, but image input was unavailable and the separate vision endpoint rejected authentication. Direct visual comparison remains unverified.

Status: DONE_WITH_CONCERNS
All 11 helpers and two preview pages delivered; browser behavior verified, visual comparison pending.
