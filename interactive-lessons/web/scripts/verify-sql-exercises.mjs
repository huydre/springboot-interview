// Grades every SQL exercise of src/data/lessons/sql-*.ts with the real grader (src/lib/sql-grader.ts) on PGlite:
//   the model solution must pass, the starter must fail, and (for exercises that change data) doing nothing must fail.
// Extra negative cases for hand-picked exercises live in EXTRA_WRONG below.
// Usage: node scripts/verify-sql-exercises.mjs [slug ...]      exits 1 on any unexpected result.
import { PGlite } from "@electric-sql/pglite";
import { stripTypeScriptTypes } from "node:module";
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;
const dataset = readFileSync(join(root, "src/data/sql/t24-bank.sql"), "utf8");
const want = process.argv.slice(2);
const files = readdirSync(join(root, "src/data/lessons")).filter((f) => /^sql(-.*)?\.ts$/.test(f)).filter((f) => !want.length || want.includes(f.replace(/\.ts$/, "")));
const tmp = mkdtempSync(join(tmpdir(), "sqlg-"));

const strip = (src) => stripTypeScriptTypes(src.replace(/^import .*\.json";?\s*$/gm, "const timeline = [];").replace(/^import type .*$/gm, ""));
const compile = (file, src) => { const out = join(tmp, file); writeFileSync(out, strip(src)); return pathToFileURL(out).href; };
const grader = await import(compile("sql-grader.mjs", readFileSync(join(root, "src/lib/sql-grader.ts"), "utf8")));
const loadLesson = async (f) => Object.values(await import(compile(f.replace(/\.ts$/, ".mjs"), readFileSync(join(root, "src/data/lessons", f), "utf8"))))[0];

const create = async () => { const db = new PGlite(); await db.exec(dataset); return db; };
const shared = await create();
const grade = async (ex, sql) => {
  try { return (await grader.gradeExercise(shared, create, ex, sql)).ok ? "pass" : "fail"; } catch (e) { return `error: ${e.message.split("\n")[0]}`; }
};

// Wrong answers that must NOT pass. key = "<section id> #<n>"
const EXTRA_WRONG = {
  "reconcile-fix #2": {
    "nothing (only the prepared data)": "SELECT 1",
    "fixes every account": "UPDATE account a SET working_balance = (SELECT sum(s.amount) FROM stmt_entry s WHERE s.account_id = a.account_id) RETURNING account_id, working_balance",
    "fixes another account": "UPDATE account a SET working_balance = (SELECT sum(s.amount) FROM stmt_entry s WHERE s.account_id = a.account_id) WHERE a.account_id = '1000000045' RETURNING account_id, working_balance",
    "right fix, no RETURNING": "UPDATE account a SET working_balance = (SELECT sum(s.amount) FROM stmt_entry s WHERE s.account_id = a.account_id) WHERE a.account_id = '1000000044'",
    "hard-coded wrong balance": "UPDATE account SET working_balance = 0 WHERE account_id = '1000000044' RETURNING account_id, working_balance",
  },
};

let problems = 0;
const bad = (m) => { problems++; console.log("  PROBLEM:", m); };
const slugs = [];
for (const f of files) {
  const lesson = await loadLesson(f);
  slugs.push(lesson.slug);
  console.log(`\n${lesson.slug}`);
  for (const s of lesson.sections.flatMap((x) => [x, ...(x.parts ?? [])])) {
    for (const [i, ex] of (s.sql ?? []).entries()) {
      const tag = `${s.id} #${i + 1}`;
      const sol = await grade(ex, ex.solution);
      const starter = await grade(ex, ex.starter);
      const nothing = ex.verify || ex.setup || /\b(insert|update|delete|create|drop|alter|truncate)\b/i.test(ex.solution) ? await grade(ex, "SELECT 1") : "skipped";
      const notes = [];
      if (sol !== "pass") bad(`${tag}: solution ${sol}`);
      // A starter without a "____" blank is a worked example to run as given, so passing is expected for it.
      if (starter === "pass" && ex.starter.includes("____")) bad(`${tag}: starter already passes`);
      if (nothing === "pass") bad(`${tag}: doing nothing passes`);
      for (const [label, sql] of Object.entries(EXTRA_WRONG[tag] ?? {})) {
        const r = await grade(ex, sql);
        notes.push(`${label}: ${r.startsWith("error") ? "error" : r}`);
        if (r === "pass") bad(`${tag}: wrong answer "${label}" passes`);
      }
      console.log(`  ${tag}: solution ${sol}, starter ${starter.split(":")[0]}, nothing ${nothing}${notes.length ? ` | ${notes.join("; ")}` : ""}`);
    }
  }
}
await shared.close();
console.log(problems ? `\n${problems} problem(s) in ${slugs.length} lessons` : `\nall good (${slugs.length} lessons)`);
process.exit(problems ? 1 : 0);
