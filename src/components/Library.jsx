import { useMemo, useState } from "react";
import Ring from "./Ring.jsx";
import { fmtDuration } from "../lib/format.js";
import { useStore } from "../lib/store.js";

function lessonProgress(store, course) {
  const total = course.lessons.length;
  const done = course.lessons.filter(
    (l) => store.progress[l.id]?.completed
  ).length;
  return { done, total, pct: total ? done / total : 0 };
}

export default function Library({ data, go }) {
  const store = useStore();
  const [query, setQuery] = useState("");

  const allLessons = useMemo(
    () => data.courses.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c }))),
    [data]
  );

  const last = store.lastLesson
    ? allLessons.find((l) => l.id === store.lastLesson)
    : null;

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return data.courses.map((c) => ({ course: c, hits: null }));
    return data.courses
      .map((c) => {
        const hits = c.lessons.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            (l.regionPt || "").toLowerCase().includes(q)
        );
        const courseHit =
          c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q);
        return { course: c, hits: courseHit ? null : hits };
      })
      .filter(({ course, hits }) => hits === null ? course.title.toLowerCase().includes(q) || course.desc.toLowerCase().includes(q) : hits.length > 0);
  }, [data, q]);

  const totalLessons = allLessons.length;
  const totalRegions = new Set(
    allLessons.map((l) => l.region).filter(Boolean)
  ).size;
  const completed = allLessons.filter((l) => store.progress[l.id]?.completed).length;

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* hero */}
      <section className="grid gap-10 pb-14 pt-12 md:grid-cols-[1.4fr_1fr] md:items-end md:pt-16">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-soft">
            {totalLessons} LIÇÕES · {data.courses.length} CURSOS · {totalRegions} REGIÕES DE ITÁLIA
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.6rem,6vw,4.6rem)] font-light leading-[0.98] tracking-tight">
            Impara l'italiano,
            <br />
            <em className="text-verde">regione per regione.</em>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-soft">
            Os teus cursos de italiano, lição a lição, com transcrição sincronizada,
            prática gerada do próprio conteúdo e o teu progresso guardado neste
            dispositivo.
          </p>
        </div>

        {/* continue card */}
        <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_1px_0_#fff_inset,0_10px_30px_-24px_rgba(33,26,21,0.5)]">
          <p className="font-mono text-[10px] tracking-[0.18em] text-soft">
            {last ? "CONTINUAR" : "COMEÇAR"}
          </p>
          {last ? (
            <>
              <p className="mt-2 font-display text-xl leading-snug">{last.title}</p>
              <p className="mt-1 text-xs text-soft">
                {last.course.short}
                {last.regionPt ? ` · ${last.regionPt}` : ""} · {fmtDuration(last.durationSec)}
              </p>
              <button
                onClick={() => go(`/lesson/${last.course.id}/${last.id}`)}
                className="mt-4 inline-flex w-full items-center justify-between rounded-xl bg-verde px-4 py-2.5 text-sm font-medium text-card transition hover:bg-[#175c44]"
              >
                Retomar lição <span aria-hidden>→</span>
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-xl leading-snug">
                A tua primeira lição
              </p>
              <p className="mt-1 text-xs text-soft">
                Começa pelos fundamentos absolutos ou salta direto para a Parte 1.
              </p>
              <button
                onClick={() => go(`/lesson/${data.courses[0].id}/${data.courses[0].lessons[0].id}`)}
                className="mt-4 inline-flex w-full items-center justify-between rounded-xl bg-verde px-4 py-2.5 text-sm font-medium text-card transition hover:bg-[#175c44]"
              >
                Abrir a primeira lição <span aria-hidden>→</span>
              </button>
            </>
          )}
          <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
            <Ring value={completed / totalLessons} size={44} stroke={4}>
              <span className="font-mono text-[9px]">{Math.round((completed / totalLessons) * 100)}%</span>
            </Ring>
            <div className="text-xs text-soft">
              <p className="font-medium text-ink">{completed} de {totalLessons} lições</p>
              <p>concluídas até agora</p>
            </div>
          </div>
        </div>
      </section>

      {/* search */}
      <div className="mb-8 flex items-center gap-3 border-b border-line pb-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0 text-soft" aria-hidden>
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
          <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Procurar curso, lição ou região…"
          aria-label="Procurar"
          className="w-full bg-transparent text-sm outline-none placeholder:text-soft/70"
        />
        {query && (
          <button onClick={() => setQuery("")} className="text-xs text-soft hover:text-ink" aria-label="Limpar pesquisa">
            Limpar
          </button>
        )}
      </div>

      {/* course index */}
      <section className="pb-20" aria-label="Cursos">
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl">Nessun risultato…</p>
            <p className="mt-2 text-sm text-soft">
              Nada encontrado para “{query}”. Tenta outro termo, como uma região
              (Sicília, Toscana…) ou um tópico (verbos, pronomes…).
            </p>
          </div>
        )}
        <ol className="divide-y divide-line border-y border-line">
          {filtered.map(({ course, hits }, i) => {
            const p = lessonProgress(store, course);
            const regions = new Set(course.lessons.map((l) => l.region).filter(Boolean)).size;
            const minutes = course.lessons.reduce((s, l) => s + (l.durationSec || 0), 0);
            return (
              <li key={course.id}>
                <div className="group grid gap-4 py-7 sm:grid-cols-[56px_1fr_auto] sm:items-start">
                  <span className="font-mono text-xs text-soft pt-2">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <button
                      onClick={() => go(`/course/${course.id}`)}
                      className="text-left font-display text-2xl font-light leading-tight transition group-hover:text-verde sm:text-[28px]"
                    >
                      {course.title}
                    </button>
                    <p className="mt-1.5 max-w-xl text-sm text-soft">{course.desc}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.12em] text-soft">
                      <span className="rounded-full border border-line px-2 py-0.5">{course.level}</span>
                      <span>{course.lessons.length} LIÇÕES</span>
                      <span>{fmtDuration(minutes).toUpperCase()}</span>
                      {regions > 0 && <span>{regions} REGIÕES</span>}
                    </div>
                    {hits && hits.length > 0 && (
                      <ul className="mt-3 space-y-1 border-l-2 border-line pl-3 text-xs text-soft">
                        {hits.slice(0, 3).map((l) => (
                          <li key={l.id}>
                            <button className="hover:text-verde" onClick={() => go(`/lesson/${course.id}/${l.id}`)}>
                              {l.title}
                            </button>
                          </li>
                        ))}
                        {hits.length > 3 && <li>+ {hits.length - 3} lições</li>}
                      </ul>
                    )}
                  </div>
                  <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                    <Ring value={p.pct} size={40} stroke={3.5}>
                      <span className="font-mono text-[9px]">{Math.round(p.pct * 100)}%</span>
                    </Ring>
                    <button
                      onClick={() => go(`/course/${course.id}`)}
                      className="rounded-full border border-line px-4 py-1.5 text-xs font-medium transition hover:border-verde hover:text-verde"
                    >
                      Abrir
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
