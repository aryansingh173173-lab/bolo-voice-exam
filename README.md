# Mahacharya: a voice quiz for kids

**Mahacharya** (महाचार्य / মহাচার্য, "the great teacher") is a quiz that children take entirely by voice, as a conversation with a teacher, in **English, Hindi or Bengali**. The teacher asks a question out loud; the child answers out loud; the teacher answers back to what the child actually said. It covers **classes 2 to 6** in five subjects: **Maths, Physics, Chemistry, Biology and General Knowledge**.

It is made for children who may not read yet, so everything that matters is spoken. The home page shows real people, not drawings: five Acharyas, one for each subject, fanned out like photo cards. **Mahacharya Ji** (his own photo) is in front. He is the guide: he greets the child, asks their class and which subject they want, then hands over to that subject's Acharya, who asks the questions in their own voice. He teaches General knowledge himself. **Tapan Acharya** teaches Maths, **Dev Acharya** Physics, **Meera Acharya** Chemistry and **Ananya Acharya** Biology. All five wear the same wrapped head cloth and Karmyog polo, each in their own colour, and each stands in their own world, the place their story describes: Mahacharya Ji on an ashram verandah by the tulsi plant, Meera Acharya in her kitchen lab (brass pots, a cut lemon, soda fizzing), Tapan Acharya on a village school veranda (slate, tamarind seeds, market baskets, green monsoon fields), Dev Acharya at his workshop table (magnets, a mirror, a lamp, bicycle parts) and Ananya Acharya in the garden by the lotus pond (birds, leaves, a seed tray). The photos float gently and drift with the mouse, and Mahacharya Ji greets the child in English, Hindi and Bangla in turn. Touching him or the big button starts the quiz; each language button starts it in that language. Further down, a card for each Acharya says what they do. In the quiz the teacher stands large in their world, with the conversation beside or below them: the edge glows while they speak and turns green while they listen, and the scene turns to the subject's Acharya at the handover.

## What a child does

1. Taps the **big talk button**, or the button for their language (English, हिन्दी, বাংলা). That is the only tap needed.
2. Mahacharya Ji says hello and asks which class they are in. The child says it ("four", "चौथी", "ক্লাস ফোরে") or touches the number. He never reads the buttons out: the balloons and pictures are there to touch.
3. He asks what they would like to talk about. The child says a subject ("maths", "जीव विज्ञान", "রসায়ন") or touches its picture.
4. The subject's Acharya says hello and asks one thing about the child, from their own world ("Which animal or bird do you like the most?"), and answers what the child says.
5. They ask each question in their own words, as a person would, and never read the choices out ("Beta, you are standing at Puri beach, looking at the sea. Which ocean in the whole world is the biggest?"). After the chime, the child says the answer. The choices only appear on screen to tap (no microphone) or after a clue.
6. **Right:** the Acharya says so in the child's own words and asks one follow-up ("Why do you think so?", "Where have you seen that?"), listens, and answers that. **Wrong, "I don't know", or something else entirely:** a clue in character that narrows the question ("It lies on the far side of the world from us, past Japan") and one more try ("Hmm, you said stone. Think again: the sun, or a chair?"; for sums, "41 is a bit too big"). A second miss: the answer and why, kindly, and the same follow-up.
7. At the end there is no score. The Acharya has the last word: one thing the child got right, one thing to come back to, and "Shall we talk some more?". **Tell me more** carries the same conversation on, starting with that thing.
8. Underneath, for a parent to read that evening: what the child said, in their own words, question by question, with each follow-up and its fact. The next time the child picks the same subject and class, the Acharya starts with what they said they would come back to ("Welcome back! Last time we said we would come back to this: the biggest ocean.") and says so when the child gets it this time.

The big button is the one control a child needs. While Mahacharya Ji talks, tapping it lets the child answer straight away. While the mic is open it glows green with the child's voice, and tapping it means "I'm done". When it is paused, tapping it opens the mic again.

The child can also say these out loud:

| Intent | English | Hindi | Bengali |
| --- | --- | --- | --- |
| Repeat | "repeat", "again" | "दोबारा", "फिर से" | "আবার", "আরেকবার" |
| Skip | "skip", "next" | "अगला", "छोड़ो" | "পরের", "বাদ দাও" |
| Don't know | "I don't know" | "पता नहीं" | "জানি না" |

