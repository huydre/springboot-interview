# omp task: rewrite the Design Patterns and LLD lessons with real-world examples, and draft stick-figure video scripts

Repo: `/Users/hnam/orca/projects/springboot-interview` (you run in your own worktree of it). Web app: `interactive-lessons/web/`.
Reply to the user in Vietnamese, no em dashes anywhere (prose, code comments, commit messages).

## Why
The user found lessons hard to follow when they explain a concept in the abstract. The fix that worked: run each
lesson on ONE concrete, real-world backend example, with an everyday analogy and the production pitfalls.
Reference rewrite: commit `fbc0488` (`interactive-lessons/web/src/data/lessons/completablefuture.ts`), read its diff first.

## Scope: 6 lessons
`interactive-lessons/web/src/data/lessons/`: `patterns-creational.ts`, `patterns-structural.ts`,
`patterns-behavioral-1.ts`, `patterns-behavioral-2.ts`, `lld-1.ts`, `lld-2.ts` (helpers in `pattern-kit.ts`).
Earlier review findings for these files: `plans/261205-1804-full-lesson-review/reports/design-patterns-review.md`.
Fix every Wrong and Misleading item listed there for these files.
House rules: `interactive-lessons/web/docs/lesson-presentation-guide.md`.

## What to change
1. Every pattern section opens with a concrete situation from a Java/Spring backend (an order service, payments,
   notifications, file export...), then the everyday analogy, then the pattern, then cost/limits/when NOT to use it.
   Show where the JDK or Spring already uses the pattern (e.g. `InputStream` decorators, `@Transactional` proxy,
   `JdbcTemplate` template method, `ApplicationEventPublisher` observer, Servlet `FilterChain`, `HttpRequest.newBuilder()`),
   only when you are sure; if a claim depends on version say which (Java 21, Spring Boot 3.x).
2. LLD lessons: keep the problems, make the answer flow concrete (requirements -> entities -> key classes -> one
   tricky case with code -> trade-offs), and mark which pattern each design uses and why.
3. Plain short sentences, define each term at first use, one job per paragraph.
4. Keep every existing `id`, `scene`, `widget`, quiz and section id stable (videos and progress depend on them).
   Do not touch `src/data/timelines/`, `public/videos/`, `public/posters/`, or any video project folder.
   You may add new sections/quizzes if a common interview question is missing; give them new ids.
5. Any Java code or output shown: compile and run it on the local JDK 21 (scratch dir
   `/private/tmp/claude-501/s/527320191793/scratchpad/omp-patterns-java/`), and only write "Đã chạy" with real output.
   Do not invent numbers.

## Stick-figure video candidates (draft only, do not render)
The project now makes short cartoon videos with two staff characters, An (blue cap) and Bình (orange cap), acting out
one real situation (see `interactive-lessons/stick-video/race-condition/script.json` and `completable-future/script.json`).
For each of the 6 lessons pick the ONE pattern/case that a 40-55 s story would explain best, and write
`interactive-lessons/stick-video/<topic>/script.json` (topic in kebab-case, e.g. `strategy-payment`):
- a JSON list of 9-13 lines `{"say": ..., "cap": ..., "gap": 0.5-0.9}`;
- `cap` is the caption (normal spelling, digits allowed); `say` is what the Vietnamese TTS reads: write numbers as words
  and respell English terms so a Vietnamese voice says them (examples used so far: "rây con đi sần" = race condition,
  "xinh crơ nai" = synchronized, "com plít tơ bồ phiu chơ" = CompletableFuture, "then com bai" = thenCombine,
  "thoét" = thread, "kiu" = queue, "đét lóc" = deadlock);
- the first line starts the story (no definitions), the problem shows before the fix, the pattern name appears late,
  the last line ties it to the code name;
- also write `interactive-lessons/stick-video/<topic>/storyboard.md`: per line, what is on screen (props, who does what,
  which word triggers it), and which lesson file + section `scene` id the clip should replace.
Do not create web/, audio or renders for these; the controller builds them.

## Verify and finish
- In `interactive-lessons/web`: `npx tsc --noEmit -p .` and `npx eslint src/data/lessons/<the 6 files>` clean
  (pre-existing warnings elsewhere are fine), `npx vite build` passes.
- Commit on your branch with conventional commits, no AI references, e.g.
  `docs(lesson): strategy section follows one checkout choosing a payment provider`. Do not push, merge or deploy.
- Write `plans/261207-1635-patterns-lld-rewrite/reports/omp-patterns-lld-rewrite-report.md`: what changed per lesson,
  review findings fixed / skipped (why), Java runs with outputs, the video candidates, open questions.
  End with `Status: DONE | DONE_WITH_CONCERNS | BLOCKED` and a one-line summary.
- Then tell the user in your tab (Vietnamese) where the report is.
