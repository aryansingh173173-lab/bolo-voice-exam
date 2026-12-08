# CLAUDE.md: context for Claude Code

## What this is
**Mahacharya** (formerly Vani Acharya, first named Bolo) is a quiz children take by voice, for classes 2–6, in English, Hindi and Bengali. It covers Maths, Physics, Chemistry, Biology and GK. Mahacharya Ji reads each question aloud, the child answers by speaking, and the answer is marked straight away.

**Voice-first, for children who may not read yet** (design review with Ram, 8 Dec 2026): no text-heavy screens, no numbers or stats on the landing page, no multi-step setup. The landing page shows Mahacharya Ji and four acharyas (human characters of different ages and genders, looking straight at the child), one big talk button, and the three languages, each of which starts the spoken flow immediately. Mahacharya Ji then asks the class and the subject out loud; the child says them or touches a tile. The characters stay on screen through the whole quiz. Keep new UI in this spirit: speak it, show a face or an icon, keep the words short.

- Owner: Aryan Singh (`aryansingh173173-lab`).
- GitHub repo: https://github.com/aryansingh173173-lab/bolo-voice-exam.
- Background: the voice-screening handover at https://github.com/Rambadrinathan/bharat-boarding-brief/tree/main/handover-aryan. This app follows its "deterministic exam state machine" rule.

## Commands
```bash
npm install
npm run dev           # http://localhost:5173  (use Chrome/Edge; mic works on localhost)
npm test              # 122 Vitest tests: answer matcher + class/subject matcher; must pass
npm run build         # tsc + vite → dist/
npm run build:single  # one self-contained HTML → dist-single/index.html
npm run preview       # serve dist on :4173
python3 scripts/e2e.py http://localhost:4173/   # spoken class + subject + quiz in EN/HI/BN with a mocked mic, screenshots → screenshots/
node scripts/make_icons.mjs                     # redraw the app icons from public/mahacharya.svg (uses local Chrome/Edge)
```
The e2e script needs Python Playwright; set `CHROME=/path/to/chrome` if Chrome isn't at /usr/bin/google-chrome. Without Playwright, paste `scripts/speech-mock.js` into the page's console after load and it works the same (the runner looks up the recogniser at listen time).

## Stack
Vite 8, React 19, TypeScript 7, Motion 15 (`motion/react`, from motion.dev). Plain CSS in `src/styles.css`, no Tailwind. Fonts: Baloo 2 (Latin + Devanagari) and Baloo Da 2 (Bengali) from Google Fonts. Versions are pinned in package.json and there's no lockfile, on purpose. Voice uses the browser's Web Speech API (`en-IN`, `hi-IN`, `bn-IN`), so there are no API keys and no backend.

