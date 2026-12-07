# omp task: review every lesson of InterviewLab (report only)

Repo: `/Users/hnam/orca/projects/springboot-interview` (branch `main`). Web app: `interactive-lessons/web/`.
Live site: https://interview.openclaw-box.com. Reply to the user in Vietnamese, no em dashes.

## Why
The user will go through all lessons once, then practise many mock interviews with an AI and re-study what fails.
So each lesson must be correct, easy to follow without the video, and let the learner answer the common
interview questions on that topic. Find what blocks that.

## Scope
- Read: `interactive-lessons/web/src/data/course.ts` (course groups and lesson order), every file in
  `interactive-lessons/web/src/data/lessons/*.ts` (about 94 files, ~42k lines), `src/data/sql/`, `glossary.ts`,
  `model-answers-en.ts`, `weekly-quiz-cards.ts`, `sd-problems.ts`.
- House rules: `interactive-lessons/web/docs/lesson-presentation-guide.md` (section order, writing rules).
- Do NOT edit any file under `interactive-lessons/`. Do not commit, push or deploy. This is a review; the user
  approves fixes later.
- Work course by course in the order of `course.ts` (java-core, java-collections, jvm, concurrency,
  design-patterns, spring, database, jpa, api-security, cache-messaging, production, system-design, behavioral,
  review, labs, then the SQL course). Use subagents per course if you can, one course per agent.

## Reference: https://steelreed.com/
A small Vietnamese studio that builds backend tools (Cronbell: cron job monitoring; QueryFence: fails the build
when a SQL query forgets its tenant filter). Borrow its way of writing and its principles, not its content:
1. **Start from a concrete incident.** Their homepage opens with "close-month missed its 02:00 run. Last success
   Oct 9 at 02:00, 38 s." and a real build failure naming the file and line. A lesson section should open with a
   concrete situation and real data, not a definition. Flag sections that start abstract.
2. **Plain words, one job per block.** Short sentences, each term defined at first use. Flag jargon walls, long
   paragraphs, and sections doing several jobs.
3. **When unsure, say so.** Flag claims that depend on version, database, config or vendor but are written as
   universal (e.g. MySQL vs PostgreSQL behaviour, Spring Boot 2 vs 3, Java 8 vs 21). Flag "Đã chạy / Đã đo" or
   exact numbers that look unmeasured.
4. **Show the misses too.** Every technique should state its cost, its limits and when not to use it. Flag
   sections that only sell a solution.
5. **Dated and specific.** Versions named where they matter (Java 21, Spring Boot 3.x, PostgreSQL 16...).
Also note real-world backend topics their products point at (missed/overlapping scheduled jobs, multi-tenant data
isolation) if no lesson covers them; list as gaps, do not write them.

## What to check per lesson
- **Wrong** (highest): factual errors in prose, code, quiz answers, model answers. For doubtful Java claims, run
  a small program on the local JDK 21 in
  `/private/tmp/claude-501/s/527320191793/scratchpad/omp-review-java/` and quote the output.
- **Misleading**: true only under conditions not stated; outdated API or default.
- **Interview gap**: common interview questions on the topic the lesson does not let the learner answer.
  Name the question.
- **Unclear**: breaks the presentation guide (no problem-first, term undefined, quiz asks something not taught,
  widget lead-in missing) or the steelreed principles above.
- **Style**: em dashes, anything else minor. Batch these, do not list each one.
Skip pure taste. Every finding needs file path + line (or section id) and a concrete suggested fix.

## Output
- One report per course: `plans/261205-1804-full-lesson-review/reports/<course-id>-review.md`, findings
  grouped by severity, most severe first.
- `plans/261205-1804-full-lesson-review/summary.md`: totals per course and severity, the top 15 fixes to do
  first, lessons that need a rewrite vs small fixes, interview gaps across the whole course, and open questions.
- End `summary.md` with `Status: DONE | DONE_WITH_CONCERNS | BLOCKED` and a one-line summary.
- When done, tell the user in your tab (Vietnamese): where the summary is and the top 5 issues.
