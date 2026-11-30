import { useEffect } from "react";
import "./styles/practice.css";
import { courses, lessons, type Course } from "./data/course";
import { programById, programCourses, programs, type Paths, type Program } from "./data/programs";
import { LAST_KEY, checkpointHref, lessonProgress, type LessonProgress } from "./progress";
import { useTheme } from "./use-theme";
import { ThemeToggle } from "./components/theme-toggle";
import { SearchButton } from "./components/command-search";
import { OnlineCount } from "./components/online-count";
import { NumberTicker } from "./components/ui/number-ticker";
import { AccountButton } from "./components/account-button";

const courseById = (id: string) => courses.find((c) => c.id === id) as Course;
const sum = (ps: LessonProgress[], k: "solved" | "total") => ps.reduce((n, p) => n + p[k], 0);
const titleOf = (slug: string) => courses.flatMap((c) => c.lessons).find((l) => l.slug === slug)?.title ?? slug;

type Status = "done" | "doing" | "todo";
function statusOf(ps: LessonProgress[]): Status {
  const s = sum(ps, "solved"), t = sum(ps, "total");
  return t > 0 && s === t ? "done" : s > 0 ? "doing" : "todo";
}
const lessonStatus = (p: LessonProgress): Status => (p.total > 0 && p.solved === p.total ? "done" : p.solved > 0 ? "doing" : "todo");
/** First lesson of the list that is not finished yet, else the first one. */
const nextOf = (ps: LessonProgress[]) => (ps.find((p) => p.ready && lessonStatus(p) !== "done") ?? ps[0]).slug;

