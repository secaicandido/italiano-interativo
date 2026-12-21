import Ring from "./Ring.jsx";
import { fmtMinutes, lastNDays, streakFrom } from "../lib/format.js";
import { useStore } from "../lib/store.js";

export default function Progress({ data, go }) {
  const store = useStore();
  const all = data.courses.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c })));
  const completed = all.filter((l) => store.progress[l.id]?.completed);
  const pct = all.length ? completed.length / all.length : 0;
  const minutes = Object.values(store.days).reduce((s, m) => s + m, 0);
  const streak = streakFrom(store.days);
  const days = lastNDays(14);
  const maxDay = Math.max(1, ...days.map((d) => store.days[d] || 0));

  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
      <header className="pb-10 pt-12">
        <p className="font-mono text-[11px] tracking-[0.18em] text-soft">PROGRESSO</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.2rem)] font-light leading-tight">
          Il tuo percorso.
        </h1>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-card p-5">
          <Ring value={pct} size={64} stroke={5}>
            <span className="font-mono text-[11px]">{Math.round(pct * 100)}%</span>
          </Ring>
          <div>
            <p className="font-display text-2xl leading-none">{completed.length}<span className="text-base text-soft">/{all.length}</span></p>
            <p className="mt-1 text-xs text-soft">lições concluídas</p>
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="font-mono text-[10px] tracking-[0.16em] text-soft">TEMPO ESTUDADO</p>
          <p className="mt-2 font-display text-2xl leading-none">{fmtMinutes(minutes)}</p>
          <p className="mt-1 text-xs text-soft">em lições assistidas</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="font-mono text-[10px] tracking-[0.16em] text-soft">SEQUÊNCIA</p>
          <p className="mt-2 font-display text-2xl leading-none">{streak} {streak === 1 ? "dia" : "dias"}</p>
          <p className="mt-1 text-xs text-soft">seguidos a estudar</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="font-mono text-[10px] tracking-[0.16em] text-soft">FAVORITAS</p>
          <p className="mt-2 font-display text-2xl leading-none">{store.favorites.length}</p>
          <p className="mt-1 text-xs text-soft">lições guardadas</p>
        </div>
      </div>

      {/* 14 days */}
      <section className="mt-6 rounded-2xl border border-line bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg">Últimos 14 dias</h2>
          <span className="font-mono text-[10px] tracking-[0.14em] text-soft">MINUTOS POR DIA</span>
        </div>
        <div className="mt-4 flex items-end gap-1.5" style={{ height: 72 }}>
          {days.map((d) => {
            const m = store.days[d] || 0;
            const h = Math.max(3, (m / maxDay) * 64);
            return (
              <div key={d} className="group relative flex flex-1 flex-col items-center justify-end" style={{ height: 72 }} title={`${d}: ${m} min`}>
                <div
                  className={`w-full rounded-t ${m ? "bg-verde" : "bg-line"}`}
                  style={{ height: m ? h : 3 }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[9px] text-soft">
          <span>{days[0].slice(5)}</span>
          <span>hoje</span>
        </div>
      </section>

      {/* per course */}
      <section className="mt-6">
        <h2 className="mb-3 font-display text-lg">Por curso</h2>
        <ul className="divide-y divide-line border-y border-line">
          {data.courses.map((c) => {
            const done = c.lessons.filter((l) => store.progress[l.id]?.completed).length;
            const p = c.lessons.length ? done / c.lessons.length : 0;
            return (
              <li key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-4 py-4">
                <div>
                  <button onClick={() => go(`/course/${c.id}`)} className="text-left text-sm font-medium hover:text-verde">
                    {c.title}
                  </button>
                  <div className="mt-2 h-1.5 max-w-md overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-verde transition-all" style={{ width: `${p * 100}%` }} />
                  </div>
                </div>
                <span className="font-mono text-[10px] text-soft">{done}/{c.lessons.length}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {store.favorites.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg">Favoritas</h2>
          <ul className="flex flex-wrap gap-2">
            {store.favorites.map((id) => {
              const l = all.find((x) => x.id === id);
              if (!l) return null;
              return (
                <li key={id}>
                  <button
                    onClick={() => go(`/lesson/${l.course.id}/${l.id}`)}
                    className="rounded-full border border-line px-3 py-1.5 text-xs text-soft transition hover:border-terra hover:text-terra"
                  >
                    ★ {l.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {completed.length === 0 && (
        <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-soft">
          Ainda não concluíste nenhuma lição. Abre um curso na biblioteca e começa —
          il progresso appara qui.
        </p>
      )}
    </div>
  );
}
