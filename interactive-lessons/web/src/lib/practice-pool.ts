import { flowReviewId } from "../components/flow-sim";
import { courses } from "../data/course";
import { FLOWS } from "../data/flows/registry";
import { lessons } from "../data/lesson-content";
import { programById } from "../data/programs";
import type { Lesson, QuizQuestion } from "../data/types";
import { weeklyCards } from "../data/weekly-quiz-cards";
import { progressUnits } from "../progress";

/** One practice item drawn from the lessons: a section quiz (graded automatically) or a flashcard (answered in words, graded by the learner). */
export type PoolItem = {
  id: string;
  slug: string;
  courseId: string;
  /** Lesson title and, for quizzes, the section title: where to go back and re-read. */
  where: string;
  /** Heading of the group this item is listed under in the question bank (the course title, or a weekly review week). */
  group?: string;
  /** Link back to the source: the lesson, or the section anchor for quizzes. */
  href: string;
  kind: "quiz" | "card" | "flow";
  /** For "flow": the flow name (widget flow-<name>) and the scenario whose steps are rebuilt. */
  flow?: string;
  scenario?: string;
  quiz?: QuizQuestion;
  q?: string;
  a?: string;
};

/** The knowledge stages of the Java Interview program (labs, review and the SQL course are not drawn from). */
export const stageCourses = () => {
  const ids = programById("java-interview")?.roadmap?.stages.map((s) => s.id) ?? [];
  return ids.map((id) => courses.find((c) => c.id === id)!).filter(Boolean);
};

/** "Tự xếp lại" items: one per scenario of each flow simulator placed in the lesson. */
function flowItems(l: Lesson, courseId: string, title: string): PoolItem[] {
  return l.sections.flatMap((s) => [s, ...(s.parts ?? [])])
    .filter((u) => u.widget?.startsWith("flow-") && FLOWS[u.widget])
    .flatMap((u) => {
      const name = u.widget!.slice(5);
      return FLOWS[u.widget!].scenarios.map((sc) => ({
        id: flowReviewId(name, sc.id), slug: l.slug, courseId, where: `${title} · Xếp lại luồng: ${sc.name}`,
        href: `?luyen=mo-phong&luong=${name}`, kind: "flow" as const, flow: name, scenario: sc.id,
      }));
    });
}

let cache: PoolItem[] | null = null;

/** Every quiz and flashcard of the Java Interview stages, in roadmap order. Ids are stable: `slug:sectionId` and `slug#c<index>`. */
export function practicePool(): PoolItem[] {
  if (cache) return cache;
  const out: PoolItem[] = [];
  for (const c of stageCourses()) {
    for (const { slug, title } of c.lessons) {
      const l = lessons[slug];
      if (!l) continue;
      for (const u of progressUnits(l.sections)) {
        if (u.quiz) out.push({ id: `${slug}:${u.id}`, slug, courseId: c.id, where: `${title} · ${u.title}`, href: `?bai=${slug}#${u.id}`, kind: "quiz", quiz: u.quiz });
      }
      (l.cards ?? []).forEach((card, i) => out.push({ id: `${slug}#c${i}`, slug, courseId: c.id, where: title, href: `?bai=${slug}`, kind: "card", q: card.q, a: card.a }));
      out.push(...flowItems(l, c.id, title));
    }
  }
  cache = out;
  return out;
}

let reviewCache: PoolItem[] | null = null;

/**
 * Every item that can be scheduled for spaced review: quizzes and flashcards of every registered lesson of every course
 * (SQL and labs included), with the same ids as the stage pool. Wrong answers anywhere in the site land here.
 */
export function reviewPool(): PoolItem[] {
  if (reviewCache) return reviewCache;
  const stage = new Map(practicePool().map((p) => [p.id, p]));
  const out: PoolItem[] = [];
  for (const c of courses) {
    for (const { slug, title } of c.lessons) {
      const l = lessons[slug];
      if (!l) continue;
      for (const u of progressUnits(l.sections)) {
        const id = `${slug}:${u.id}`;
        out.push(stage.get(id) ?? { id, slug, courseId: c.id, where: `${title} · ${u.title}`, href: `?bai=${slug}#${u.id}`, kind: "quiz", quiz: u.quiz });
      }
      (l.cards ?? []).forEach((card, i) => {
        const id = `${slug}#c${i}`;
        out.push(stage.get(id) ?? { id, slug, courseId: c.id, where: title, href: `?bai=${slug}`, kind: "card", q: card.q, a: card.a });
      });
      for (const f of flowItems(l, c.id, title)) out.push(stage.get(f.id) ?? f);
    }
  }
  reviewCache = out;
  return out;
}

let bankCache: PoolItem[] | null = null;

/** Every flashcard of every lesson in every course (SQL and labs included), for the question bank; stage courses come first. */
export function bankPool(): PoolItem[] {
  if (bankCache) return bankCache;
  const stageIds = new Set(stageCourses().map((c) => c.id));
  const ordered = [...courses.filter((c) => stageIds.has(c.id)), ...courses.filter((c) => !stageIds.has(c.id))];
  const out: PoolItem[] = [];
  for (const c of ordered) {
    for (const { slug, title } of c.lessons) {
      (lessons[slug]?.cards ?? []).forEach((card, i) => out.push({ id: `${slug}#c${i}`, slug, courseId: c.id, group: c.title, where: title, href: `?bai=${slug}`, kind: "card", q: card.q, a: card.a }));
    }
  }
  // The weekly review cards cover lessons that have no flashcards of their own (Collections, Concurrency, JPA...).
  weeklyCards.forEach((week, w) => week.cards.forEach((card, i) => out.push({
    id: `weekly:${w}#${i}`, slug: "weekly-quiz", courseId: "review", group: `Thẻ ôn hằng tuần · ${week.title}`, where: "Bộ câu hỏi ôn tập hằng tuần", href: "?bai=weekly-quiz", kind: "card",
    q: card.code ? `${card.q} \`${card.code.replace(/\s*\n\s*/g, " ")}\`` : card.q, a: card.a,
  })));
  bankCache = out;
  return out;
}

/** Small seeded PRNG, so a day's deck or a mock set is stable across reloads. */
export function seeded(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
