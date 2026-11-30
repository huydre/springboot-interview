// Pure grading logic for the SQL labs (no Vite imports, so scripts/verify-sql-exercises.mjs can run the same code on PGlite in Node).
import type { PGlite } from "@electric-sql/pglite";
import type { SqlExercise } from "../data/types";

/** Column name plus its PostgreSQL type OID (1082 date, 1114 timestamp, 1700 numeric...), used to format and compare cells. */
export type SqlField = { name: string; type: number };
export type SqlSet = { fields: SqlField[]; rows: unknown[][] };
/** `fields`/`rows` are the last result set; `sets` has every result set the script returned, in order. */
export type SqlResult = { fields: SqlField[]; rows: unknown[][]; ms: number; command: string; affected: number; sets: SqlSet[] };

/** An exercise whose starting data is made deliberately wrong: `setup` runs on the fresh dataset before the learner's statements and before the model solution. */
export type SqlExerciseEx = SqlExercise & {
  setup?: string;
  /** The column names asked for in the prompt (aliases) must match too. */
  checkNames?: boolean;
  /** Every result set of the script is compared in order, not only the last (a script that shows state before and after). */
  compareAll?: boolean;
};

/** What one run produced: the last result set (a SELECT or a RETURNING) and, when the exercise has `verify`, the data state afterwards. */
export type RunOutcome = { out: SqlResult; state: SqlResult | null };

export type GradeOutcome = { mine: RunOutcome; ok: boolean; why: string };

type Exec = { exec: PGlite["exec"] };

/** Runs one or more statements; the result of the last statement that returns columns is kept, else the last statement's row count. */
export async function execResult(db: Exec, sql: string): Promise<SqlResult> {
  const t0 = performance.now();
  const results = await db.exec(sql, { rowMode: "array" });
  const ms = performance.now() - t0;
  const withCols = [...results].reverse().find((r) => r.fields.length > 0);
  const last = results[results.length - 1];
  const r = withCols ?? last;
  return {
    fields: r ? r.fields.map((f) => ({ name: f.name, type: f.dataTypeID })) : [],
    rows: (r?.rows as unknown[][]) ?? [],
    ms,
    command: "",
    affected: last?.affectedRows ?? 0,
    sets: results.filter((x) => x.fields.length > 0).map((x) => ({ fields: x.fields.map((f) => ({ name: f.name, type: f.dataTypeID })), rows: x.rows as unknown[][] })),
  };
}

/** One cell as text: NULL, dates without the time part, everything else as PostgreSQL would print it. */
export function formatCell(v: unknown, type: number): string {
  if (v === null || v === undefined) return "NULL";
  if (v instanceof Date) {
    const iso = v.toISOString();
    return type === 1082 ? iso.slice(0, 10) : iso.slice(0, 19).replace("T", " ");
  }
  if (Array.isArray(v)) return `{${v.join(",")}}`;
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

const INT_TYPES = new Set([20, 21, 23, 26, 1700]);
const FLOAT_TYPES = new Set([700, 701]);
const DECIMAL = /^[+-]?\d+(\.\d+)?$/;

/** "5000000.00", 5000000 and 5e6 all become the same text, so numbers compare as numbers whatever their scale. */
function canonDecimal(raw: string): string {
  if (!DECIMAL.test(raw)) return raw;
  let neg = raw.startsWith("-");
  const [intPart, frac = ""] = raw.replace(/^[+-]/, "").split(".");
  const i = intPart.replace(/^0+(?=\d)/, "");
  const f = frac.replace(/0+$/, "");
  if (i === "0" && f === "") neg = false;
  return `${neg ? "-" : ""}${i}${f ? `.${f}` : ""}`;
}

/** A comparable key for one cell. NULL, text, numbers, booleans and dates never collide with each other (NULL is not the text 'NULL', 5 is not '5'). */
export function canonCell(v: unknown, type: number): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "bigint") return `n:${canonDecimal(v.toString())}`;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return `n:${v}`;
    const n = FLOAT_TYPES.has(type) ? Number(v.toPrecision(12)) : v;
    return `n:${canonDecimal(n.toString().includes("e") ? n.toFixed(20).replace(/\.?0+$/, "") : n.toString())}`;
  }
  if (typeof v === "string") {
    if (INT_TYPES.has(type) || FLOAT_TYPES.has(type)) return `n:${canonDecimal(v.trim())}`;
    return `s:${v}`;
  }
  if (typeof v === "boolean") return `b:${v}`;
  if (v instanceof Date) return `d:${formatCell(v, type)}`;
  if (v instanceof Uint8Array) return `x:${Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("")}`;
  if (Array.isArray(v)) return `a:[${v.map((x) => canonCell(x, -1)).join(",")}]`;
  return `j:${JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x))}`;
}

function rowKeys(res: SqlSet): string[] {
  return res.rows.map((r) => JSON.stringify(r.map((c, i) => canonCell(c, res.fields[i]?.type ?? -1))));
}

/** Compares two result sets by value. Row order only counts when `ordered`; column names are not compared. Returns "" when equal, else a Vietnamese reason. */
export function diffResults(mine: SqlSet, expected: SqlSet, ordered: boolean, label = "Kết quả"): string {
  if (mine.fields.length !== expected.fields.length) return `${label} của bạn có ${mine.fields.length} cột, đáp án có ${expected.fields.length} cột.`;
  if (mine.rows.length !== expected.rows.length) return `${label} của bạn có ${mine.rows.length} dòng, đáp án có ${expected.rows.length} dòng.`;
  const ka = rowKeys(mine);
  const kb = rowKeys(expected);
  if (ka.every((k, i) => k === kb[i])) return "";
  const sa = [...ka].sort();
  const sb = [...kb].sort();
  const sameSet = sa.every((k, i) => k === sb[i]);
  if (sameSet && !ordered) return "";
  if (sameSet) return `${label} có đủ các dòng nhưng sai thứ tự so với đề.`;
  return `${label}: số dòng và số cột đúng, nhưng giá trị chưa khớp đáp án.`;
}

