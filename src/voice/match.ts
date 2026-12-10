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
// Speech engines often write English number words in Devanagari/Bengali script
// ("ऑप्शन टू", "অপশন থ্রি") or as homophones ("to", "for", "won").
const POSITIONS: string[][] = [
  ['1', '1st', 'one', 'won', 'first', 'एक', 'पहला', 'पहली', 'पहले', 'वन', 'प्रथम', 'pehla', 'pahla', 'প্রথম', 'এক', 'প্রথমটা', 'ওয়ান', 'ek', 'a'],
  ['2', '2nd', 'two', 'to', 'too', 'second', 'दो', 'दूसरा', 'दूसरी', 'दूसरे', 'टू', 'द्वितीय', 'dusra', 'doosra', 'দ্বিতীয়', 'দুই', 'দু', 'দ্বিতীয়টা', 'টু', 'do', 'dui', 'b'],
  ['3', '3rd', 'three', 'tree', 'free', 'third', 'तीन', 'तीसरा', 'तीसरी', 'तीसरे', 'थ्री', 'तृतीय', 'teesra', 'tisra', 'তৃতীয়', 'তিন', 'তৃতীয়টা', 'থ্রি', 'teen', 'c'],
  ['4', '4th', 'four', 'for', 'fore', 'fourth', 'चार', 'चौथा', 'चौथी', 'चौथे', 'फोर', 'फ़ोर', 'चतुर्थ', 'chautha', 'চতুর্থ', 'চার', 'চতুর্থটা', 'ফোর', 'char', 'd'],
]
const OPTION_WORDS = new Set(
  ['option', 'options', 'number', 'no', 'choice', 'विकल्प', 'ऑप्शन', 'आप्शन', 'ऑप्सन', 'नंबर', 'नम्बर',
    'অপশন', 'বিকল্প', 'নম্বর', 'নাম্বার'].map(normalize),
)
const POSITION_FILLER = new Set(
  [...OPTION_WORDS, 'answer', 'उत्तर', 'जवाब', 'উত্তর', 'is', 'the', 'its', 'it', 'my', 'i', 'think', 'say', 'वाला', 'वाली', 'वाले', 'है', 'मेरा', 'मुझे', 'लगता',
    'টা', 'টি', 'আমার', 'হলো', 'হল', 'মনে', 'হয়'].map(normalize),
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
    let len = 1
    for (const f of choiceForms(c)) {
      const r = phraseScore(said, f)
      const n = normalize(f).split(' ').length
      if (r.score > score || (r.score === score && r.at + n > at + len)) {
        score = r.score
        at = r.at
        len = n
      }
    }
    if (score < 0.9) {
      saidWords.forEach((w, at2) => {
        for (const k of keys[i]) {
          const h = wordHit(w, k)
          if (h > score || (h === score && h > 0 && at2 > at)) {
            score = h
            at = at2
            len = 1
          }
        }
      })
    }
    return { i, score, at, len }
  })
  // Equal scores: the match that ends later wins ("root… no, leaf"); ending together, the longer one
  // ("बिना पहियों वाला डिब्बा" is the box without wheels, though "पहियों वाला डिब्बा" is inside it).
  scored.sort((a, b) => b.score - a.score || b.at + b.len - (a.at + a.len) || b.len - a.len)
  return scored
}

function positionOf(tok: string, count: number): number | null {
  for (let i = 0; i < Math.min(count, POSITIONS.length); i++) {
    if (POSITIONS[i].some((f) => normalize(f) === tok)) return i
  }
  return null
}

/** An option word next to a position: "option two", "my answer is option 3", "दो नंबर", "বিকল্প দুই". */
export function explicitPosition(said: string, count: number): number | null {
  const all = normalize(said).split(' ').filter(Boolean)
  // An option word followed by a position, anywhere in the sentence ("my answer is option two").
  // The last such pair wins, so "option one… no, option three" picks three.
  let found: number | null = null
  for (let i = 0; i + 1 < all.length; i++) {
    if (!OPTION_WORDS.has(all[i])) continue
    const pos = positionOf(all[i + 1], count)
    if (pos !== null) found = pos
  }
  if (found !== null) return found
  // Hindi/Bengali put the number first: "दो नंबर", "দুই নম্বর".
  for (let i = all.length - 2; i >= 0; i--) {
    if (OPTION_WORDS.has(all[i + 1])) {
      const pos = positionOf(all[i], count)
      if (pos !== null) return pos
    }
  }
  return null
}

/** Any way of naming an option by its place, including a bare "two" or "दूसरा वाला". */
export function matchPosition(said: string, count: number): number | null {
  const explicit = explicitPosition(said, count)
  if (explicit !== null) return explicit
  // Otherwise only a short reply that is just a position ("two", "दूसरा वाला").
  let toks = normalize(said).split(' ').filter((t) => t && !POSITION_FILLER.has(t))
  // "the second one": the trailing "one" belongs to the ordinal, it isn't option one.
  if (toks.length === 2 && toks[1] === 'one' && /^(first|second|third|fourth)$/.test(toks[0])) toks = [toks[0]]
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

  // Multiple choice. "Option two" is unambiguous, so it wins before anything fuzzy.
  for (const h of alts) {
    const pos = explicitPosition(h, q.choices.length)
    if (pos !== null) return { type: 'answer', correct: pos === q.answer, picked: pos, said: h }
  }
  // Numeric options ("8", "6", "4") are compared by value so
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
