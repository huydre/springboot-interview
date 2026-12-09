import { lessonIndex } from "../data/lesson-index";
import { localIso } from "./streak";

// The light half of spaced review: counts read from localStorage plus the lesson index, so the sidebar and the home page
// can show "N câu đến hạn" without loading lesson content. The deck itself is built in review-deck.ts.
export const SRS_KEY = "interviewlab.srs";
export const DECK_KEY = "interviewlab.review.deck";
export const DAILY_SIZE = 10;

export type Card = { box: number; due: string; misses: number };
export type Srs = Record<string, Card>;
export type Deck = { date: string; ids: string[]; results: Record<string, boolean> };

export const readJson = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
};

export const srsState = () => readJson<Srs>(SRS_KEY, {});

let known: Set<string> | null = null;
/** Ids that can still be reviewed: every quiz unit (`slug:unitId`) and flashcard (`slug#cN`) of every lesson, same ids as reviewPool(). */
function reviewIds(): Set<string> {
  if (known) return known;
  known = new Set();
  for (const [slug, m] of Object.entries(lessonIndex)) {
    m.units.forEach((u) => known!.add(`${slug}:${u}`));
    for (let i = 0; i < m.cards; i++) known.add(`${slug}#c${i}`);
    m.flows.forEach((id) => known!.add(id));
  }
  return known;
}

/** How many review items are due today or earlier and still exist, for the badges in the sidebar and on the home page. */
export function dueCount(): number {
  const srs = srsState();
  const today = localIso(new Date());
  const ids = reviewIds();
  return Object.entries(srs).filter(([id, c]) => ids.has(id) && c.due <= today).length;
}

/** Items left in today's deck; before today's deck is built that is a full deck. */
export function todayLeft(): number {
  const d = readJson<Deck | null>(DECK_KEY, null);
  if (d?.date !== localIso(new Date())) return DAILY_SIZE;
  return d.ids.length - Object.keys(d.results).length;
}

/** A quiz answered wrong inside a lesson joins the review queue (due today) unless it is already scheduled. */
export function noteLessonMiss(id: string) {
  const srs = srsState();
  const today = localIso(new Date());
  srs[id] = { box: 0, due: today, misses: (srs[id]?.misses ?? 0) + 1 };
  localStorage.setItem(SRS_KEY, JSON.stringify(srs));
}

/** Spaced-review id of "rebuild the order of this scenario"; the lesson index lists the same ids. */
export const flowReviewId = (name: string, scenarioId: string) => `flow:${name}:${scenarioId}`;
