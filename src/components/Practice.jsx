import { useMemo, useState } from "react";
import Ring from "./Ring.jsx";
import { buildFlashcards, buildQuiz } from "../lib/quiz.js";

const MODES = [
  { id: "quiz", label: "Quiz" },
  { id: "cards", label: "Flashcards" },
];

export default function Practice({ data }) {
  const [courseId, setCourseId] = useState(null);
  const [mode, setMode] = useState("quiz");
  const [round, setRound] = useState(0);

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 sm:px-8">
      <header className="pb-8 pt-12">
        <p className="font-mono text-[11px] tracking-[0.18em] text-soft">PRATICAR</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.2rem)] font-light leading-tight">
          Ripassa quello che hai visto.
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-soft">
          Exercícios gerados a partir das transcrições reais das lições que
          descarregaste: frases para completar, regiões para identificar e cartões
          de revisão.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2 pb-6">
        <button
          onClick={() => { setCourseId(null); setRound((r) => r + 1); }}
          className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
            !courseId ? "border-verde bg-verde text-card" : "border-line text-soft hover:border-ink"
          }`}
        >
          Todos os cursos
        </button>
        {data.courses.map((c) => (
          <button
            key={c.id}
            onClick={() => { setCourseId(c.id); setRound((r) => r + 1); }}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
              courseId === c.id ? "border-verde bg-verde text-card" : "border-line text-soft hover:border-ink"
            }`}
          >
            {c.short}
          </button>
        ))}
        <div className="ml-auto flex rounded-full border border-line p-0.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => { setMode(m.id); setRound((r) => r + 1); }}
              className={`rounded-full px-3.5 py-1 text-xs transition ${
                mode === m.id ? "bg-ink text-card" : "text-soft hover:text-ink"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "quiz" ? (
        <Quiz key={`q-${courseId}-${round}`} data={data} courseId={courseId} />
      ) : (
        <Cards key={`c-${courseId}-${round}`} data={data} courseId={courseId} />
      )}
    </div>
  );
}

function Quiz({ data, courseId }) {
  const items = useMemo(
    () => buildQuiz(data.courses, courseId, 10, 11 + Math.floor(Math.random() * 999)),
    [data, courseId]
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!items.length) {
    return <Empty message="Sem transcrições suficientes para gerar um quiz neste curso." />;
  }

  if (finished) {
    const pct = score / items.length;
    return (
      <div className="rounded-2xl border border-line bg-card p-10 text-center">
        <Ring value={pct} size={92} stroke={6} color={pct >= 0.7 ? "#1e7355" : "#be4b1f"}>
          <span className="font-mono text-sm">{score}/{items.length}</span>
        </Ring>
        <p className="mt-5 font-display text-2xl">
          {pct >= 0.7 ? "Bravissimo!" : "Continua a ripassare."}
        </p>
        <p className="mt-1 text-sm text-soft">
          Acertaste {score} de {items.length}. Repete ou muda de curso para variar.
        </p>
        <button
          onClick={() => { setI(0); setScore(0); setPicked(null); setFinished(false); }}
          className="mt-6 rounded-xl bg-verde px-5 py-2.5 text-sm font-medium text-card hover:bg-[#175c44]"
        >
          Repetir quiz
        </button>
      </div>
    );
  }

  const item = items[i];
  const isRight = picked === item.answer;

  const choose = (opt) => {
    if (picked) return;
    setPicked(opt);
    if (opt === item.answer) setScore((s) => s + 1);
  };

  const nextUp = () => {
    if (i + 1 >= items.length) setFinished(true);
    else {
      setI(i + 1);
      setPicked(null);
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-soft">
        <span>PERGUNTA {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
        <span>{score} ACERTOS</span>
      </div>
      <div className="mt-4 h-px w-full bg-line">
        <div className="h-px bg-verde transition-all" style={{ width: `${((i + (picked ? 1 : 0)) / items.length) * 100}%` }} />
      </div>

      <p className="mt-6 font-medium">{item.prompt}</p>
      <p className="mt-2 font-display text-xl font-light leading-snug sm:text-2xl">{item.sub}</p>

      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {item.options.map((opt) => {
          let style = "border-line hover:border-ink";
          if (picked) {
            if (opt === item.answer) style = "border-verde bg-verde/10 text-verde";
            else if (opt === picked) style = "border-terra bg-terra/10 text-terra";
            else style = "border-line opacity-50";
          }
          return (
            <button
              key={opt}
              onClick={() => choose(opt)}
              className={`rounded-xl border px-4 py-3 text-left text-sm transition ${style}`}
              disabled={!!picked}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className={`text-sm ${isRight ? "text-verde" : "text-terra"}`}>
            {isRight ? "✓ Correto." : `✗ A resposta certa era “${item.answer}”.`}{" "}
            <span className="text-soft">{item.explain}</span>
          </p>
          <button onClick={nextUp} className="rounded-lg bg-ink px-4 py-2 text-xs font-medium text-card hover:bg-verde">
            {i + 1 >= items.length ? "Ver resultado" : "Próxima →"}
          </button>
        </div>
      )}
    </div>
  );
}

function Cards({ data, courseId }) {
  const cards = useMemo(
    () => buildFlashcards(data.courses, courseId, 12, 23 + Math.floor(Math.random() * 999)),
    [data, courseId]
  );
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [again, setAgain] = useState(0);
  const [done, setDone] = useState(false);

  if (!cards.length) {
    return <Empty message="Sem frases em italiano suficientes para gerar cartões neste curso." />;
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-line bg-card p-10 text-center">
        <p className="font-display text-3xl">{known} / {cards.length}</p>
        <p className="mt-1 text-sm text-soft">cartões que sabias de cor · {again} para repetir</p>
        <button
          onClick={() => { setI(0); setKnown(0); setAgain(0); setFlipped(false); setDone(false); }}
          className="mt-6 rounded-xl bg-verde px-5 py-2.5 text-sm font-medium text-card hover:bg-[#175c44]"
        >
          Nova ronda
        </button>
      </div>
    );
  }

  const card = cards[i];

  const rate = (yes) => {
    if (yes) setKnown((k) => k + 1);
    else setAgain((a) => a + 1);
    if (i + 1 >= cards.length) setDone(true);
    else {
      setI(i + 1);
      setFlipped(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-soft">
        <span>CARTÃO {String(i + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}</span>
        <span>{known} SABIDOS</span>
      </div>
      <button
        onClick={() => setFlipped((f) => !f)}
        className="mt-3 flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-line bg-card p-8 text-center transition hover:border-ink"
        aria-label={flipped ? "Mostrar frente do cartão" : "Revelar resposta"}
      >
        {!flipped ? (
          <>
            <p className="font-mono text-[10px] tracking-[0.16em] text-soft">COMPLETA</p>
            <p className="mt-4 max-w-xl font-display text-2xl font-light leading-snug sm:text-3xl">
              {card.front}
            </p>
            <p className="mt-6 text-xs text-soft">toca para revelar</p>
          </>
        ) : (
          <>
            <p className="font-mono text-[10px] tracking-[0.16em] text-verde">RESPOSTA · {card.word.toUpperCase()}</p>
            <p className="mt-4 max-w-xl font-display text-2xl font-light leading-snug sm:text-3xl">
              {card.back}
            </p>
            <p className="mt-6 text-xs text-soft">
              {card.courseShort}
              {card.region ? ` · ${card.region}` : ""} · {card.lessonTitle}
            </p>
          </>
        )}
      </button>
      <div className="mt-4 flex items-center justify-center gap-3">
        <button onClick={() => rate(false)} className="rounded-full border border-terra/40 px-5 py-2 text-xs font-medium text-terra hover:bg-terra/10">
          Repetir
        </button>
        <button onClick={() => rate(true)} className="rounded-full bg-verde px-5 py-2 text-xs font-medium text-card hover:bg-[#175c44]">
          Já sabia ✓
        </button>
      </div>
    </div>
  );
}

function Empty({ message }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-10 text-center">
      <p className="font-display text-xl">Niente da praticare…</p>
      <p className="mt-2 text-sm text-soft">{message}</p>
    </div>
  );
}
