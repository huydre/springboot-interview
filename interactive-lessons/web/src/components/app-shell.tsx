import { useEffect, useRef, useState, type ReactNode } from "react";
import { courseOf } from "../data/course";
import { lessonIndex } from "../data/lesson-index";
import { programs, programById, programCourses, programOfCourse } from "../data/programs";
import { LAST_KEY, checkpointHref, lessonProgress } from "../progress";
import { dueCount } from "../lib/srs-due";
import { useTheme } from "../use-theme";
import { SearchButton } from "./command-search";
import { ThemeToggle } from "./theme-toggle";
import { AccountButton } from "./account-button";
import { OnlineCount } from "./online-count";

/** Small original line icons for the sidebar, 20 x 20. */
const ICONS: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 4l9 6.5V20h-6v-6H9v6H3z" />,
  map: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14" />,
  play: <path d="M7 4.5v15l12-7.5z" />,
  review: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />,
  timer: <path d="M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" />,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  flow: <path d="M4 6h6v5H4zM14 13h6v5h-6zM10 8.5h4v7h0M14 15.5h0" />,
  question: <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14m0 3.5v.5M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" />,
  chart: <path d="M4 20V10m6 10V4m6 16v-7m6 7H2" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zm0 0v16" />,
};

const Icon = ({ name }: { name: string }) => (
  <svg className="side-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
);

/** Which top-level link the current URL belongs to, so it can be highlighted. */
function activeKey(): string {
  const p = new URLSearchParams(location.search);
  if (p.has("bai")) return "lesson";
  if (p.has("khoa")) return `khoa:${p.get("khoa")}`;
  if (p.has("ho-so")) return "ho-so";
  if (p.has("luyen")) return `luyen:${p.get("luyen") ?? ""}`;
  return "home";
}

/** Lessons of a course that have every quiz solved, for the "3/7" counter next to each course. */
function courseDone(lessonSlugs: string[]): number {
  return lessonSlugs.filter((s) => { const p = lessonProgress(s); return p.ready && p.total > 0 && p.solved >= p.total; }).length;
}

type SidebarProps = {
  /** Slug of the lesson being read, if any: its course opens and the lesson is highlighted. */
  currentSlug?: string;
  /** Extra block shown above the course tree (the lesson page puts its progress ring here). */
  extra?: ReactNode;
  /** Right-hand marker per lesson (done mark or count); the lesson page passes live progress. */
  mark?: (slug: string) => ReactNode;
  onNavigate?: () => void;
};