The quiz waits through thinking pauses: it only stops listening after about 1.7 s of quiet, and sooner once a complete answer has been heard. If nothing is heard, it asks again twice before moving on. If the answer is unclear, it asks once more with the choices. If the microphone can't be used, the child taps the answers instead; the clues still come, but not the follow-up questions. When choosing the class or subject it never gives up on its own: after three silences it says it will wait, and the big button starts again. On desktop there are also keyboard shortcuts: number keys pick, `R` repeats, `S` skips and `Space` is the big button.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # matcher tests, the conversation flow, the server checks (Vitest)
npm run build        # static site in dist/  (GitHub Pages, Firebase, Netlify…)
npm run build:single # one self-contained HTML file in dist-single/
```

Use **Chrome or Edge**, on desktop or Android. Speech recognition needs the internet, because Chrome sends the audio to its own speech service. The microphone only works on `https://` or `localhost`.

The pictures: `assets/mahacharya-photo.jpg` is Mahacharya Ji's own photo; `assets/acharyas/*.jpg` are the four other Acharyas, generated to match his look; `assets/scenes/*.jpg` are their five worlds, empty, generated to one brief (the same warm morning light, the same camera height, a table in front with their things at its ends, a soft middle distance). `python scripts/acharya_masks.py` cuts each Acharya out of their photo (`assets/masks/`), and `python scripts/acharya_photos.py` stands each one in their scene, the same size and height, and writes `public/acharyas/*.webp` (cards, wide scenes, a tiny blurred backdrop, round faces) and the app icons from his face. The other four (invented people) also have four more places each, `assets/scenes/<id>-2.jpg` to `-5.jpg`, with the Acharya already in them; the same script cuts them so the eyes and face land where the first picture has them. Mahacharya Ji is a real person and has only his real photo.

To test the whole flow without a microphone, run `python3 scripts/e2e.py http://localhost:4173/` against `npm run preview`. It uses `scripts/speech-mock.js` as a fake child and voice, and saves screenshots for all three languages.

## How it works

```
src/
  content/      question banks (trilingual) + maths generators + quiz builder + acharyas.ts (the five Acharyas and who teaches what)
  voice/        speaker (TTS), listener (STT), answer matcher, class/subject matcher, number parser, sound cues,
                talk.ts (asks the server for the Acharya's next line, gives up after 3.5 s)
  lib/          runner.ts (the conversation: class → subject → hello → ask → listen → mark → clue and second try
                → follow-up → reply → next → closing turn), record.ts (the last talk on each subject, in this browser),
                i18n.ts (every word shown and spoken)
  components/   Acharya.tsx (the Acharya standing large in their world: the talk screen's stage, and the cards), Icons.tsx
  screens/      Home, Exam (the talking room), Results
```

