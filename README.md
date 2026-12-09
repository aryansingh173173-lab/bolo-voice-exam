# Mahacharya: a voice quiz for kids

**Mahacharya** (महाचार्य / মহাচার্য, "the great teacher") is a quiz that children take entirely by voice. A spoken examiner reads each question aloud in **English, Hindi or Bengali**. The child answers out loud and gets marked straight away. It covers **classes 2 to 6** in five subjects: **Maths, Physics, Chemistry, Biology and General Knowledge**.

It is made for children who may not read yet, so everything that matters is spoken. The home page shows real people, not drawings: five Acharyas, one for each subject, fanned out like photo cards. **Mahacharya Ji** (his own photo) is in front. He is the guide: he greets the child, asks their class and which subject they want, then hands over to that subject's Acharya, who asks the questions in their own voice. He teaches General knowledge himself. **Tapan Acharya** teaches Maths, **Dev Acharya** Physics, **Meera Acharya** Chemistry and **Ananya Acharya** Biology. All five wear the same wrapped head cloth and Karmyog polo, each in their own colour. The photos float gently and drift with the mouse, and Mahacharya Ji greets the child in English, Hindi and Bangla in turn. Touching him or the big button starts the quiz; each language button starts it in that language. Further down, a card for each Acharya says what they do. In the quiz the teacher's photo is framed like a video call: it glows while they speak, turns green while they listen, and turns over to the subject's Acharya at the handover.

## What a child does

1. Taps the **big talk button**, or the button for their language (English, हिन्दी, বাংলা). That is the only tap needed.
2. Mahacharya Ji says hello and asks which class they are in. The child says it ("four", "चौथी", "ক্লাস ফোরে") or touches the number.
3. He asks which subject. The child says it ("maths", "जीव विज्ञान", "রসায়ন") or touches its picture.
4. He reads each question and its choices aloud. After the chime, the child says the answer, or just its number ("option two").
5. After every answer he says whether it was right and explains why. At the end there is a star for every right answer.

The big button is the one control a child needs. While Mahacharya Ji talks, tapping it lets the child answer straight away. While the mic is open it glows green with the child's voice, and tapping it means "I'm done". When it is paused, tapping it opens the mic again.

The child can also say these out loud:

| Intent | English | Hindi | Bengali |
| --- | --- | --- | --- |
| Repeat | "repeat", "again" | "दोबारा", "फिर से" | "আবার", "আরেকবার" |
| Skip | "skip", "next" | "अगला", "छोड़ो" | "পরের", "বাদ দাও" |
| Don't know | "I don't know" | "पता नहीं" | "জানি না" |

The quiz waits through thinking pauses: it only stops listening after about 1.7 s of quiet, and sooner once a complete answer has been heard. If nothing is heard, it asks again twice before moving on. If the answer is unclear, it reads the choices again. When choosing the class or subject it never gives up on its own: after three silences it says it will wait, and the big button starts again. On desktop there are also keyboard shortcuts: number keys pick, `R` repeats, `S` skips and `Space` is the big button.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # answer, class and subject matcher tests (Vitest)
npm run build        # static site in dist/  (GitHub Pages, Firebase, Netlify…)
npm run build:single # one self-contained HTML file in dist-single/
```

Use **Chrome or Edge**, on desktop or Android. Speech recognition needs the internet, because Chrome sends the audio to its own speech service. The microphone only works on `https://` or `localhost`.

The photos: `assets/mahacharya-photo.jpg` is Mahacharya Ji's own photo; `assets/acharyas/*.jpg` are the four other Acharyas, generated to match his look. `python scripts/acharya_photos.py` crops them all alike into `public/acharyas/*.webp` and makes the app icons from his face.

To test the whole flow without a microphone, run `python3 scripts/e2e.py http://localhost:4173/` against `npm run preview`. It uses `scripts/speech-mock.js` as a fake child and voice, and saves screenshots for all three languages.

## How it works

```
src/
  content/      question banks (trilingual) + maths generators + quiz builder + acharyas.ts (the five Acharyas and who teaches what)
  voice/        speaker (TTS), listener (STT), answer matcher, class/subject matcher, number parser, sound cues
  lib/          runner.ts (exam state machine: class → subject → ask → listen → mark → feedback → next),
                i18n.ts (every word shown and spoken)
  components/   Acharya.tsx (the teacher's photo, framed like a video call), Icons.tsx
  screens/      Home, Exam (the talking room), Results
```

