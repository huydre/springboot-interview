// Umami Cloud custom events (the script tag is in index.html). Page views are counted by the script itself;
// these add the answers, so the dashboard can show which quizzes and flows learners get wrong.
// No-op when the script is blocked or not loaded yet.
type Umami = { track: (name: string, data?: Record<string, string | number | boolean>) => void };

export function track(name: string, data?: Record<string, string | number | boolean>) {
  try { (window as unknown as { umami?: Umami }).umami?.track(name, data); } catch { /* analytics must never break the page */ }
}
