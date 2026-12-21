# Contributing

Thanks for taking a look! This is a personal learning project, but issues and
pull requests are welcome.

## Development setup

```bash
npm install
npm run dev
```

The app reads `src/data/courses.json`. To regenerate it from the course folders
on disk (videos + `.srt` transcripts), run:

```bash
python3 scripts/generate-data.py
```

`ffprobe` (from ffmpeg) is required for real video durations.

## Pull requests

1. Open an issue describing the problem or idea (or pick an existing one).
2. Fork/branch from `main` and keep the change focused.
3. Make sure `npm run build` passes.
4. Fill in the PR template and link the issue.

## Style

- Keep components small and in `src/components/`.
- Prefer the existing design tokens (`src/index.css`, `@theme`) over ad-hoc colors.
- UI copy is in Portuguese; code, comments and documentation are in English.
