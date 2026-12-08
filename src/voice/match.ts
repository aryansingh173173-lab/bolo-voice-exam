import type { Lang, Question, Choice } from '../content/types'
import { LANGS } from '../content/types'
import { normalize, similarity } from './normalize'
import { finalNumber } from './numbers'

export type Command = 'repeat' | 'skip' | 'dontknow'

export type Evaluation =
  | { type: 'answer'; correct: boolean; picked: number | null; said: string }
  | { type: 'command'; command: Command; said: string }
  | { type: 'unclear'; said: string }

const COMMANDS: Record<Command, string[]> = {
  repeat: [
    'repeat', 'again', 'say again', 'one more time', 'pardon', 'repeat the question', 'what was the question',
    'दोबारा', 'दुबारा', 'फिर से', 'फिर बोलो', 'फिर से बोलो', 'रिपीट', 'एक बार और', 'सवाल दोबारा',
    'আবার', 'আবার বলো', 'আরেকবার', 'রিপিট', 'আর একবার', 'প্রশ্নটা আবার',
  ],
  skip: [
    'skip', 'next', 'pass', 'next question', 'skip it', 'skip this',
    'अगला', 'अगला सवाल', 'छोड़ो', 'छोड़ दो', 'स्किप', 'पास', 'नेक्स्ट', 'आगे',
    'পরের', 'পরেরটা', 'পরের প্রশ্ন', 'বাদ দাও', 'স্কিপ', 'পাস', 'নেক্সট',
  ],
  dontknow: [
    'i dont know', 'dont know', 'i do not know', 'no idea', 'not sure', 'i dont know the answer',
    'पता नहीं', 'नहीं पता', 'मालूम नहीं', 'नहीं मालूम', 'नहीं आता', 'मुझे नहीं पता', 'मुझे नहीं आता',
    'জানি না', 'জানিনা', 'জানি নে', 'জানা নেই', 'আমি জানি না', 'পারি না', 'বলতে পারব না',
  ],
}

// Ways to say an option's position: "two", "दूसरा", "দ্বিতীয়", "option 2"...
const POSITIONS: string[][] = [
  ['1', 'one', 'first', 'एक', 'पहला', 'पहली', 'पहले', 'প্রথম', 'এক', 'প্রথমটা', 'a'],
  ['2', 'two', 'second', 'दो', 'दूसरा', 'दूसरी', 'दूसरे', 'দ্বিতীয়', 'দুই', 'দ্বিতীয়টা', 'b'],
  ['3', 'three', 'third', 'तीन', 'तीसरा', 'तीसरी', 'तीसरे', 'তৃতীয়', 'তিন', 'তৃতীয়টা', 'c'],
  ['4', 'four', 'fourth', 'चार', 'चौथा', 'चौथी', 'चौथे', 'চতুর্থ', 'চার', 'চতুর্থটা', 'd'],
]
const POSITION_FILLER = new Set(
  ['option', 'number', 'answer', 'is', 'the', 'its', 'it', 'विकल्प', 'नंबर', 'नम्बर', 'वाला', 'वाली', 'ऑप्शन', 'उत्तर', 'जवाब', 'है',
    'অপশন', 'নম্বর', 'নাম্বার', 'টা', 'উত্তর', 'বিকল্প'].map(normalize),
)

/** Best fuzzy score of `phrase` anywhere inside `said`, plus where it was found. */
export function phraseScore(said: string, phrase: string): { score: number; at: number } {
  const s = normalize(said)
  const p = normalize(phrase)
  if (!s || !p) return { score: 0, at: -1 }
  const padded = ` ${s} `
  const exact = padded.lastIndexOf(` ${p} `)
  if (exact >= 0) return { score: 1, at: padded.slice(0, exact).split(' ').length - 1 }
  const st = s.split(' ')
  const n = p.split(' ').length
  const pj = p.replace(/ /g, '')
  let best = { score: 0, at: -1 }
  for (let len = Math.max(1, n - 1); len <= n + 1; len++) {
    for (let i = 0; i + len <= st.length; i++) {
      const win = st.slice(i, i + len)
      const sc = Math.max(similarity(win.join(' '), p), similarity(win.join(''), pj))
      if (sc >= best.score) best = { score: sc, at: i }
    }
  }
  // Very short words (sun, आम, জল) must match closely or they collide with everything.
  const minLen = [...pj].length
  if (minLen <= 3 && best.score < 1) best.score *= 0.8
  return best
}

export function choiceForms(c: Choice): string[] {
  return [...LANGS.map((l) => c.text[l]), ...c.alt]
}

const STOP = new Set(['the', 'a', 'an', 'of', 'is', 'it', 'its', 'and', 'in', 'on', 'with', 'by', 'to', 'की', 'का', 'के', 'है', 'में', 'से', 'और', 'एक', 'এর', 'আর', 'একটি', 'হয়'].map(normalize))

/** Words that belong to only one option ("steel" in "steel spoon" vs "wooden spoon"). */
function distinctive(choices: Choice[]): string[][] {
  const words = choices.map((c) => new Set(choiceForms(c).flatMap((f) => normalize(f).split(' ')).filter((w) => w && !STOP.has(w))))
  return words.map((ws, i) => [...ws].filter((w) => ([...w].length >= 3 || /^\d+$/.test(w)) && words.every((o, j) => j === i || !o.has(w))))
}