## Map
- `src/lib/runner.ts`: `ExamRunner`, the state machine: hello → ask class → ask subject → brief → ask → listen → mark → feedback → next → done. Class and subject are optional constructor options ("Play again" passes both, "Another subject" passes the class), and `build(subject, grade)` makes the questions once both are known. Choosing never gives up: three silences → "I'll wait", paused until the big button. Question retries: two "didn't hear you" prompts before skipping, one "choose one of…" before marking an unclear answer wrong. `talk()` is the big button (cut Mahacharya short / end the child's turn / mic off / mic on again). Also pause/resume, tap fallback, best scores in localStorage. `window.__boloRunner` is exposed for tests.
- `src/lib/cast.ts`: the characters. Mahacharya Ji (GK, asks everything), Meera Didi (maths), Arjun Bhaiya (physics), Rekha Ma'am (chemistry), Dadi Maa (biology). Names in all three languages; the names also count as spoken subject choices ("Meera Didi" → maths).
- `src/components/Acharya.tsx`: draws any character in SVG. Moods `idle | talk | listen | happy | kind`, poses `namaste | wave`, `crop="head"` for tiles. Eyes look straight out and glance at the child's finger for a moment; blink and head-bob are CSS (`.ac-*` in styles.css); lips follow `level()` from the runner. Pauses its animation frame when off-screen.
- `src/voice/`:
  - `speaker.ts`: TTS. Picks a voice, splits text into sentences, and has a timeout in case `onend` never fires. If there's no voice for a language, it shows the text instead.
  - `listener.ts`: STT. Continuous mode; finalises after about 1.7 s of quiet, or sooner once the answer looks complete; returns alternative transcripts; works around Android's duplicated results. `listenSupport()` detects a blocked microphone permission policy.
  - `normalize.ts`, `numbers.ts`, `match.ts`: the answer matcher. Covers spoken numbers in all three languages and mixes of them, Hindi/Bengali spelling variants, option matching ("option two" / "विकल्प दो" / "দুই নম্বর" first, then whole option, key word, word stem, position, self-correction) and the commands repeat / skip / don't know.
  - `choose.ts`: the class matcher (numbers, ordinals like चौथी/চতুর্থ, English number words written in Hindi/Bengali script, Bengali "-e" endings like ফোরে; last mention wins; flags out-of-range classes) and the subject matcher (names and spoken forms in all three scripts plus acharya names).
  - `sfx.ts` (chimes made with WebAudio) and `meter.ts` (mic level, desktop only).
- `src/content/`: question banks. `physics|chemistry|biology|gk.ts` hold 6 questions per class each, 120 in total. `maths.ts` generates fresh numbers per class. `bank.ts` defines the row format `'en|hi|bn|aliases'`, where the first option is the correct one. `session.ts` builds quizzes of 5 questions and sets the subject colours.
- `src/lib/i18n.ts`: all on-screen words (kept short) and everything Mahacharya says (`AGENT`), in three languages. Hindi lines use masculine forms for Mahacharya. `num()` turns digits into Bengali numerals for `bn`.
- `src/screens/`:
  - `Home.tsx`: one screen. Sky with sun, clouds and class-number balloons; the cast on a hill (a row on wide screens, a group photo on phones) with subject badges and a "Namaste" bubble cycling through the languages; the big talk button; three language buttons that start immediately; a "For parents" sheet.
  - `Exam.tsx`: the talking room. Mahacharya Ji (plus the subject's acharya once chosen), speech bubble, class balloons / subject tiles / question card, and the dock: repeat, the big talk button, skip.
  - `Results.tsx`: stars, score, cheering characters, Play again / Another subject, and the answers with explanations.

## State and known limits
- Tested: unit tests; the full spoken flow (class, subject, five answers) with the speech mock in English (desktop) and Bengali (phone); tapping flow in Hindi; layouts at 375×812, 672×520 and 1280×800 with no console errors.
- Not yet tested with a real child's voice or on a real phone. Accuracy on kids' accents with Chrome's speech service needs a real trial (the handover's Week-1 benchmark).
- The characters are original drawings, not likenesses of real people. If Mahacharya Ji should resemble someone, redraw `LOOKS.mahacharya` in `Acharya.tsx` and `public/mahacharya.svg` (then `node scripts/make_icons.mjs`).
- One voice reads everything (the device's TTS voice), so it may not match Mahacharya Ji's gender on some devices.
- Desktop Chrome has no Bengali TTS voice, so the words show on screen instead. Android Chrome and Edge do have one.
- Speech recognition needs the internet and Chrome or Edge. The claude.ai artifact preview and the Claude desktop browser pane block the microphone, so they fall back to tapping (once chosen, tapping sticks for the next rounds).
- The runner still supports `mode: 'test'` (no feedback until the end), but the UI always uses practice mode.
- Bundle size: about 165 KB gzipped, no lazy chunks (three.js was removed with the prism).
- Phones: one-screen home and quiz room, Wake Lock during a quiz, vibration on right/wrong (Android), installable (`public/manifest.webmanifest`, icons in `public/`).

## Deploy
`.github/workflows/deploy.yml` runs install, test, build and deploys to GitHub Pages on every push to `main`. The live URL is https://aryansingh173173-lab.github.io/bolo-voice-exam/

The same app is also on Vercel at https://mahacharya.vercel.app (project `mahacharya`, linked to this GitHub repo, so pushes to `main` deploy there too). Manual deploy: `npx vercel deploy --prod`.

## Next ideas
- Better voices (Sarvam / ElevenLabs) behind the same `Speaker`/`Listener` interface, with questions and marking kept in the runner; would also let each acharya have their own voice.
- More questions per class (aim for 15–20).
- The handover's parental consent and data-retention steps (DPDP Act 2023) before a public launch.
