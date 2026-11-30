import { lessons } from "./data/course";
import type { Section } from "./data/types";

/** localStorage key holding which section quizzes of a lesson were answered correctly. */
export const quizKey = (slug: string) => `interviewlab.${slug}.quiz`;
/** The lesson opened most recently, so the roadmap can offer "học tiếp". */
export const LAST_KEY = "interviewlab.last";

/** Every section and every follow-up part, in page order. */
export const allUnits = (sections: Section[]) => sections.flatMap((s) => [s, ...(s.parts ?? [])]);
/** Units that count toward progress: only those with a quiz, since drills, checklists and predictions never mark a unit done. */
export const progressUnits = (sections: Section[]) => allUnits(sections).filter((u) => u.quiz);

export type LessonProgress = { slug: string; ready: boolean; solved: number; total: number; video: boolean };

/** Quiz progress of one lesson, counted the same way as the lesson page's progress card (sections answered right). */
export function lessonProgress(slug: string): LessonProgress {
  const l = lessons[slug];
  if (!l) return { slug, ready: false, solved: 0, total: 0, video: false };
  let saved: Record<string, boolean> = {};
  try { saved = JSON.parse(localStorage.getItem(quizKey(slug)) || "{}"); } catch { /* corrupt entry counts as no progress */ }
  const units = progressUnits(l.sections);
  return { slug, ready: true, solved: units.filter((s) => saved[s.id]).length, total: units.length, video: l.scenes.length > 0 };
}

/** Link to the first quiz unit of a lesson that is not solved yet (`?bai=slug#unitId`), or just the lesson when every quiz is solved or there is none. */
export function checkpointHref(slug: string): string {
  const l = lessons[slug];
  if (!l) return `?bai=${slug}`;
  let saved: Record<string, boolean> = {};
  try { saved = JSON.parse(localStorage.getItem(quizKey(slug)) || "{}"); } catch { /* corrupt entry counts as no progress */ }
  const open = progressUnits(l.sections).find((u) => !saved[u.id]);
  return open ? `?bai=${slug}#${open.id}` : `?bai=${slug}`;
}