/** Backwards-compatible boolean form. */
export function sameResult(a: SqlResult, b: SqlResult, ordered: boolean): boolean {
  return diffResults(a, b, ordered) === "";
}

// Statements that end or nest transactions cannot run inside the grader's own rolled-back transaction.
const TXN_CONTROL = /\b(begin|commit|rollback|savepoint|abort|start\s+transaction|end\s+transaction|prepare\s+transaction)\b/i;
// Cannot run inside any transaction block.
const NO_TXN = /\b(vacuum|create\s+database|drop\s+database|concurrently)\b/i;

type SeqState = { name: string; last: string | null; start: string };

async function snapshotSequences(db: PGlite): Promise<SeqState[]> {
  const res = await db.query<{ name: string; last: string | null; start: string }>(
    `SELECT quote_ident(schemaname) || '.' || quote_ident(sequencename) AS name, last_value::text AS last, start_value::text AS start FROM pg_sequences`,
  );
  return res.rows;
}

/** Rolling back does not rewind sequences or identity columns, so put them back by hand: learner and solution must see the same next id. */
async function restoreSequences(db: PGlite, seqs: SeqState[]): Promise<void> {
  for (const s of seqs) {
    if (s.last === null) await db.query(`SELECT setval($1, ${s.start}, false)`, [s.name]);
    else await db.query(`SELECT setval($1, ${s.last}, true)`, [s.name]);
  }
}

/**
 * Runs `sql` (after the exercise's `setup`) and, when the exercise has `verify`, the verify query. Nothing leaks out:
 * normally everything runs in a transaction on `shared` that is rolled back; scripts with their own BEGIN/COMMIT get a throw-away database from `fresh`.
 */
export async function runOutcome(shared: PGlite, fresh: () => Promise<PGlite>, ex: SqlExerciseEx, sql: string): Promise<RunOutcome> {
  const own = TXN_CONTROL.test(sql) || NO_TXN.test(sql) || TXN_CONTROL.test(ex.setup ?? "");
  const db = own ? await fresh() : shared;
  const seqs = own ? [] : await snapshotSequences(db);
  try {
    if (!own) await db.exec("BEGIN");
    if (ex.setup) await db.exec(ex.setup);
    const out = await execResult(db, sql);
    const state = ex.verify ? await execResult(db, ex.verify) : null;
    return { out, state };
  } finally {
    if (own) await db.close().catch(() => undefined);
    else {
      await db.exec("ROLLBACK").catch(() => undefined);
      await restoreSequences(db, seqs).catch(() => undefined);
    }
  }
}

/** Runs the learner's statements and the model solution, each from the same starting data and never seeing the other, then compares them. */
export async function gradeExercise(shared: PGlite, fresh: () => Promise<PGlite>, ex: SqlExerciseEx, sql: string): Promise<GradeOutcome> {
  const mine = await runOutcome(shared, fresh, ex, sql);
  const expected = await runOutcome(shared, fresh, ex, ex.solution);
  return { mine, ...compareOutcomes(mine, expected, ex) };
}

export function compareOutcomes(mine: RunOutcome, expected: RunOutcome, ex: SqlExerciseEx): { ok: boolean; why: string } {
  if (mine.state && expected.state) {
    const state = diffResults(mine.state, expected.state, false, "Dữ liệu sau khi chạy");
    if (state) return { ok: false, why: state };
    // A statement with RETURNING (or a SELECT) in the model solution is part of the task: its rows must match too.
    if (expected.out.fields.length > 0) {
      const returned = compareSets(mine.out, expected.out, ex, "Các dòng trả về (RETURNING hoặc SELECT cuối)");
      if (!returned.ok) return returned;
    }
    return { ok: true, why: "" };
  }
  return { ...compareSets(mine.out, expected.out, ex) };
}

function compareSets(mine: SqlResult, expected: SqlResult, ex: SqlExerciseEx, label = "Kết quả"): { ok: boolean; why: string } {
  const pairs: [SqlSet, SqlSet, string][] = [];
  if (ex.compareAll) {
    if (mine.sets.length !== expected.sets.length) return { ok: false, why: `Script của bạn trả về ${mine.sets.length} bảng kết quả, đề cần ${expected.sets.length} bảng (mỗi lệnh SELECT một bảng).` };
    mine.sets.forEach((m, i) => pairs.push([m, expected.sets[i], `Bảng kết quả thứ ${i + 1}`]));
  } else pairs.push([mine, expected, label]);
  for (const [m, e, name] of pairs) {
    if (ex.checkNames) {
      const a = m.fields.map((f) => f.name).join(", ");
      const b = e.fields.map((f) => f.name).join(", ");
      if (m.fields.length === e.fields.length && a !== b) return { ok: false, why: `${name}: tên cột của bạn là ${a}, đề yêu cầu ${b}.` };
    }
    const why = diffResults(m, e, !!ex.ordered, name);
    if (why) return { ok: false, why };
  }
  return { ok: true, why: "" };
}
