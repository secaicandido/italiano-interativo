import Ring from "./Ring.jsx";
import { fmtDuration } from "../lib/format.js";
import { useStore } from "../lib/store.js";

export default function CoursePage({ course, go }) {
  const store = useStore();
  const done = course.lessons.filter((l) => store.progress[l.id]?.completed).length;
  const pct = course.lessons.length ? done / course.lessons.length : 0;
  const next =
    course.lessons.find((l) => !store.progress[l.id]?.completed) || course.lessons[0];
  const regions = [...new Set(course.lessons.map((l) => l.regionPt).filter(Boolean))];
  const minutes = course.lessons.reduce((s, l) => s + (l.durationSec || 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <nav className="pt-8 text-xs text-soft" aria-label="Caminho">
        <button onClick={() => go("/")} className="hover:text-ink">
          Biblioteca
        </button>
        <span className="mx-2">/</span>
        <span className="text-ink">{course.short}</span>
      </nav>

      <header className="grid gap-8 pb-12 pt-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-soft">
            {course.level} · {course.lessons.length} LIÇÕES · {fmtDuration(minutes).toUpperCase()}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-[clamp(2rem,4.5vw,3.4rem)] font-light leading-[1.02] tracking-tight">
            {course.title}
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-soft">{course.desc}</p>
          {regions.length > 0 && (
            <p className="mt-4 text-xs text-soft">
              Regiões neste curso:{" "}
              <span className="text-ink">{regions.join(" · ")}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          <Ring value={pct} size={64} stroke={5}>
            <span className="font-mono text-[11px]">{Math.round(pct * 100)}%</span>
          </Ring>
          <button
            onClick={() => go(`/lesson/${course.id}/${next.id}`)}
            className="rounded-xl bg-verde px-5 py-3 text-sm font-medium text-card transition hover:bg-[#175c44]"
          >
            {done ? "Continuar" : "Começar curso"} →
          </button>
        </div>
      </header>

      <section className="pb-20" aria-label="Lições">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-display text-xl">Lições</h2>
          <span className="font-mono text-[10px] tracking-[0.14em] text-soft">
            {done}/{course.lessons.length} CONCLUÍDAS
          </span>
        </div>
        <ol className="divide-y divide-line border-y border-line">
          {course.lessons.map((l, i) => {
            const p = store.progress[l.id] || {};
            const fav = store.favorites.includes(l.id);
            return (
              <li key={l.id}>
                <button
                  onClick={() => go(`/lesson/${course.id}/${l.id}`)}
                  className="group grid w-full grid-cols-[44px_1fr_auto] items-center gap-3 py-4 text-left"
                >
                  <span className="font-mono text-xs text-soft">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium leading-snug transition group-hover:text-verde">
                        {l.title}
                      </span>
                      {fav && <span className="text-terra" aria-label="Favorita">★</span>}
                      {p.completed && (
                        <span className="rounded-full bg-verde/10 px-2 py-0.5 font-mono text-[9px] tracking-wide text-verde">
                          VISTA
                        </span>
                      )}
                      {!p.completed && p.position > 5 && (
                        <span className="rounded-full bg-terra/10 px-2 py-0.5 font-mono text-[9px] tracking-wide text-terra">
                          A MEIO
                        </span>
                      )}
                    </span>
                    <span className="mt-1 flex items-center gap-3 text-xs text-soft">
                      {l.regionPt && <span>{l.regionPt}</span>}
                      <span>{fmtDuration(l.durationSec)}</span>
                      {l.hasTranscript && (
                        <span className="inline-flex items-center gap-1">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                            <path d="M4 6h16M4 12h10M4 18h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                          transcrição
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="text-soft transition group-hover:translate-x-0.5 group-hover:text-verde" aria-hidden>
                    →
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
