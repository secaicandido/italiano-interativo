# Architecture

```
src/
  App.jsx                  App shell + hash router (#/, #/course/:id, #/lesson/:course/:lesson,
                           #/practice, #/progress)
  data/courses.json        Generated dataset: 5 courses, 52 lessons, SRT transcripts
                           (timestamps in seconds), real durations
  lib/
    store.js               Tiny external store persisted in localStorage:
                           per-lesson progress (position, completed), favorites,
                           minutes per day (for the streak), last watched lesson
    quiz.js                Generates quiz items (fill-in-the-blank, region guessing)
                           and cloze flashcards from the transcripts
    format.js              Duration/clock formatting, date keys, streak calculation
  components/
    Library.jsx            Course index, search, continue card, progress rings
    CoursePage.jsx         Lesson list for one course
    Lesson.jsx             Video player + synchronized transcript panel
    Practice.jsx           Quiz and flashcard rounds
    Progress.jsx           Aggregate stats and per-course progress
    Ring.jsx               SVG progress ring
scripts/
  generate-data.py         Scans the course folders, parses .srt files,
                           probes durations with ffprobe, writes courses.json
```

## Key decisions

- **No backend.** Everything runs locally; progress lives in `localStorage`
  (`italiano-interativo-v1`). The dataset ships with the bundle.
- **Hash routing.** Keeps deep links working from `file://`, a static server or
  GitHub Pages without server-side rewrites.
- **Videos are symlinked, never copied.** `public/videos/` points at the course
  folders on disk; the built app never bundles media.
- **Transcripts drive everything.** The player syncs on `timeupdate` against the
  SRT timestamps (binary search for the active line); practice content is
  generated from the same lines.
- **Design tokens in CSS.** Tailwind v4 `@theme` holds the palette and
  typefaces; components use semantic classes instead of raw hex values.

## Data flow

Course folders on disk → `generate-data.py` → `courses.json` → components.
User interaction → `store.js` actions → `localStorage` → subscribed components.