/** The one sidebar every page shares: main links, practice modes, then the program's courses as a collapsible tree. */
export function AppSidebar({ currentSlug, extra, mark, onNavigate }: SidebarProps) {
  const [theme, setTheme] = useTheme();
  const key = activeKey();
  const last = localStorage.getItem(LAST_KEY);
  const lastLesson = last && lessonIndex[last] ? { slug: last, ...lessonIndex[last] } : undefined;
  const program = currentSlug
    ? programOfCourse(courseOf(currentSlug).id)
    : programById(new URLSearchParams(location.search).get("khoa")) ?? programs.find((p) => p.status === "ready" && p.roadmap) ?? programs[0];
  const programHref = `?khoa=${program.id}`;
  const currentCourse = currentSlug ? courseOf(currentSlug).id : undefined;
  const due = dueCount();
  const others = programs.filter((p) => p.id !== program.id && p.status === "ready");

  const link = (k: string, href: string, icon: string, label: ReactNode, badge?: ReactNode) => (
    <a className={`side-link ${key === k ? "on" : ""}`} href={href} onClick={onNavigate}>
      <Icon name={icon} /><span>{label}</span>{badge}
    </a>
  );

  return (
    <div className="side">
      <div className="side-head">
        <a className="logo" href={location.pathname}>Interview<b>Lab</b></a>
        <ThemeToggle theme={theme} setTheme={setTheme} />
      </div>
      <SearchButton />

      <nav className="side-nav" aria-label="Điều hướng chính">
        {link("home", location.pathname, "home", "Trang chủ")}
        {program.roadmap && link(`khoa:${program.id}`, programHref, "map", `Lộ trình ${program.title}`)}
        {lastLesson && lastLesson.slug !== currentSlug && link("resume", checkpointHref(lastLesson.slug), "play", <>Học tiếp: <b>{lastLesson.crumb}</b></>)}

        {link("luyen:on-tap", "?luyen=on-tap", "review", "Ôn tập hôm nay", due > 0 ? <em className="side-badge">{due}</em> : undefined)}
        <details className="side-group" open={key.startsWith("luyen:") && key !== "luyen:on-tap"}>
          <summary className="side-link"><Icon name="layers" /><span>Luyện tập</span><i className="side-chev" aria-hidden="true" /></summary>
          <div className="side-sub">
            {link("luyen:mock", "?luyen=mock", "timer", "Mock interview")}
            {link("luyen:sd", "?luyen=sd", "layers", "System design")}
            {link("luyen:mo-phong", "?luyen=mo-phong", "flow", "Mô phỏng luồng")}
            {link("luyen:cau-hoi", "?luyen=cau-hoi", "question", "Câu hỏi hay gặp")}
          </div>
        </details>
        {link("ho-so", "?ho-so", "chart", "Hồ sơ học tập")}
      </nav>

      {extra}

      {program.roadmap && (
        <>
          <p className="side-label">{program.title}</p>
          <div className="side-tree">
            {programCourses(program).map((c, i) => {
              const slugs = c.lessons.map((l) => l.slug);
              const ready = slugs.filter((s) => lessonIndex[s]);
              const done = courseDone(ready);
              return (
                <details key={c.id} className="side-course" open={c.id === currentCourse}>
                  <summary>
                    <span className="side-num">{i + 1}</span>
                    <span className="side-course-title" title={c.title}>{c.title}</span>
                    <small className={done && done === ready.length ? "side-done" : ""}>{done}/{ready.length}</small>
                  </summary>
                  <div className="side-lessons">
                    {c.lessons.map((l) => lessonIndex[l.slug] ? (
                      <a key={l.slug} className={`side-lesson ${l.slug === currentSlug ? "on" : ""}`} href={`?bai=${l.slug}`} onClick={onNavigate}>
                        <span title={l.title}>{l.title}</span>{mark?.(l.slug)}
                      </a>
                    ) : (
                      <span key={l.slug} className="side-lesson locked"><span>{l.title}</span><small>sắp có</small></span>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </>
      )}

      {others.length > 0 && (
        <>
          <p className="side-label">Khoá khác</p>
          <nav className="side-nav">
            {others.map((p) => (
              <a key={p.id} className={`side-link ${key === `khoa:${p.id}` ? "on" : ""}`} href={p.href ?? `?khoa=${p.id}`} onClick={onNavigate}>
                <Icon name="book" /><span>{p.title}</span>
              </a>
            ))}
          </nav>
        </>
      )}

    </div>
  );
}

type ShellProps = SidebarProps & {
  /** Breadcrumbs or a page title for the top bar. */
  crumbs?: ReactNode;
  /** Right column (the lesson's table of contents). */
  toc?: ReactNode;
  children: ReactNode;
};

/**
 * Page frame shared by every page: the sidebar (a drawer on narrow screens), a sticky top bar with the
 * menu button, breadcrumbs and account, the page itself, and an optional right column.
 */
const SIDE_HIDDEN_KEY = "interviewlab.side.hidden";

export function AppShell({ crumbs, toc, children, ...side }: ShellProps) {
  const [open, setOpen] = useState(false);
  // Desktop only: the learner can fold the sidebar away to read wider; the choice is kept across pages.
  const [hidden, setHidden] = useState(() => localStorage.getItem(SIDE_HIDDEN_KEY) === "1");
  const toggleSide = () => {
    if (matchMedia("(max-width: 900px)").matches) return setOpen(true);
    localStorage.setItem(SIDE_HIDDEN_KEY, hidden ? "0" : "1");
    setHidden(!hidden);
  };
  const sideRef = useRef<HTMLElement>(null);
  // Bring the lesson being read into view inside the sidebar, without scrolling the page itself.
  useEffect(() => {
    const box = sideRef.current;
    const cur = box?.querySelector<HTMLElement>(".side-lesson.on");
    if (box && cur) box.scrollTop = cur.offsetTop - box.clientHeight / 2;
  }, []);
  return (
    <div className={`shell ${toc ? "with-toc" : ""} ${hidden ? "side-hidden" : ""}`}>
      <aside ref={sideRef} className={`shell-side ${open ? "open" : ""}`}>
        <AppSidebar {...side} onNavigate={() => setOpen(false)} />
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main className="shell-main">
        <header className="topbar">
          <button className="icon-btn menu" aria-label="Ẩn hoặc hiện thanh bên" title="Ẩn hoặc hiện thanh bên" onClick={toggleSide}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" />
            </svg>
          </button>
          <nav className="crumbs">{crumbs}</nav>
          <OnlineCount />
          <AccountButton />
        </header>
        {children}
      </main>
      {toc}
    </div>
  );
}
