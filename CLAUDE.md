# CLAUDE.md: context for Claude Code

## What this is
**Mahacharya** (formerly Vani Acharya, first named Bolo) is a quiz children take by voice, for classes 2–6, in English, Hindi and Bengali. It covers Maths, Physics, Chemistry, Biology and GK. Mahacharya Ji reads each question aloud, the child answers by speaking, and the answer is marked straight away.

**Voice-first, for children who may not read yet** (design review with Ram, 8 Dec 2026): no text-heavy screens, no numbers or stats on the landing page, no multi-step setup. **Real people, not drawings** (Ram, 9 Dec 2026): five Acharyas as photos, two women and two men around **Mahacharya Ji** in the middle. **Five subjects, five Acharyas** (Aryan, 9 Dec 2026): Mahacharya Ji is the guide: he greets the child, asks the class and the subject, then hands over to that subject's Acharya, who asks the questions in their own Sarvam voice. He teaches General knowledge himself. Tapan Acharya teaches Maths, Dev Acharya Physics, Meera Acharya Chemistry and Ananya Acharya Biology. His photo is `assets/mahacharya-photo.jpg` (a yellow wrapped head cloth whose lowest fold runs straight across just above the eyebrows, ears uncovered, and the yellow Karmyog polo). The other four are invented characters, photos generated to match him: the same wrapped head cloth (women too) and Karmyog polo, each in their own colour, in a warm study with bookshelves. Each has a role and a short story on their card (like the Gunakul Acharya pages). Animation stays simple: cards dealt into a fan, a gentle float, a slow zoom inside each photo, a drift with the pointer, a gold sheen on his card. In the quiz there is a video-call frame that glows in the speaker's colour and turns over to the new Acharya at the handover. Keep new UI in this spirit: speak it, show a real face or an icon, keep the words short.

- Owner: Aryan Singh (`aryansingh173173-lab`).
- GitHub repo: https://github.com/aryansingh173173-lab/bolo-voice-exam.
- Background: the voice-screening handover at https://github.com/Rambadrinathan/bharat-boarding-brief/tree/main/handover-aryan. This app follows its "deterministic exam state machine" rule.

## Commands
```bash
npm install
npm run dev           # http://localhost:5173, also serves api/ (Sarvam) from .env.local; mic works on localhost
npm test              # 131 Vitest tests: answer matcher, class/subject matcher, Sarvam guards; must pass
npm run build         # tsc + vite → dist/
npm run build:single  # one self-contained HTML → dist-single/index.html
npm run preview       # serve dist on :4173
python3 scripts/e2e.py http://localhost:4173/   # spoken class + subject + quiz in EN/HI/BN with a mocked mic, screenshots → screenshots/
python scripts/acharya_photos.py               # crop the Acharya photos into public/acharyas/*.webp and make the app icons from his face (Pillow)
```
The e2e script needs Python Playwright; set `CHROME=/path/to/chrome` if Chrome isn't at /usr/bin/google-chrome. Without Playwright, paste `scripts/speech-mock.js` into the page's console after load and it works the same (the runner looks up the recogniser at listen time).

## Stack
Vite 8, React 19, TypeScript 7, Motion 15 (`motion/react`, from motion.dev). Plain CSS in `src/styles.css`, no Tailwind. Fonts: Baloo 2 (Latin + Devanagari) and Baloo Da 2 (Bengali) from Google Fonts. Versions are pinned in package.json and there's no lockfile, on purpose. Voice: Sarvam AI (Bulbul TTS, Saaras STT) through Vercel Functions in `api/` when `SARVAM_API_KEY` is set on Vercel; otherwise, and as a fallback, the browser's Web Speech API (`en-IN`, `hi-IN`, `bn-IN`).

