# Brief: fix the 17 narration drifts found by the video audit

Source of findings (read first, it has exact quotes and line numbers):
`plans/261207-1747-video-narration-audit/reports/omp-video-narration-audit-report.md`, section "Bảng drift" (17 rows).
User approved: fix all 17. Two scenes will ALSO be replaced by stick-figure clips made by the controller
(api-reliability/webhook-retry, lld-1/rate-limiter); still fix their scenes.py text so the HyperFrames render is correct.

## Files you may modify
Only `interactive-lessons/<project>-video/scenes.py` for these projects:
lld-1-video, lld-2-video, patterns-creational-video, patterns-structural-video, patterns-behavioral-2-video, equals-video,
exception-video, hashmap-video, index-video, api-reliability-video, docker-k8s-video, testing-video, sql-transform-video, sql-optimize-video.
Do NOT edit lessons (web/src), timelines, public/videos, posters, video-kit, template, or any stick-video file. Do NOT render or publish.

## How to fix each row
- Change the spoken text (first arg of B(...)), its caption (second arg), and every on-screen tag/cbox/titled/code text that repeats the wrong claim
  (the audit names extra lines, e.g. lld-2 recap line 400, index line 75, sql-transform tag line 162, lld-1 tag line 259).
- Match the current lesson .ts wording and measured numbers exactly. Never invent numbers or outputs.
- Keep beat count and scene ids unchanged. Keep spoken sentences short; spell English terms the way the existing scenes.py already does
  (it is read by a Vietnamese TTS voice). Follow the local style for numbers in spoken text.
- Captions/tags must fit: keep them about as long as the text they replace.
- Vietnamese, no em dashes.

## Verify, per project (run from interactive-lessons/)
    RENDER_HOST=tuantechla@100.120.33.22 RENDER_KEY=~/.ssh/id_ed25519_lesson_render python3 video-kit/pipeline.py <project> build
    python3 video-kit/pipeline.py <project> check          # must report 0 errors
    python3 video-kit/pipeline.py <project> qc-voice       # flag changed beats whose words drift; revoice if needed
If build needs the remote TTS env vars, they are above (key file only, no password). If something fails twice, stop and report it.

## Output
Commit the scenes.py changes on your branch (conventional commit, no AI references, no push).
Report: `plans/261207-1800-video-narration-fixes/reports/omp-video-narration-fixes-report.md`
- per row: project, scene, old text, new text, check result, qc-voice result.
- list of projects that passed build + check and are ready to render.
End with:
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Summary: one or two sentences