- **The exam is deterministic; only the wording talks back.** The state machine in `lib/runner.ts` owns the class and subject questions, the question order, the marking against the answer key, when to give a clue and when to move on. Every question carries its Acharya's own written lines (how they ask it, a reply to a right answer, a clue, one follow-up question, its topic; see *Add or edit questions*). Sarvam's chat model may reword a line so it picks up what the child actually said, from the answer key, the explanation and that written line. Every such line has a scripted one ready, said instead when there is no model, it fails, it takes more than 3.5 seconds, or its reply doesn't pass the server's checks (one or two short sentences in the right script, no links, a clue that doesn't give the answer away). This follows the "deterministic backend state machine" rule in the screening-agent handover.
- **Voice: Sarvam AI, with the browser as backup.** When the site has a Sarvam key, Mahacharya Ji speaks with Sarvam's Bulbul voice and the child's answer is recorded and turned into text by Sarvam's Saaras model (see *Sarvam AI voice* below). Without a key, or if Sarvam fails or runs out of credit, the browser's own Web Speech API speaks and listens (`en-IN`, `hi-IN`, `bn-IN`). If a device has no browser voice for a language, the words stay on screen.
- **Answer matching** (`voice/match.ts`, `voice/numbers.ts`):
  - Spoken numbers are understood in all three languages and in mixes of them. For example "अड़तालीस", "আটচল্লিশ", "forty-eight", "fifty six hobe" and "उन्नीस सौ सैंतालीस" (1947) all work.
  - Hindi and Bengali spelling variants are normalised (nukta, chandrabindu, half-nasals, native digits).
  - Options match on the whole option, on a key word that belongs to only one option ("steel" picks "Steel spoon"), on word stems ("पिघल" matches "पिघलकर"), or on the option's position ("दूसरा", "option two", "তৃতীয়টা").
  - When the child corrects themselves ("root… no, leaf"), the last answer counts.
- **Bengali counting words** stuck to a number ("২২টা", "বাইশটা", "দুজন") are heard as the number.
- **Fresh maths every time.** Maths questions are generated with new numbers each quiz, so siblings don't get identical papers. The other subjects draw 5 of 6 questions per class, topping up from the class below, and the options are shuffled.

## Add or edit questions

Each subject file (`src/content/physics.ts`, etc.) has one row per question:

```ts
['Question in English|हिन्दी में सवाल|বাংলায় প্রশ্ন',
  ['Right answer|सही जवाब|সঠিক উত্তর|alias, other spoken forms', 'Wrong|गलत|ভুল', 'Wrong|गलत|ভুল'],
  'One-line explanation|एक लाइन में समझाइए|এক লাইনে ব্যাখ্যা',
  {
    ask: 'How the Acharya asks it out loud, in their world, never listing the choices|…|…',
    right: 'What they say to a right answer (not the fact yet)|…|…',
    clue: 'After a miss: narrows it down, never says the answer|…|…',
    follow: 'One follow-up question about the child\'s own life?|…?|…?',
    topic: 'a few words naming it|…|…',
  }],
```

- The **first option is the right one**; options are shuffled when a quiz is built.
- Instead of a list of options, an answer can be a **number** (for example `206`) or a single **word** string (`'Mars|मंगल|মঙ্গল|mangal'`).
- The optional 4th part of an option, after the third `|`, lists other ways a child might say it, in any script. Because questions are asked openly, add the natural open answers here ("bird" for "Parrot").
- The last element is the Acharya's own lines for the question, each in three languages. `tests/content.test.ts` checks every question has them, that they are short, that a clue never contains the answer, that a follow-up ends with "?", and that the way it is asked doesn't read the choices out. Maths generators give the same lines with `talk(...)` in `src/content/maths.ts`, using each question's own numbers.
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
| `api/talk.ts` | The Acharya's next line in the conversation, from Sarvam's chat model (`sarvam-105b-conversations`). Takes only the question, its answer and explanation, and what the child just said; refuses anything else; checks the reply before it is spoken |

Optional settings (environment variables): `SARVAM_SPEAKER_EN` / `_HI` / `_BN` (Mahacharya Ji's voice per language, default `shubh`; `SARVAM_SPEAKER` sets all three), `SARVAM_SPEAKER_TAPAN` / `_DEV` / `_MEERA` / `_ANANYA` (the other Acharyas' voices, defaults `ratan`, `ashutosh`, `suhani`, `priya`; in Bengali Dev is `rehan` and Ananya `roopa`), `SARVAM_TTS_MODEL` (default `bulbul:v3`), `SARVAM_PACE` (one pace for those four; by default each has their own, `0.88` to `1.15`, so that all speak as unhurriedly as Mahacharya Ji), `SARVAM_CALM` (how steady every voice is, default `0.4`), `SARVAM_STT_MODEL` (default `saaras:v4`), `SARVAM_CHAT_MODEL` (default `sarvam-105b-conversations`), `ALLOWED_ORIGINS` (extra sites allowed to use the functions; the app's own site, its Vercel previews and localhost always are).

**Cost** (Sarvam's pay-as-you-go prices, December 2026, before GST): speaking ₹3 per 1,000 characters (Bulbul v3) and listening ₹0.49 per minute. A fresh quiz speaks roughly 2,000 characters and listens for well under a minute, so about ₹5–6; repeated sentences come from the cache for free. The conversation adds about a dozen worded lines a quiz: these are new each time, so they aren't cached (roughly 1,500 more characters of speech, about ₹4–5), and the chat model itself costs well under ₹1 a quiz (₹10 per million tokens in, ₹25 out, Sarvam's introductory price to the end of 2026). New accounts get ₹100 of free credit.

**Local testing:** `npm run dev` serves the same functions. Put the key in `.env.local` (`SARVAM_API_KEY=…`, never committed) to test Sarvam on localhost; a Vercel *Secret* can't be pulled down, so this means pasting a key yourself.

## Deploy

Every push to `main` runs the tests and builds the site (`.github/workflows/deploy.yml`). To publish it on **GitHub Pages**:

1. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions → Test and deploy** and click **Run workflow**, or push any commit.

The site then goes live at **https://aryansingh173173-lab.github.io/bolo-voice-exam/**. The `dist/` folder also works as-is on Firebase Hosting, Netlify or any other static host.

## Privacy

Mahacharya stores no audio. The child's spoken answers are sent to Sarvam AI (or the browser's speech service) to turn them into text, and that text goes to Sarvam's chat model so the Acharya can reply; the server keeps none of it (its error log notes only that a reply was unusable, never the words). The browser keeps the language choice and, for each subject and class, a short record of the last two talks (what the child said, what to come back to), in its own `localStorage` only, so the Acharya can pick up next time and a parent can read it. Nothing of it is sent anywhere. Parents can clear it from the "For parents" sheet. Before launching to real families, add the parental-consent and data-retention steps listed in the handover (DPDP Act 2023).