## Map
- `src/lib/runner.ts`: `ExamRunner`, the state machine: hello → ask class → ask subject → hand over to the subject's Acharya (`state.who`; every line is spoken in `who`'s voice) → brief → ask → listen → mark → feedback → next → done. Class and subject are optional constructor options ("Play again" passes both, "Another subject" passes the class), and `build(subject, grade)` makes the questions once both are known. Choosing never gives up: three silences → "I'll wait", paused until the big button. Question retries: two "didn't hear you" prompts before skipping, one "choose one of…" before marking an unclear answer wrong. `talk()` is the big button (cut Mahacharya short / end the child's turn / mic off / mic on again). Also pause/resume, tap fallback, best scores in localStorage. `window.__boloRunner` is exposed for tests.
- `src/components/Acharya.tsx`: an Acharya's photo (`who`) framed like a teacher on a video call, with their name plate. `mood` `idle | listen | happy | kind`; `crop="face"` for round avatars. `level()` from the runner drives the "active speaker" glow in their colour, the voice bars on the plate and a tiny swell (`--lv`); listening turns the frame green and tilts it in; right answers make them bounce. The photo slowly zooms (`kb` in styles.css) so nobody looks frozen.
- `src/content/acharyas.ts`: the five Acharyas (names, roles and stories in three languages, colour, `subject`, `female`). `teacherOf(subject)` says who teaches it. `TEAM` is the left-to-right order on the home page (Meera, Tapan, Mahacharya Ji, Dev, Ananya); `MEET` puts him first for the cards. Photos are `public/acharyas/<id>.webp` and `<id>-face.webp` from `scripts/acharya_photos.py` (sources in `assets/`).
- `api/` (Vercel Functions; `npm run dev` serves them too via the `dev-api` plugin in vite.config.ts): `voice.ts` says whether Sarvam is set up; `tts.ts` GET → MP3 per sentence, CDN-cached a year, the voice tag in the URL busts the cache when the voice changes; `tts.ts` takes `who` (an Acharya id; none means Mahacharya Ji; unknown ids are refused) and speaks in that Acharya's voice (`VOICES` in `_lib.ts`: Mahacharya Ji `shubh`, Tapan `ratan`, Dev `aditya` (Sarvam's `dev` voice is high, like a woman's), Meera `roopa`, Ananya `priya`; if Sarvam refuses a voice, it falls back to Mahacharya Ji's); `stt.ts` POST recorded audio → transcript, with `hints` as Sarvam keyterms. `_lib.ts`: the key (server only), voice settings from env, `allowedCaller()` (the called site, Vercel's own `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL`/`VERCEL_BRANCH_URL`, `ALLOWED_ORIGINS`; localhost only when running locally) and `tooMany()` (per-IP limits per minute, from Vercel's `x-real-ip`: 120 TTS, 40 STT; 10× that for everyone, per instance). Requests are size-checked (text ≤ 500 chars, audio ≤ 1 MB, audio types only). `vercel.json` pins the functions to Mumbai (`bom1`), near Sarvam and the children.
- `src/voice/`:
  - `speaker.ts`: TTS. Picks a voice, splits text into sentences, and has a timeout in case `onend` never fires. If there's no voice for a language, it shows the text instead.
  - `listener.ts`: STT. Continuous mode; finalises after about 1.7 s of quiet, or sooner once the answer looks complete; returns alternative transcripts; works around Android's duplicated results. `listenSupport()` detects a blocked microphone permission policy.
  - `normalize.ts`, `numbers.ts`, `match.ts`: the answer matcher. Covers spoken numbers in all three languages and mixes of them, Hindi/Bengali spelling variants, option matching ("option two" / "विकल्प दो" / "দুই নম্বর" first, then whole option, key word, word stem, position, self-correction) and the commands repeat / skip / don't know.
  - `choose.ts`: the class matcher (numbers, ordinals like चौथी/চতুর্থ, English number words written in Hindi/Bengali script, Bengali "-e" endings like ফোরে; last mention wins; flags out-of-range classes) and the subject matcher (names and spoken forms in all three scripts).
  - `cloud.ts`: `SarvamSpeaker` (fetches every sentence at once, plays through WebAudio, reports loudness for the glow, falls back to the browser voice after failures) and `SarvamListener` (MediaRecorder + a simple voice detector: waits for speech above the room's noise, stops after 1.3 s of quiet or on "I'm done", then posts to `/api/stt`; on a server error it switches to browser recognition). `probeSarvam()` runs once on load in App.tsx.
  - `hints.ts`: words to expect now (choices on screen, class numbers, subject names). Never the answer to an open question.
  - `sfx.ts` (chimes made with WebAudio) and `meter.ts` (mic level, desktop only).
- `src/content/`: question banks. `physics|chemistry|biology|gk.ts` hold 6 questions per class each, 120 in total. `maths.ts` generates fresh numbers per class. `bank.ts` defines the row format `'en|hi|bn|aliases'`, where the first option is the correct one. `session.ts` builds quizzes of 5 questions and sets the subject colours.
- `src/lib/i18n.ts`: all on-screen words (kept short) and everything the Acharyas say (`AGENT`), in three languages. `handover` and `iAm` are the handover lines. Hindi first-person verbs change for the women Acharyas (`fem`: पूछूँगी, समझ नहीं पाई). `num()` turns digits into Bengali numerals for `bn`.
- `src/screens/`:
  - `Home.tsx`: the first screen is the five photos fanned like cards (Mahacharya Ji in front and biggest; positions `.p0`–`.p4` in styles.css, wider in the middle on phones), his greeting bubble cycling through the three languages, the three language buttons (the greeting's language lights up; touching one starts that language), the big talk button (last language used) and a "For parents" sheet. Touching him starts the quiz; touching another Acharya scrolls to their card. Below the first screen, "Meet the Acharyas": a card for each with photo, role, name, story and subject icons.
  - `Exam.tsx`: the talking room. The Acharya talking (Mahacharya Ji, then the subject's Acharya; the photo turns over at the handover), speech bubble, class balloons / subject picture tiles (each with its teacher's face on the corner) / question card, and the dock: repeat, the big talk button, skip.
  - `Results.tsx`: stars, score, the subject's Acharya bouncing, Play again (straight back to that Acharya) / Another subject (back to Mahacharya Ji), and the answers with explanations.

## State and known limits
- Tested: unit tests; the full spoken flow (class, subject, five answers) with the speech mock in English (desktop) and Bengali (phone); tapping flow in Hindi; layouts at 375×812, 672×520 and 1280×800 with no console errors.
- Sarvam: the key is set on Vercel (Production, **Secret**: unreadable after saving, never sent to the browser, not in git). Keep Sarvam credits prepaid without auto top-up: the most anyone could ever spend through the site is the balance. If the key ever leaks, revoke it at indus.sarvam.ai/key-management and add a new one in Vercel. The client path was tested with a fake server reply; real Sarvam speech and listening still need a check on the live site and a real phone. Children's voice recordings go to Sarvam for transcription: parental consent (DPDP Act) before a public launch.
- Not yet tested with a real child's voice or on a real phone. Accuracy on kids' accents with Chrome's speech service needs a real trial (the handover's Week-1 benchmark).
- Mahacharya Ji's photo is full-length, so his card is a tighter crop, enlarged about 1.45×: fine on phones, a little soft on big screens. A waist-up photo of him would be sharper. The other four Acharyas are generated characters; the parents' note says so.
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
- Sarvam Instant Voice Cloning: Mahacharya Ji's own voice from a short recording of him (with his consent).
- Live (streaming) Sarvam listening so words appear while the child speaks; needs short-lived tokens so the key stays on the server.
- More questions per class (aim for 15–20).
- The handover's parental consent and data-retention steps (DPDP Act 2023) before a public launch.
