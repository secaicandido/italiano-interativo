# Italiano Interativo

A learning UI built on top of five downloaded Italian courses from LinkedIn
Learning (52 lessons with real videos and synchronized `.srt` transcripts).

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-1e7355)

![Library](docs/screenshots/library.png)

## Features

- **Library** (`#/`) — course index with editorial layout, search across
  courses, lessons and regions, "continue where you left off" card and a
  progress ring per course.
- **Course page** (`#/course/<id>`) — lesson list with region, duration and
  per-lesson state (completed / in progress).
- **Lesson player** (`#/lesson/<course>/<lesson>`) — real video playback next to
  the synchronized transcript: the active line is highlighted and auto-scrolled,
  clicking a line seeks the video, transcript search with match highlighting,
  keyboard shortcuts (`space`, `←`/`→`), playback speed, favorites and
  mark-as-completed.
- **Practice** (`#/practice`) — quiz (fill-in-the-blank and "which region is
  this lesson from?") plus cloze flashcards, all generated from the real
  transcripts.
- **Progress** (`#/progress`) — global ring, total study time, day streak, a
  14-day bar chart, per-course progress and favorites.

Progress is stored in `localStorage` (key `italiano-interativo-v1`).

## Tech stack

- React 18 + Vite 6
- Tailwind CSS v4 (`@theme` design tokens: warm paper palette, Fraunces display
  serif, Inter body, JetBrains Mono for timestamps)
- No backend: all data is local.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

`public/videos/` holds symlinks to the course folders on disk, so videos are
never copied or duplicated.

### Static build

```bash
npm run build
npm run serve      # http://localhost:4173
```

## Deploy

A GitHub Pages workflow ships in `.github/workflows/deploy.yml`. It builds the
app with the `/italiano-interativo/` base path and deploys the `dist` artifact.

GitHub Pages is **not available for this repository as configured**: Pages on a
private repository requires a paid plan, and publishing the site publicly would
expose the course transcripts. To enable it later:

1. Settings → Pages → Source: **GitHub Actions**
2. Push to `main` (or run the workflow manually)

Any static host (Netlify, Vercel, Cloudflare Pages, an S3 bucket) works too:
build with `BASE_PATH=<your path> npm run build` and serve `dist/`.

## Project structure

```
src/
  App.jsx                # hash routing + app shell
  data/courses.json      # generated course/lesson/transcript data
  lib/
    format.js            # duration/date/streak helpers
    quiz.js              # quiz + flashcard generation from transcripts
    store.js             # localStorage-backed progress store
  components/
    Library.jsx  CoursePage.jsx  Lesson.jsx
    Practice.jsx Progress.jsx    Ring.jsx
scripts/
  generate-data.py       # rebuilds courses.json from the course folders
docs/
  ARCHITECTURE.md        # structure, decisions, data flow
```

## Regenerating the data

`src/data/courses.json` is generated from the course folders and their `.srt`
files (lesson titles, regions, real durations via `ffprobe`, full transcripts):

```bash
python3 scripts/generate-data.py
```

## Screenshots

| Lesson player | Practice |
| --- | --- |
| ![Lesson](docs/screenshots/lesson.png) | ![Practice](docs/screenshots/practice.png) |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Questions and ideas are welcome in
[Discussions](https://github.com/secaicandido/italiano-interativo/discussions).

## License

[MIT](LICENSE) © 2026 Claudio Secai

## Note

The bundled dataset contains transcripts of LinkedIn Learning course content.
This repository is intended to stay **private**; do not publish the data file
or the videos.
