import { useEffect, useState } from "react";
import data from "./data/courses.json";
import Library from "./components/Library.jsx";
import CoursePage from "./components/CoursePage.jsx";
import Lesson from "./components/Lesson.jsx";
import Practice from "./components/Practice.jsx";
import Progress from "./components/Progress.jsx";
import { useStore } from "./lib/store.js";
import { streakFrom } from "./lib/format.js";

function parseHash() {
  const h = window.location.hash.replace(/^#/, "") || "/";
  const parts = h.split("/").filter(Boolean);
  if (parts[0] === "course" && parts[1]) return { name: "course", courseId: parts[1] };
  if (parts[0] === "lesson" && parts[1] && parts[2])
    return { name: "lesson", courseId: parts[1], lessonId: parts[2] };
  if (parts[0] === "practice") return { name: "practice" };
  if (parts[0] === "progress") return { name: "progress" };
  return { name: "library" };
}

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const store = useStore();
  const streak = streakFrom(store.days);
  const regionCount = new Set(
    data.courses.flatMap((c) => c.lessons.map((l) => l.region).filter(Boolean))
  ).size;

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (path) => {
    window.location.hash = "#" + path;
  };

  const course = route.courseId
    ? data.courses.find((c) => c.id === route.courseId)
    : null;
  const lesson =
    course && route.lessonId
      ? course.lessons.find((l) => l.id === route.lessonId)
      : null;

  const nav = [
    { id: "library", label: "Biblioteca", path: "/" },
    { id: "practice", label: "Praticar", path: "/practice" },
    { id: "progress", label: "Progresso", path: "/progress" },
  ];
  const activeNav =
    route.name === "practice" ? "practice" : route.name === "progress" ? "progress" : "library";

  return (
    <div className="min-h-screen">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-card"
      >
        Saltar para o conteúdo
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="tricolore h-[3px] w-full" />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <button
            onClick={() => go("/")}
            className="flex items-baseline gap-2"
            aria-label="Italiano Interativo — início"
          >
            <span className="font-display text-2xl font-medium tracking-tight">
              italiano<span className="text-verde">.</span>
            </span>
            <span className="hidden font-mono text-[9px] tracking-[0.2em] text-soft sm:inline">
              INTERATIVO
            </span>
          </button>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Principal">
            {nav.map((n) => (
              <button
                key={n.id}
                onClick={() => go(n.path)}
                aria-current={activeNav === n.id ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-[13px] ${
                  activeNav === n.id
                    ? "bg-ink text-card"
                    : "text-soft hover:text-ink"
                }`}
              >
                {n.label}
              </button>
            ))}
            {streak > 0 && (
              <span
                className="ml-1 hidden items-center gap-1 rounded-full border border-terra/30 px-2.5 py-1 font-mono text-[10px] text-terra sm:flex"
                title={`${streak} dias seguidos a estudar`}
              >
                ● {streak}
              </span>
            )}
          </nav>
        </div>
      </header>

      <main id="conteudo">
        {route.name === "library" && <Library data={data} go={go} />}
        {route.name === "course" && course && <CoursePage course={course} go={go} />}
        {route.name === "course" && !course && <NotFound go={go} />}
        {route.name === "lesson" && course && lesson && (
          <Lesson course={course} lesson={lesson} go={go} />
        )}
        {route.name === "lesson" && (!course || !lesson) && <NotFound go={go} />}
        {route.name === "practice" && <Practice data={data} />}
        {route.name === "progress" && <Progress data={data} go={go} />}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-6 font-mono text-[9px] tracking-[0.14em] text-soft sm:px-8">
          <span>ITALIANO INTERATIVO · CONTEÚDO: LINKEDIN LEARNING</span>
          <span>52 LIÇÕES · 5 CURSOS · {regionCount} REGIÕES</span>
        </div>
      </footer>
    </div>
  );
}

function NotFound({ go }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="font-display text-5xl">Ops…</p>
      <p className="mt-3 text-sm text-soft">Esta página não existe.</p>
      <button
        onClick={() => go("/")}
        className="mt-6 rounded-xl bg-verde px-5 py-2.5 text-sm font-medium text-card"
      >
        Voltar à biblioteca
      </button>
    </div>
  );
}
