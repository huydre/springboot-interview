# Lesson text style guide (rewrite brief)

The learner said the old lesson text was hard to follow. It packed 3 or 4 ideas and measured numbers into one paragraph, kept code only in videos, and had no sample answer. They found a ChatGPT-style write-up much clearer. The approved reference is `src/data/lessons/sync.ts`: the `intro` of section `race`, section `synchronized` and part `sync-target`. Read those three before writing anything.

## What you may change

- Only the `intro: [...]` arrays of sections and parts, in the ONE lesson file you were given.
- `takeaway.lines` may be shortened if it repeats the intro.
- Do NOT change any of these: `id`, `title`, `scene`, `widget`, `widgetTitle`, `board`, `quiz`, `predict`, `compare`, `cheat`, `drill`, `sql`, `trap`, `cards`, `openingQuiz`, `roadmap`, `videoDir`, `videoVersion`, imports, or any other file.
- Keep every fact the old text taught. Reorganize it; do not drop content, and do not add new topics.

## Blocks available in `intro` (one string = one block)

- Plain paragraph: `"text"`. Inline code uses backticks, bold uses `**x**`. Glossary links `{{term|label}}` must be kept as they are.
- Bullet: `"- item"`. Consecutive bullets form one list.
- Sub-heading: `"### Title"`.
- Code block: a string starting with three backticks and the language on the first line, then `\n` line breaks. Do not add a closing fence. Example: `"```java\npublic class A {\n    int x;\n}"`. Languages: `java`, `sql`, `text` (yaml/json/shell/http output use `text`).
- Table: one string whose lines start with `|`, header row first, then a `|---|---|` row, rows separated by `\n`.
- Sample interview answer: `"> ..."`. Italic `*x*` is NOT supported, so never use single asterisks.

## How to write each section

Follow this order, skipping steps that do not apply:

1. **One-sentence definition in bold** that says what it is and why it exists, in plain Vietnamese.
2. `### Ví dụ: ...` with the smallest real code that shows the problem. Then the fixed code, if there is one.
3. Why it happens: short bullets, or a step-by-step table (time, thread 1, thread 2, value).
4. Variants or ways to write it, each with its own `###` and a short code block.
5. A comparison table when two or more things are compared (A vs B, method vs block, `@Bean` vs `@Component`, etc.).
6. Guarantees, rules and drawbacks as bullets, one idea per bullet.
7. Traps (`### Bẫy hay gặp`) as bullets that start with the bold trap.
8. In the main section of each topic: `### Câu trả lời mẫu khi phỏng vấn`, one `>` answer in Vietnamese (3 to 5 sentences). Optionally add one `> In English: "..."`.

Rules:

- One idea per paragraph. Paragraphs are at most 3 short sentences. Prefer a bullet list or a table over a long paragraph.
- Define a term the first time it appears, with the Vietnamese meaning in parentheses, e.g. **visibility** (nhìn thấy thay đổi).
- Put measured numbers on their own line starting with "Đã chạy thử:", and only numbers that are already in the old text. Never invent a measurement, a benchmark or program output.
- New code you add must be correct Java 21 / Spring Boot 3 / PostgreSQL. If you show the output of a program, run it first with `java File.java` (JDK 21 is installed) and paste the real output.
- No em dash or en dash characters anywhere. Use a colon, a comma or a new sentence.
- Vietnamese, friendly and direct, as if a senior colleague is explaining. Keep English technical terms in English (thread, lock, bean, transaction).
- Cross-references like "(Phần 5)" are allowed only at the end of a sentence, never in the middle of an explanation.
- Keep the analogy from the old text when it helps (phòng thử đồ, ...), but put it after the definition and the code, not before.

## Done means

- `npx tsc --noEmit -p tsconfig.app.json` shows no error in your file. Errors in other files belong to other workers: ignore them.
- `grep -n "[–—]" <your file>` prints nothing.
- No other file changed. Do not commit.
- Print one line at the end: `DONE <slug>: <sections rewritten>` or `BLOCKED <slug>: <reason>`.
