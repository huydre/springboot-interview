import type { PGlite } from "@electric-sql/pglite";
import dataset from "../data/sql/t24-bank.sql?raw";

import { execResult, gradeExercise as gradeOn, type GradeOutcome, type SqlExerciseEx, type SqlResult } from "./sql-grader";

export { diffResults, formatCell, sameResult } from "./sql-grader";
export type { GradeOutcome, SqlExerciseEx, SqlField, SqlResult } from "./sql-grader";

let dbPromise: Promise<PGlite> | null = null;

/** A new in-memory PostgreSQL (PGlite, WebAssembly) loaded with the T24 bank dataset. */
async function create(): Promise<PGlite> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  await db.exec(dataset);
  return db;
}

/** The database the demo widgets share (the lab never touches it, so a widget reset cannot disturb a check). */
export function getDb(): Promise<PGlite> {
  dbPromise ??= create();
  return dbPromise;
}

/** Throws away every change and reloads the original dataset. */
export async function resetDb(): Promise<void> {
  const old = dbPromise;
  dbPromise = create();
  await dbPromise;
  if (old) void old.then((d) => d.close()).catch(() => undefined);
}

/** Runs one or more statements on the widgets' database; the result of the last statement that returns columns is returned. */
export async function runSql(sql: string): Promise<SqlResult> {
  return execResult(await getDb(), sql);
}

// The labs grade on their own database, separate from the widgets' one. Every check runs inside a rolled-back transaction on it.
let gradePromise: Promise<PGlite> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getGradeDb(): Promise<PGlite> {
  gradePromise ??= create();
  return gradePromise;
}

/** Drops the lab's database and loads the original dataset again (the next check starts from it anyway; this also clears any state a failed check left behind). */
export async function resetGradeDb(): Promise<void> {
  const old = gradePromise;
  gradePromise = null;
  if (old) await old.then((d) => d.close()).catch(() => undefined);
  await getGradeDb();
}

/** Runs the learner's statements and the model solution from identical starting data (the exercise's `setup` applied), one check at a time. */
export function gradeExercise(ex: SqlExerciseEx, sql: string): Promise<GradeOutcome> {
  const job = queue.then(async () => gradeOn(await getGradeDb(), create, ex, sql));
  queue = job.catch(() => undefined);
  return job;
}