- **The exam is deterministic.** The state machine in `lib/runner.ts` owns the class and subject questions, the question order, the retries and the marking. The voice layer never improvises questions or grades. This follows the "deterministic backend state machine" rule in the screening-agent handover.
- **Voice: Sarvam AI, with the browser as backup.** When the site has a Sarvam key, Mahacharya Ji speaks with Sarvam's Bulbul voice and the child's answer is recorded and turned into text by Sarvam's Saaras model (see *Sarvam AI voice* below). Without a key, or if Sarvam fails or runs out of credit, the browser's own Web Speech API speaks and listens (`en-IN`, `hi-IN`, `bn-IN`). If a device has no browser voice for a language, the words stay on screen.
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

## Sarvam AI voice

Mahacharya Ji's voice and listening can run on [Sarvam AI](https://www.sarvam.ai), an Indian speech service. The key stays on the server:

1. Create a key at [indus.sarvam.ai/key-management](https://indus.sarvam.ai/key-management).
2. In Vercel, open the project's **Settings → Environment Variables**, add `SARVAM_API_KEY` as a **Secret**, and redeploy.

That's all. The app asks `/api/voice` when it opens; if Sarvam is set up it uses it, otherwise it keeps the browser's voice.

**Keeping the key safe.** The key is only on Vercel's server, saved as a Secret (no one can read it back, not even in the dashboard). It is never sent to the browser, it is not in the code or on GitHub, and the server files themselves can't be downloaded. The functions only answer the site's own pages, check the size of every request, and limit how many paid calls one visitor can make per minute. Sarvam credit is prepaid, so with auto top-up off, the most anyone could ever spend is what's left in the account. If the key ever leaks, revoke it at [indus.sarvam.ai/key-management](https://indus.sarvam.ai/key-management) and add a new one in Vercel.

| Server function | What it does |
| --- | --- |
| `api/voice.ts` | Tells the app whether Sarvam is set up |
| `api/tts.ts` | Mahacharya Ji's voice: one sentence → MP3 from Sarvam Bulbul. Vercel's CDN keeps every sentence, so a question or explanation is paid for once |
| `api/stt.ts` | The child's answer: recorded audio → text from Sarvam Saaras, told which words to expect (the choices on screen, the subject names, the class numbers) |

Optional settings (environment variables): `SARVAM_SPEAKER_EN` / `_HI` / `_BN` (Mahacharya Ji's voice per language, default `shubh`; `SARVAM_SPEAKER` sets all three), `SARVAM_SPEAKER_TAPAN` / `_DEV` / `_MEERA` / `_ANANYA` (the other Acharyas' voices, defaults `ratan`, `aditya`, `roopa`, `priya`), `SARVAM_TTS_MODEL` (default `bulbul:v3`), `SARVAM_PACE` (default `0.92`), `SARVAM_STT_MODEL` (default `saaras:v4`), `ALLOWED_ORIGINS` (extra sites allowed to use the functions; the app's own site, its Vercel previews and localhost always are).

**Cost** (Sarvam's pay-as-you-go prices, December 2026, before GST): speaking ₹3 per 1,000 characters (Bulbul v3) and listening ₹0.49 per minute. A fresh quiz speaks roughly 2,000 characters and listens for well under a minute, so about ₹5–6; repeated sentences come from the cache for free. New accounts get ₹100 of free credit.

**Local testing:** `npm run dev` serves the same functions. Put the key in `.env.local` (`SARVAM_API_KEY=…`, never committed) to test Sarvam on localhost; a Vercel *Secret* can't be pulled down, so this means pasting a key yourself.

## Deploy

Every push to `main` runs the tests and builds the site (`.github/workflows/deploy.yml`). To publish it on **GitHub Pages**:

1. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions → Test and deploy** and click **Run workflow**, or push any commit.

The site then goes live at **https://aryansingh173173-lab.github.io/bolo-voice-exam/**. The `dist/` folder also works as-is on Firebase Hosting, Netlify or any other static host.

## Privacy

Mahacharya stores no audio. The child's spoken answers are sent to Sarvam AI (or the browser's speech service) only to turn them into text. Only the language choice and best scores are kept, and only in that browser's `localStorage`. Before launching to real families, add the parental-consent and data-retention steps listed in the handover (DPDP Act 2023).
