import index from "./lesson-index.json";

/** Per-lesson summary generated from the lesson files by scripts/gen-lesson-index.mjs (never edit the JSON by hand). */
/** `flows` are review ids `flow:<name>:<scenario>` for rebuilding the step order of each flow scenario in the lesson. */
export type LessonMeta = { title: string; crumb: string; units: string[]; cards: number; video: boolean; flows: string[] };

/** Lessons that have content, keyed by slug; a course entry without one shows as "sắp có". */
export const lessonIndex: Record<string, LessonMeta> = index;
