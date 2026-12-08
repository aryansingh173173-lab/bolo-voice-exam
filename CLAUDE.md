# CLAUDE.md: context for Claude Code

## What this is
**Mahacharya** (formerly Vani Acharya, first named Bolo) is a quiz children take by voice, for classes 2–6, in English, Hindi and Bengali. It covers Maths, Physics, Chemistry, Biology and GK. Mahacharya reads each question aloud, the child answers by speaking, and the answer is marked straight away. The landing page is a real-time 3D glass prism: a white beam (the child's voice) splits into a rainbow, and each colour is one subject.

- Owner: Aryan Singh (`aryansingh173173-lab`).
- GitHub repo: https://github.com/aryansingh173173-lab/bolo-voice-exam. It was created public and empty. The code was built in a claude.ai session that couldn't push to GitHub; pushing it there was the next step.
- Background: the voice-screening handover at https://github.com/Rambadrinathan/bharat-boarding-brief/tree/main/handover-aryan. This app follows its "deterministic exam state machine" rule.

## Commands
```bash
npm install
npm run dev           # http://localhost:5173  (use Chrome/Edge; mic works on localhost)
npm test              # 70 Vitest tests for the answer matcher; must pass
npm run build         # tsc + vite → dist/
npm run build:single  # one self-contained HTML → dist-single/index.html
npm run preview       # serve dist on :4173
python3 scripts/e2e.py http://localhost:4173/   # full quiz in EN/HI/BN with mocked mic, screenshots → screenshots/
```
The e2e script needs Python Playwright and Chrome at /usr/bin/google-chrome. Change `executable_path` if yours is elsewhere.

## Stack
Vite 8, React 19, TypeScript 7, Motion 15 (`motion/react`, from motion.dev), three.js 0.187. Plain CSS in `src/styles.css`, no Tailwind. Versions are pinned in package.json and there's no lockfile, on purpose. Voice uses the browser's Web Speech API (`en-IN`, `hi-IN`, `bn-IN`), so there are no API keys and no backend.

## Map
- `src/lib/runner.ts`: `ExamRunner`, the state machine (intro → ask → listen → mark → feedback → next → done). It handles retries: two "didn't hear you" prompts before skipping, and one "choose one of…" prompt before marking an unclear answer wrong. It also handles pause/resume, tap fallback and best scores in localStorage. `window.__boloRunner` is exposed for tests.
- `src/voice/`:
  - `speaker.ts`: TTS. Picks a voice, splits text into sentences, and has a timeout in case `onend` never fires. If there's no voice for a language, it shows the text instead.
  - `listener.ts`: STT. Continuous mode; finalises after about 1.7 s of quiet, or sooner once the answer looks complete; returns alternative transcripts; works around Android's duplicated results. `listenSupport()` detects a blocked microphone permission policy.
  - `normalize.ts`, `numbers.ts`, `match.ts`: the answer matcher. Covers spoken numbers in all three languages and mixes of them, Hindi/Bengali spelling variants, option matching ("option two" / "विकल्प दो" / "দুই নম্বর" first, then whole option, key word, word stem, position, self-correction) and the commands repeat / skip / don't know.
  - `sfx.ts` (chimes made with WebAudio) and `meter.ts` (mic level for the orb, desktop only).
- `src/content/`: question banks. `physics|chemistry|biology|gk.ts` hold 6 questions per class each, 120 in total. `maths.ts` generates fresh numbers per class. `bank.ts` defines the row format `'en|hi|bn|aliases'`, where the first option is the correct one. `session.ts` builds quizzes of 5 questions and sets the subject hues.
- `src/lib/i18n.ts`: all UI text and everything Mahacharya says (`AGENT`), in three languages. `num()` turns digits into Bengali numerals for `bn`.
- `src/screens/`:
  - `Home.tsx`: the prism hero (lazy-loads `src/prism/engine.ts`), a scrolling band of real questions, numbered sections (subjects, how it works with a self-playing demo chat, stats and perks, final call to action) and the footer. The animated pieces live in `src/components/HomeParts.tsx`.
  - `Setup.tsx`: choose class, subject and mode.
  - `Exam.tsx`: the exam room.
  - `Results.tsx`: score and review.
- `src/components/Agent.tsx`: Mahacharya's face, an SVG prism. A white beam comes in while it listens and rays go out while it speaks.
- `src/components/SubjectArt.tsx`: one animated SVG per subject (maths digit orbit, physics prism, chemistry flask, biology DNA helix, GK globe) plus small line icons. Used on the home subject cards and the setup preview.
- `src/components/LangPicker.tsx`: the "choose your language" popup. Opens on a first visit, from the nav language pill (via `LangPickerContext`), and every time "Start speaking" is pressed: in that start mode the cards only select, each warns if the device has no voice for it, and the popup's own button starts the quiz (inside the tap, so phones allow speech).
- `src/prism/`: the hero. `optics.ts` does 2D dispersion ray tracing; `light.ts` draws the beam, rainbow and bloom on a canvas; `glass.ts` renders the three.js glass with custom shaders (no GLSL3 flag, uses `gl_FragColor`); `engine.ts` handles layout, pointer and the render loop. Ported in spirit from vercel-labs/vgpu (MIT).

## State and known limits
- Tested: unit tests, plus mocked-speech end-to-end runs in all three languages, desktop and mobile, with no console errors.
- Not yet tested with a real child's voice. Accuracy on kids' accents with Chrome's speech service needs a real trial (the handover's Week-1 benchmark).
- Desktop Chrome has no Bengali TTS voice, so the question shows on screen instead. Android Chrome and Edge do have one.
- Speech recognition needs the internet and Chrome or Edge. The claude.ai artifact preview blocks the microphone, so it falls back to tapping.
- Bundle size: main chunk about 165 KB gzipped; the three.js chunk (about 138 KB gzipped) is lazy-loaded.
- Phones: the quiz room is one screen tall (controls pinned, the stage scrolls, the explanation scrolls into view), setup has a compact summary and a sticky Start button, the screen is kept awake during a quiz (Wake Lock), Android phones vibrate on right/wrong, and the app can be added to the home screen (`public/manifest.webmanifest`, icons in `public/`, drawn by `python scripts/make_icons.py public`, needs Pillow). The 3D prism renders at 1.5x on phones and the helix/globe art pauses off-screen.

## Deploy
`.github/workflows/deploy.yml` runs install, test, build and deploys to GitHub Pages on every push to `main`. The deploy job has `continue-on-error` so nothing fails before Pages is switched on. To switch Pages on:
```bash
gh api -X POST repos/aryansingh173173-lab/bolo-voice-exam/pages -f build_type=workflow
```
or use Settings → Pages → Source: GitHub Actions. The live URL is https://aryansingh173173-lab.github.io/bolo-voice-exam/

The same app is also on Vercel at https://mahacharya.vercel.app (project `mahacharya`, linked to this GitHub repo, so pushes to `main` deploy there too). Manual deploy: `npx vercel deploy --prod`.

## Next ideas
- Gemini Live voice adapter behind the same `Speaker`/`Listener` interface, with questions and marking kept in the runner.
- More questions per class (aim for 15–20).
- The handover's parental consent and data-retention steps (DPDP Act 2023) before a public launch.
