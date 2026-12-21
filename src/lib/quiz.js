// Generate study material (quiz + flashcards) from the real transcripts.

const STOP = new Set(
  `a ad al alla alle allo agli ai an and are as at che chi ci con da dal dalla dalle degli dei del della delle dello di do does dont e è ed era essa esse esso for from gli ha hai hanno has have he her his how i il in io is it its la le lei li lo loro ma me mi mia mio molto ne nel nella nelle nello no non noi o of on or os ou para per più pode por qual quando que quem qui sa se sem ser she si sia são seu sua tal te tem the they this to tu tua tudo um uma un una uno vai você was we what when where which who why will with você you your`.split(
    /\s+/
  )
);

const EN_HINT = new Set(
  "the is are you your this that with have will what when where which who how and for not but can just like about from they them there here their our out all some more most very also into over than then".split(
    " "
  )
);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rnd) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function wordsOf(text) {
  return text.match(/[A-Za-zÀ-ÿ']+/g) || [];
}

function isItalianish(line) {
  const ws = wordsOf(line).map((w) => w.toLowerCase());
  if (!ws.length) return false;
  const enHits = ws.filter((w) => EN_HINT.has(w)).length;
  const itEnds = ws.filter((w) =>
    /(are|ere|ire|zione|mente|issimo|aggio|etto|ello|[àèéìòù])$/.test(w)
  ).length;
  return itEnds >= 1 && enHits / ws.length < 0.35;
}

function lessonPool(courses, courseId) {
  const list = courseId ? courses.filter((c) => c.id === courseId) : courses;
  const out = [];
  for (const c of list) {
    for (const l of c.lessons) {
      if (l.transcript && l.transcript.length) out.push({ course: c, lesson: l });
    }
  }
  return out;
}

function allSignificantWords(pool, rnd, limit = 400) {
  const set = new Set();
  for (const { lesson } of pool) {
    for (const line of lesson.transcript) {
      for (const w of wordsOf(line.text)) {
        const lw = w.toLowerCase();
        if (lw.length >= 4 && !STOP.has(lw)) set.add(w.replace(/^["']|["']$/g, ""));
        if (set.size >= limit) break;
      }
    }
  }
  return [...set];
}

export function buildQuiz(courses, courseId = null, count = 10, seed = 1) {
  const rnd = mulberry32(seed);
  const pool = lessonPool(courses, courseId);
  if (!pool.length) return [];
  const wordBank = allSignificantWords(pool, rnd);

  const blankItems = [];
  const regionItems = [];

  for (const { course, lesson } of shuffle(pool, rnd)) {
    const lines = shuffle(
      lesson.transcript.filter((l) => wordsOf(l.text).length >= 6),
      rnd
    );
    if (lines.length) {
      const line = lines[0];
      const ws = wordsOf(line.text).filter(
        (w) => w.length >= 4 && !STOP.has(w.toLowerCase())
      );
      if (ws.length) {
        const target = ws[Math.floor(rnd() * ws.length)];
        const clean = target.replace(/^["']|["']$/g, "");
        const distractors = shuffle(
          wordBank.filter((w) => w.toLowerCase() !== clean.toLowerCase()),
          rnd
        ).slice(0, 3);
        if (distractors.length === 3) {
          blankItems.push({
            id: `b-${lesson.id}`,
            type: "blank",
            prompt: "Completa a frase",
            sub: `“${line.text.replace(target, "____").replace(/["“”]/g, "").trim()}”`,
            options: shuffle([clean, ...distractors], rnd),
            answer: clean,
            explain: `${lesson.title}${lesson.regionPt ? ` · ${lesson.regionPt}` : ""}`,
            lessonId: lesson.id,
            courseId: course.id,
          });
        }
      }
    }
    if (lesson.regionPt) {
      const regionPool = [
        ...new Set(pool.map((p) => p.lesson.regionPt).filter(Boolean)),
      ];
      if (regionPool.length >= 3) {
        const distract = shuffle(
          regionPool.filter((r) => r !== lesson.regionPt),
          rnd
        ).slice(0, 3);
        const line = lesson.transcript[Math.floor(rnd() * lesson.transcript.length)];
        regionItems.push({
          id: `r-${lesson.id}`,
          type: "region",
          prompt: "Em que região decorre esta lição?",
          sub: `“${line.text.replace(/["“”]/g, "").trim().slice(0, 120)}${line.text.length > 120 ? "…" : ""}”`,
          options: shuffle([lesson.regionPt, ...distract], rnd),
          answer: lesson.regionPt,
          explain: `${lesson.title} · ${course.short}`,
          lessonId: lesson.id,
          courseId: course.id,
        });
      }
    }
  }

  const mixed = [];
  const half = Math.ceil(count / 2);
  mixed.push(...blankItems.slice(0, half));
  mixed.push(...regionItems.slice(0, count - mixed.length));
  while (mixed.length < count && blankItems.length > half) {
    mixed.push(blankItems[half + (mixed.length - count)]);
  }
  // fill up if short
  for (const item of [...blankItems, ...regionItems]) {
    if (mixed.length >= count) break;
    if (!mixed.includes(item)) mixed.push(item);
  }
  return shuffle(mixed, rnd).slice(0, count);
}

export function buildFlashcards(courses, courseId = null, count = 12, seed = 7) {
  const rnd = mulberry32(seed);
  const pool = lessonPool(courses, courseId);
  const cards = [];
  for (const { course, lesson } of shuffle(pool, rnd)) {
    for (const line of lesson.transcript) {
      if (!isItalianish(line.text)) continue;
      const ws = wordsOf(line.text).filter(
        (w) => w.length >= 4 && !STOP.has(w.toLowerCase())
      );
      if (!ws.length) continue;
      const target = ws[Math.floor(rnd() * ws.length)];
      cards.push({
        id: `f-${lesson.id}-${cards.length}`,
        front: line.text.replace(target, "____"),
        back: line.text,
        word: target,
        lessonTitle: lesson.title,
        region: lesson.regionPt,
        courseShort: course.short,
      });
      break; // one card per lesson keeps the deck varied
    }
    if (cards.length >= count) break;
  }
  return cards;
}
