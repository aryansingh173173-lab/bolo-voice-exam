# Vani Acharya: a voice quiz for kids

**Vani Acharya** (वाणी आचार्य / বাণী আচার্য, "the teacher of speech") is a quiz that children take entirely by voice. A spoken examiner reads each question aloud in **English, Hindi or Bengali**. The child answers out loud and gets marked straight away. It covers **classes 2 to 6** in five subjects: **Maths, Physics, Chemistry, Biology and General Knowledge**.

The landing page is a real-time glass prism. A white beam, standing for the child's voice, goes into the glass and comes out as a rainbow. Each colour of that rainbow is one subject.

## What a child does

1. Picks a class (2–6), a subject, and **Practice** or **Test** mode.
2. Taps **Start speaking**. This is the only tap needed; the quiz is hands-free after it.
3. Vani Acharya reads each question and its choices aloud. After the chime, the child says the answer.
4. In Practice mode, Vani Acharya says whether the answer was right and explains it. In Test mode it stays neutral, as in a real oral exam, and the score comes at the end.

The child can also say these out loud:

| Intent | English | Hindi | Bengali |
| --- | --- | --- | --- |
| Repeat | "repeat", "again" | "दोबारा", "फिर से" | "আবার", "আরেকবার" |
| Skip | "skip", "next" | "अगला", "छोड़ो" | "পরের", "বাদ দাও" |
| Don't know | "I don't know" | "पता नहीं" | "জানি না" |

The quiz waits through thinking pauses: it only stops listening after about 1.7 s of quiet, and sooner once a complete answer has been heard. If nothing is heard, it asks again twice before moving on. If the answer is unclear, it reads the choices again. On desktop there are also keyboard shortcuts: `1`–`4` pick an option, `R` repeats, `S` skips and `Space` pauses.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # answer-matcher unit tests (Vitest)
npm run build        # static site in dist/  (GitHub Pages, Firebase, Netlify…)
npm run build:single # one self-contained HTML file in dist-single/
```

Use **Chrome or Edge**, on desktop or Android. Speech recognition needs the internet, because Chrome sends the audio to its own speech service. The microphone only works on `https://` or `localhost`.

To test the whole flow without a microphone, run `python3 scripts/e2e.py http://localhost:4173/` against `npm run preview`. It uses `scripts/speech-mock.js` as a fake child and voice, and saves screenshots for all three languages.

## How it works

```
src/
  content/      question banks (trilingual) + maths generators + quiz builder
  voice/        speaker (TTS), listener (STT), answer matcher, number parser, sound cues
  lib/runner.ts exam state machine: ask → listen → mark → feedback → next
  screens/      Home (prism hero), Setup, Exam room, Results
  prism/        hero light show: 2D optics + three.js glass
```

- **The exam is deterministic.** The state machine in `lib/runner.ts` owns the question order, the retries and the marking. The voice layer never improvises questions or grades. This follows the "deterministic backend state machine" rule in the screening-agent handover.
- **Voice runs in the browser.** The Web Speech API does both speaking and listening (`en-IN`, `hi-IN`, `bn-IN`), so there are no API keys or servers. If a device has no voice for a language (Bengali on desktop Chrome, for example), the question text stays on screen while the app still listens.
- **Answer matching** (`voice/match.ts`, `voice/numbers.ts`):
  - Spoken numbers are understood in all three languages and in mixes of them. For example "अड़तालीस", "আটচল্লিশ", "forty-eight", "fifty six hobe" and "उन्नीस सौ सैंतालीस" (1947) all work.
  - Hindi and Bengali spelling variants are normalised (nukta, chandrabindu, half-nasals, native digits).
  - Options match on the whole option, on a key word that belongs to only one option ("steel" picks "Steel spoon"), on word stems ("पिघल" matches "पिघलकर"), or on the option's position ("दूसरा", "option two", "তৃতীয়টা").
  - When the child corrects themselves ("root… no, leaf"), the last answer counts.
- **Fresh maths every time.** Maths questions are generated with new numbers each quiz, so siblings don't get identical papers. The other subjects draw 5 of 6 questions per class, topping up from the class below, and the options are shuffled.

## Add or edit questions

Each subject file (`src/content/physics.ts`, etc.) has one row per question:

```ts
['Question in English|हिन्दी में सवाल|বাংলায় প্রশ্ন',
  ['Right answer|सही जवाब|সঠিক উত্তর|alias, other spoken forms', 'Wrong|गलत|ভুল', 'Wrong|गलत|ভুল'],
  'One-line explanation|एक लाइन में समझाइए|এক লাইনে ব্যাখ্যা'],
```

- The **first option is the right one**; options are shuffled when a quiz is built.
- Instead of a list of options, an answer can be a **number** (for example `206`) or a single **word** string (`'Mars|मंगल|মঙ্গল|mangal'`).
- The optional 4th part of an option, after the third `|`, lists other ways a child might say it, in any script.
- After editing, run `npm test`.

## Upgrade path: Gemini Live

`ExamRunner` talks to two small interfaces: `Speaker.speak()` and `Listener.listen()`. To move to the Gemini Live examiner described in the handover, write a voice adapter with the same two methods. That adapter would stream audio to the model with ephemeral tokens and use its input transcription as the "heard" text. Questions and marking stay in the runner, so scores don't depend on the model.

## Deploy

Every push to `main` runs the tests and builds the site (`.github/workflows/deploy.yml`). To publish it on **GitHub Pages**:

1. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions → Test and deploy** and click **Run workflow**, or push any commit.

The site then goes live at **https://aryansingh173173-lab.github.io/bolo-voice-exam/**. The `dist/` folder also works as-is on Firebase Hosting, Netlify or any other static host.

## Privacy

Vani Acharya stores no audio. The browser's speech service turns speech into text. Only the language choice, the last quiz settings and best scores are kept, and only in that browser's `localStorage`. Before launching to real families, add the parental-consent and data-retention steps listed in the handover (DPDP Act 2023).

---

The glass look of the prism is adapted from [vercel-labs/vgpu](https://github.com/vercel-labs/vgpu) (MIT License, Copyright (c) Vercel, Inc.).