/** Reading path view: the same lessons grouped by level and week, plus branches to open only when a job description asks. */
function PathView({ paths, level }: { paths: Paths; level: string }) {
  const lv = paths.levels.find((l) => l.id === level) ?? paths.levels[0];
  const prog = (slugs: string[]) => slugs.map((slug) => lessonProgress(slug));
  return (
    <section className="rm-paths">
      <div className="rm-card">
        <p className="rm-kicker">{lv.title}</p>
        <p className="rm-blurb">{lv.blurb}</p>
      </div>
      {lv.weeks.map((w) => {
        const ps = prog(w.slugs);
        return (
          <article key={w.weeks} className="rm-card rm-path-week">
            <p className="rm-kicker">{w.weeks}</p>
            <Meter solved={sum(ps, "solved")} total={sum(ps, "total")} />
            <LessonList ps={ps} />
            <p className="rm-blurb"><b>Tự kiểm trước khi chuyển:</b> {w.check}</p>
            <a className="rm-go" href={checkpointHref(nextOf(ps))}>{sum(ps, "solved") > 0 ? "Học tiếp" : "Bắt đầu"} →</a>
          </article>
        );
      })}
      <h2>Nhánh tuỳ JD</h2>
      <div className="rm-track-grid">
        {paths.optional.map((o) => {
          const ps = prog(o.slugs);
          return (
            <article key={o.title} className="rm-card rm-track">
              <p className="rm-kicker">Tuỳ chọn</p>
              <h3>{o.title}</h3>
              <p className="rm-blurb">{o.blurb}</p>
              <LessonList ps={ps} />
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LessonList({ ps }: { ps: LessonProgress[] }) {
  return (
    <ol className="rm-lessons">
      {ps.map((p) => (
        <li key={p.slug} className={`rm-lesson ${lessonStatus(p)}`}>
          {p.ready ? <a href={`?bai=${p.slug}`}>{titleOf(p.slug)}</a> : <span>{titleOf(p.slug)}</span>}
          <span className="rm-tags">
            {p.video && <em>video</em>}
            {p.total > 0 && <small>{p.solved}/{p.total}</small>}
            {!p.ready && <small>sắp có</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Meter({ solved, total }: { solved: number; total: number }) {
  const pct = total ? Math.round((solved / total) * 100) : 0;
  return (
    <div className="rm-meter" aria-label={`Đã đúng ${solved} trên ${total} quiz`}>
      <i style={{ width: `${pct}%` }} />
      <span>{pct}%</span>
    </div>
  );
}

/** Opens a program's roadmap; an unknown or not-yet-available program goes back to the home page. */
export default function RoadmapPage() {
  const program = programById(new URLSearchParams(location.search).get("khoa"));
  if (!program?.roadmap) {
    location.replace(location.pathname);
    return null;
  }
  return <Roadmap program={program} />;
}

function Roadmap({ program }: { program: Program }) {
  const rm = program.roadmap!;
  const [theme, setTheme] = useTheme();
  const mine = programCourses(program);
  const mySlugs = new Set(mine.flatMap((c) => c.lessons.map((l) => l.slug)));
  const all = mine.flatMap((c) => c.lessons.map((l) => lessonProgress(l.slug)));
  const ready = all.filter((p) => p.ready);
  const last = localStorage.getItem(LAST_KEY);
  const hasLast = !!last && !!lessons[last] && mySlugs.has(last);
  const resume = hasLast ? (last as string) : nextOf(courseById(rm.stages[0].id).lessons.map((l) => lessonProgress(l.slug)));
  const resumeHref = hasLast ? checkpointHref(resume) : `?bai=${resume}`;
  const paths = rm.paths;
  const viewParam = new URLSearchParams(location.search).get("duong");
  const level = paths && viewParam && paths.levels.some((l) => l.id === viewParam) ? viewParam : null;
  const viewHref = (v: string | null) => `?khoa=${program.id}${v ? `&duong=${v}` : ""}`;
  useEffect(() => { document.title = `${rm.title} · InterviewLab`; }, [rm.title]);

  return (
    <div className="rm-page">
      <header className="rm-top">
        <a className="logo" href={location.pathname}>Interview<b>Lab</b></a>
        <OnlineCount />
        <SearchButton />
        <ThemeToggle theme={theme} setTheme={setTheme} />
        <AccountButton />
      </header>

      <section className="rm-hero">
        {programs.length > 1 && <a className="rm-back" href={location.pathname}><span aria-hidden="true">←</span> Tất cả khoá học</a>}
        <p className="rm-kicker">{program.title} · {rm.kicker}</p>
        <h1>{rm.title}</h1>
        <p className="lead">{rm.lead}</p>
        <div className="rm-stats">
          <div><strong><NumberTicker value={ready.length} /></strong><span>bài học</span></div>
          <div><strong><NumberTicker value={ready.filter((p) => p.video).length} /></strong><span>bài có video</span></div>
          <div><strong><NumberTicker value={sum(all, "solved")} />/{sum(all, "total")}</strong><span>quiz đã đúng</span></div>
        </div>
        <a className="rm-cta" href={resumeHref}>
          {hasLast ? "Học tiếp" : "Bắt đầu"}: {titleOf(resume)} <span aria-hidden="true">→</span>
        </a>
      </section>

      {program.id === "java-interview" && (
        <section className="rm-practice">
          <div>
            <p className="rm-kicker">Luyện tập</p>
            <h2>Học xong phải nói ra được</h2>
            <p className="rm-blurb">Ôn 10 câu mỗi ngày theo lịch giãn cách, mock interview bấm giờ theo chặng, system design từng bước có rubric, và ngân hàng câu hỏi hay gặp.</p>
          </div>
          <div className="rm-practice-links">
            <a className="rm-go" href="?luyen=on-tap">Ôn tập hôm nay →</a>
            <a className="rm-lab" href="?luyen=mock">Mock interview</a>
            <a className="rm-lab" href="?luyen=sd">System design</a>
            <a className="rm-lab" href="?luyen=cau-hoi">Câu hỏi hay gặp</a>
          </div>
        </section>
      )}

      {paths && (
        <nav className="rm-view" aria-label="Cách xem lộ trình">
          <a className={level ? "" : "on"} href={viewHref(null)} aria-current={level ? undefined : "page"}>Theo chặng</a>
          {paths.levels.map((l) => (
            <a key={l.id} className={level === l.id ? "on" : ""} href={viewHref(l.id)} aria-current={level === l.id ? "page" : undefined}>{l.title}</a>
          ))}
        </nav>
      )}

      {paths && level && <PathView paths={paths} level={level} />}

      {!level && <ol className="rm-road">
        {rm.stages.map((st, i) => {
          const c = courseById(st.id);
          const ps = c.lessons.map((l) => lessonProgress(l.slug));
          const status = statusOf(ps);
          return (
            <li key={st.id} className={`rm-stage ${status}`}>
              <div className="rm-node" aria-hidden="true">{status === "done" ? "✓" : i + 1}</div>
              <article className="rm-card">
                <p className="rm-kicker">Chặng {i + 1}{status === "doing" ? " · đang học" : status === "done" ? " · đã xong" : ""}</p>
                <h2>{c.title}</h2>
                <p className="rm-blurb">{st.blurb}</p>
                <p className="rm-meta">{ps.filter((p) => p.ready).length} bài · {ps.filter((p) => p.video).length} có video</p>
                <Meter solved={sum(ps, "solved")} total={sum(ps, "total")} />
                <div className="rm-actions">
                  <a className="rm-go" href={status === "doing" ? checkpointHref(nextOf(ps)) : `?bai=${nextOf(ps)}`}>{status === "todo" ? "Vào chặng" : status === "done" ? "Xem lại" : "Học tiếp"} →</a>
                  {st.labs.map((slug) => <a key={slug} className="rm-lab" href={`?bai=${slug}`}>{titleOf(slug).split(":")[0]}</a>)}
                </div>
                <details>
                  <summary>Danh sách {ps.length} bài</summary>
                  <LessonList ps={ps} />
                </details>
              </article>
            </li>
          );
        })}
        <li className="rm-stage rm-finish">
          <div className="rm-node" aria-hidden="true">★</div>
          <article className="rm-card">
            <p className="rm-kicker">Đích</p>
            <h2>{rm.finish.title}</h2>
            <p className="rm-blurb">{rm.finish.blurb}</p>
          </article>
        </li>
      </ol>}

      {!level && rm.tracks.length > 0 && (
        <section className="rm-tracks">
          <h2>Đi kèm mỗi tuần</h2>
          <div className="rm-track-grid">
            {rm.tracks.map((t) => {
              const c = courseById(t.id);
              const ps = c.lessons.map((l) => lessonProgress(l.slug));
              return (
                <article key={t.id} className="rm-card rm-track">
                  <p className="rm-kicker">{t.when}</p>
                  <h3>{c.title}</h3>
                  <p className="rm-blurb">{t.blurb}</p>
                  <Meter solved={sum(ps, "solved")} total={sum(ps, "total")} />
                  <LessonList ps={ps} />
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
