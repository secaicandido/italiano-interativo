import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtClock, fmtDuration } from "../lib/format.js";
import { actions, useStore } from "../lib/store.js";

export default function Lesson({ course, lesson, go }) {
  const store = useStore();
  const videoRef = useRef(null);
  const lineRefs = useRef(new Map());
  const scrollBoxRef = useRef(null);
  const savedAtRef = useRef(0);
  const watchedRef = useRef(0);

  const [t, setT] = useState(0);
  const [duration, setDuration] = useState(lesson.durationSec || 0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [follow, setFollow] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState(false);

  const progress = store.progress[lesson.id] || {};
  const fav = store.favorites.includes(lesson.id);
  const transcript = lesson.transcript || [];

  const idx = course.lessons.findIndex((l) => l.id === lesson.id);
  const prev = course.lessons[idx - 1];
  const next = course.lessons[idx + 1];

  // active transcript line
  const active = useMemo(() => {
    let lo = 0;
    let hi = transcript.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (transcript[mid].start <= t + 0.05) {
        found = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return found;
  }, [t, transcript]);

  // follow the active line
  useEffect(() => {
    if (!follow || active < 0) return;
    const el = lineRefs.current.get(active);
    const box = scrollBoxRef.current;
    if (!el || !box) return;
    const target = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    box.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }, [active, follow]);

  // restore position once
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onLoaded = () => {
      setDuration(v.duration || lesson.durationSec || 0);
      if (progress.position > 5 && progress.position < (v.duration || 1e9) - 10) {
        v.currentTime = progress.position;
      }
    };
    v.addEventListener("loadedmetadata", onLoaded);
    return () => v.removeEventListener("loadedmetadata", onLoaded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  // persist position + watched minutes
  const onTime = () => {
    const v = videoRef.current;
    if (!v) return;
    setT(v.currentTime);
    if (playing) {
      watchedRef.current += 0.25;
      if (watchedRef.current >= 60) {
        watchedRef.current -= 60;
        actions.addMinutes(1);
      }
    }
    if (v.currentTime - savedAtRef.current > 5 || !playing) {
      savedAtRef.current = v.currentTime;
      actions.savePosition(lesson.id, v.currentTime, v.duration || duration);
    }
  };

  const seek = (sec) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 1e9, sec));
  };

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seek((videoRef.current?.currentTime || 0) - 10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seek((videoRef.current?.currentTime || 0) + 10);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  // leave: save last position
  useEffect(() => {
    return () => {
      const v = videoRef.current;
      if (v && v.currentTime > 0) actions.savePosition(lesson.id, v.currentTime, v.duration || 0);
    };
  }, [lesson.id]);

  useEffect(() => {
    actions.visitLesson(lesson.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transcript.map((l, i) => ({ ...l, i }));
    return transcript
      .map((l, i) => ({ ...l, i }))
      .filter((l) => l.text.toLowerCase().includes(q));
  }, [transcript, query]);

  const highlight = (text) => {
    const q = query.trim();
    if (!q) return text;
    const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
    return parts.map((p, i) =>
      p.toLowerCase() === q.toLowerCase() ? <mark key={i}>{p}</mark> : p
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <nav className="flex flex-wrap items-center gap-2 pt-8 text-xs text-soft" aria-label="Caminho">
        <button onClick={() => go("/")} className="hover:text-ink">Biblioteca</button>
        <span>/</span>
        <button onClick={() => go(`/course/${course.id}`)} className="hover:text-ink">{course.short}</button>
        <span>/</span>
        <span className="text-ink">Lição {String(idx + 1).padStart(2, "0")}</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-4">
        <div>
          <h1 className="max-w-2xl font-display text-2xl font-light leading-tight sm:text-3xl">
            {lesson.title}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[0.14em] text-soft">
            <span>{String(idx + 1).padStart(2, "0")} / {String(course.lessons.length).padStart(2, "0")}</span>
            {lesson.regionPt && <span>{lesson.regionPt.toUpperCase()}</span>}
            <span>{fmtDuration(duration)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => actions.toggleFavorite(lesson.id)}
            aria-pressed={fav}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
              fav ? "border-terra text-terra" : "border-line text-soft hover:border-ink hover:text-ink"
            }`}
          >
            {fav ? "★ Favorita" : "☆ Favoritar"}
          </button>
          <button
            onClick={() => actions.complete(lesson.id, !progress.completed)}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
              progress.completed
                ? "border-verde bg-verde text-card"
                : "border-line text-soft hover:border-verde hover:text-verde"
            }`}
          >
            {progress.completed ? "✓ Concluída" : "Marcar concluída"}
          </button>
        </div>
      </header>

      <div className="grid gap-6 pb-16 lg:grid-cols-[1.5fr_1fr]">
        {/* left: video + controls */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-line bg-ink shadow-[0_20px_50px_-30px_rgba(33,26,21,0.6)]">
            {error ? (
              <div className="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center text-card/80">
                <p className="font-display text-xl text-card">Vídeo indisponível</p>
                <p className="max-w-sm text-xs">
                  O ficheiro não pôde ser carregado. Confirma que a pasta do curso existe ao lado da app.
                </p>
              </div>
            ) : (
              <video
                ref={videoRef}
                src={import.meta.env.BASE_URL + lesson.video.replace(/^\//, "")}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full bg-black"
                onTimeUpdate={onTime}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => {
                  setPlaying(false);
                  actions.complete(lesson.id, true);
                }}
                onError={() => setError(true)}
              />
            )}
          </div>

          {/* control bar */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <button onClick={toggle} className="rounded-lg border border-line px-3 py-1.5 font-medium hover:border-ink" aria-label={playing ? "Pausar" : "Reproduzir"}>
              {playing ? "❚❚ Pausar" : "▶ Reproduzir"}
            </button>
            <button onClick={() => seek(t - 10)} className="rounded-lg border border-line px-2.5 py-1.5 hover:border-ink" aria-label="Retroceder 10 segundos">−10s</button>
            <button onClick={() => seek(t + 10)} className="rounded-lg border border-line px-2.5 py-1.5 hover:border-ink" aria-label="Avançar 10 segundos">+10s</button>
            <span className="font-mono text-[10px] text-soft">{fmtClock(t)} / {fmtClock(duration)}</span>
            <div className="ml-auto flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-soft">
                Velocidade
                <select
                  value={rate}
                  onChange={(e) => {
                    const r = Number(e.target.value);
                    setRate(r);
                    if (videoRef.current) videoRef.current.playbackRate = r;
                  }}
                  className="rounded-lg border border-line bg-card px-1.5 py-1 text-xs text-ink"
                >
                  {[0.75, 1, 1.25, 1.5].map((r) => (
                    <option key={r} value={r}>{r}×</option>
                  ))}
                </select>
              </label>
            </div>
            <span className="hidden w-full font-mono text-[10px] text-soft/70 sm:block">
              atalhos: espaço = play/pausa · ← → = ±10s
            </span>
          </div>

          {/* prev / next */}
          <div className="mt-6 flex items-center justify-between border-y border-line py-3">
            {prev ? (
              <button onClick={() => go(`/lesson/${course.id}/${prev.id}`)} className="group text-left text-xs">
                <span className="font-mono text-[9px] tracking-[0.14em] text-soft">← ANTERIOR</span>
                <span className="mt-0.5 block max-w-[220px] truncate font-medium group-hover:text-verde">{prev.title}</span>
              </button>
            ) : <span />}
            {next ? (
              <button onClick={() => go(`/lesson/${course.id}/${next.id}`)} className="group text-right text-xs">
                <span className="font-mono text-[9px] tracking-[0.14em] text-soft">SEGUINTE →</span>
                <span className="mt-0.5 block max-w-[220px] truncate font-medium group-hover:text-verde">{next.title}</span>
              </button>
            ) : (
              <button onClick={() => go(`/course/${course.id}`)} className="text-xs text-soft hover:text-verde">
                Fim do curso · voltar →
              </button>
            )}
          </div>
        </div>

        {/* right: synced transcript */}
        <aside className="flex min-h-0 flex-col rounded-2xl border border-line bg-card lg:max-h-[calc(100vh-12rem)] lg:sticky lg:top-20">
          <div className="border-b border-line p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg">Transcrizione</h2>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-soft">
                <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} className="accent-verde" />
                seguir
              </label>
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-soft" aria-hidden>
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar na transcrição…"
                aria-label="Pesquisar na transcrição"
                className="w-full bg-transparent text-xs outline-none placeholder:text-soft/60"
              />
              {query && (
                <button onClick={() => setQuery("")} className="text-[10px] text-soft" aria-label="Limpar">
                  ✕
                </button>
              )}
            </div>
          </div>

          {transcript.length === 0 ? (
            <div className="p-6 text-sm text-soft">
              <p className="font-display text-lg text-ink">Sem transcrição</p>
              <p className="mt-1 text-xs">
                O LinkedIn não disponibilizou a transcrição desta lição.
              </p>
            </div>
          ) : (
            <div ref={scrollBoxRef} className="transcript-scroll relative flex-1 overflow-y-auto p-2" aria-live="polite">
              {filtered.length === 0 && (
                <p className="p-4 text-xs text-soft">Nenhuma linha contém “{query}”.</p>
              )}
              {filtered.map((line) => {
                const isActive = line.i === active;
                return (
                  <button
                    key={line.i}
                    ref={(el) => {
                      if (el) lineRefs.current.set(line.i, el);
                      else lineRefs.current.delete(line.i);
                    }}
                    onClick={() => {
                      seek(line.start);
                      videoRef.current?.play().catch(() => {});
                    }}
                    className={`group flex w-full gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                      isActive ? "bg-verde/8" : "hover:bg-wash/60"
                    }`}
                  >
                    <span className={`mt-0.5 shrink-0 font-mono text-[9px] ${isActive ? "text-verde" : "text-soft/60"}`}>
                      {fmtClock(line.start)}
                    </span>
                    <span className={`text-[13px] leading-relaxed ${isActive ? "font-medium text-ink" : "text-soft group-hover:text-ink"}`}>
                      {highlight(line.text)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t border-line p-3 font-mono text-[9px] tracking-[0.12em] text-soft">
            CLICA NUMA LINHA PARA SALTA NO VÍDEO
          </div>
        </aside>
      </div>
    </div>
  );
}