/** A spoken word matches a key word exactly, closely, or as its stem (पिघल ~ पिघलकर). */
function wordHit(spoken: string, key: string): number {
  if (spoken === key) return 0.9
  const a = [...spoken], b = [...key]
  if (Math.min(a.length, b.length) >= 3 && (key.startsWith(spoken) || spoken.startsWith(key))) return 0.86
  return similarity(spoken, key) >= 0.85 ? 0.84 : 0
}

function matchChoice(said: string, choices: Choice[]) {
  const keys = distinctive(choices)
  const saidWords = normalize(said).split(' ').filter((w) => w && !STOP.has(w))
  const scored = choices.map((c, i) => {
    let score = 0
    let at = -1
    for (const f of choiceForms(c)) {
      const r = phraseScore(said, f)
      if (r.score > score || (r.score === score && r.at > at)) {
        score = r.score
        at = r.at
      }
    }
    if (score < 0.9) {
      saidWords.forEach((w, at2) => {
        for (const k of keys[i]) {
          const h = wordHit(w, k)
          if (h > score || (h === score && h > 0 && at2 > at)) {
            score = h
            at = at2
          }
        }
      })
    }
    return { i, score, at }
  })
  scored.sort((a, b) => b.score - a.score || b.at - a.at)
  return scored
}

function matchPosition(said: string, count: number): number | null {
  const toks = normalize(said).split(' ').filter((t) => t && !POSITION_FILLER.has(t))
  if (toks.length === 0 || toks.length > 2) return null
  for (let i = 0; i < Math.min(count, POSITIONS.length); i++) {
    const forms = POSITIONS[i].map(normalize)
    if (toks.every((t) => forms.includes(t)) || (toks.length === 1 && forms.includes(toks[0]))) return i
  }
  return null
}

export function detectCommand(said: string): Command | null {
  const n = normalize(said)
  if (!n || n.split(' ').length > 6) return null
  for (const cmd of ['dontknow', 'repeat', 'skip'] as Command[]) {
    for (const phrase of COMMANDS[cmd]) {
      const p = normalize(phrase)
      if (` ${n} `.includes(` ${p} `)) return cmd
    }
  }
  return null
}

const THRESHOLD = 0.74

/**
 * Decide what the child meant. `heard` holds the alternative transcripts the
 * recogniser returned (best first); any one that clearly answers wins.
 */
export function evaluate(q: Question, heard: string[], _lang: Lang): Evaluation {
  const alts = heard.map((h) => h.trim()).filter(Boolean)
  const said = alts[0] ?? ''
  if (!said) return { type: 'unclear', said }

  if (q.kind === 'number') {
    for (const h of alts) {
      const n = finalNumber(h)
      if (n !== null && Math.abs(n - q.answer) < 1e-9) return { type: 'answer', correct: true, picked: null, said: h }
    }
    const cmd = detectCommand(said)
    if (cmd) return { type: 'command', command: cmd, said }
    const n = finalNumber(said)
    if (n === null) return { type: 'unclear', said }
    return { type: 'answer', correct: false, picked: null, said }
  }

  if (q.kind === 'word') {
    let best = 0
    for (const h of alts) {
      for (const form of [...LANGS.map((l) => q.display[l]), ...q.accept]) {
        best = Math.max(best, phraseScore(h, form).score)
      }
      if (best >= THRESHOLD) return { type: 'answer', correct: true, picked: null, said: h }
    }
    const cmd = detectCommand(said)
    if (cmd) return { type: 'command', command: cmd, said }
    if (best >= 0.55) return { type: 'unclear', said }
    return { type: 'answer', correct: false, picked: null, said }
  }

  // Multiple choice. Numeric options ("8", "6", "4") are compared by value so
  // "आठ", "eight" and "৮" all pick the same option.
  const numeric = q.choices.map((c) => finalNumber(c.text.en))
  if (numeric.every((n) => n !== null) && q.choices.every((c) => /^[\d\s.-]+$/.test(c.text.en))) {
    for (const h of alts) {
      const n = finalNumber(h)
      const idx = n === null ? -1 : numeric.indexOf(n)
      if (idx >= 0) return { type: 'answer', correct: idx === q.answer, picked: idx, said: h }
    }
    const cmd = detectCommand(said)
    if (cmd) return { type: 'command', command: cmd, said }
    return { type: 'unclear', said }
  }
  for (const h of alts) {
    const ranked = matchChoice(h, q.choices)
    const [top, second] = ranked
    const clear = top.score >= THRESHOLD && (top.score - (second?.score ?? 0) >= 0.08 || top.score === 1)
    if (clear) return { type: 'answer', correct: top.i === q.answer, picked: top.i, said: h }
  }
  for (const h of alts) {
    const pos = matchPosition(h, q.choices.length)
    if (pos !== null) return { type: 'answer', correct: pos === q.answer, picked: pos, said: h }
  }
  const cmd = detectCommand(said)
  if (cmd) return { type: 'command', command: cmd, said }
  return { type: 'unclear', said }
}
