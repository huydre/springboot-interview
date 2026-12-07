# Brief: audit lesson video narration against the current lesson text

Read-only audit. Do not edit lessons, videos, timelines or posters. Do not render.

## Why
Lesson text was corrected (codex review fixes 2026-11-30, full lesson review 2026-12-05, Patterns/LLD rewrite 2026-12-07),
but the HyperFrames videos were rendered earlier and were not re-rendered. Confirmed drift already:
- lld-2-video/scenes.py: elevator says "SCAN với TreeSet: 5, 7, 9, 3, 1" (lesson now: that order is LOOK; SCAN goes to the end).
- lld-1-video/scenes.py: fix for count++ race offers "Atomic Long" (lesson now: AtomicLong for count alone is not enough).
- patterns-creational-video/scenes.py: Factory Method creator drawn as `abstract Notifier` (lesson now: default creator, subclass overrides).

## Task
For every `interactive-lessons/*-video/` project whose `video.json` name matches a lesson `videoDir`:
1. Extract spoken text and on-screen captions/tags from `scenes.py` (B(...) first arg = spoken, second = caption; tag/cbox/titled text = on-screen).
2. Compare with the current lesson `interactive-lessons/web/src/data/lessons/<slug>.ts` and with the Wrong/Misleading findings in
   `plans/261205-1804-full-lesson-review/reports/*.md` and `interactive-lessons/web/plans/reports/*codex-review*`.
3. Flag only real contradictions: a claim, number, API name or recommendation in the video that the lesson now says is wrong,
   or a number that differs from the lesson's measured output. Ignore wording/style differences.
4. Skip clips replaced by stick-figure videos (lesson file comment "is the stick-figure clip"): sync/race, completablefuture/dash,
   deadlock/dl, threadpool/flow, tx-pitfalls/self, patterns-structural/proxy, patterns-creational/builder,
   patterns-behavioral-1/strategy, patterns-behavioral-2/chain, lld-1/token-bucket, lld-2/movie-ticket.

## Output
Report: `plans/261207-1747-video-narration-audit/reports/omp-video-narration-audit-report.md`
- Table: lesson slug | scene id | video says (quote, with scenes.py line) | lesson now says (quote, with .ts line) | severity (Wrong / Misleading) | fix suggestion (re-record beat text, or replace clip with stick video).
- Separate short list of scenes where a stick-figure video would clearly help (abstract concept with a real-world story), max 10, ranked.
- Vietnamese prose, no em dashes. Never invent outputs; quote files.
End with:
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Summary: one or two sentences
