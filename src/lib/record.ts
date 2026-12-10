import type { Grade, Lang, Question, QuestionResult, SubjectId, Verdict } from '../content/types'
import type { AcharyaId } from '../content/acharyas'

/**
 * The record of a conversation: what the child said, in their own words, what they knew
 * and what to come back to. It is what a parent reads at the end, and what the Acharya
 * picks up from the next time the child chooses the same subject and class ("the same
 * child, next week"). It stays in this browser only (localStorage); nothing is sent.
 */

export interface TalkItem {
  id: string
  /** What it was about, in the language of the talk ("the biggest ocean"). */
  topic: string
  verdict: Verdict
  /** The child's own words for the answer. */
  said: string
  /** The Acharya's follow-up question, and the child's reply to it. */
  follow?: string
  reply?: string
}

export interface TalkRecord {
  at: number
  lang: Lang
  who: AcharyaId
  items: TalkItem[]
  /** Other things the child said (the warm-up), at most a few, short. */
  words: string[]
  /** Questions to come back to next time, asked first then. */
  comeBack: Question[]
}

interface Slot {
  last: TalkRecord
  before?: TalkRecord
}

const KEY = 'bolo.talks.v1'
const WORDS = 4
const WORD_LEN = 120

function readAll(): Record<string, Slot> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return all && typeof all === 'object' ? all : {}
  } catch {
    return {}
  }
}

const keyOf = (subject: SubjectId, grade: Grade) => `${subject}-${grade}`

/** The last conversation on this subject and class, and the one before it. */
export function recall(subject: SubjectId, grade: Grade): Slot | null {
  const slot = readAll()[keyOf(subject, grade)]
  return slot?.last ? slot : null
}

export function remember(subject: SubjectId, grade: Grade, rec: TalkRecord) {
  try {
    const all = readAll()
    const k = keyOf(subject, grade)
    const clip = (s: string) => s.trim().slice(0, WORD_LEN)
    const tidy: TalkRecord = {
      ...rec,
      words: rec.words.map(clip).filter(Boolean).slice(-WORDS),
      items: rec.items.map((i) => ({ ...i, said: clip(i.said), reply: i.reply ? clip(i.reply) : undefined })),
      comeBack: rec.comeBack.slice(0, 2),
    }
    all[k] = { last: tidy, before: all[k]?.last }
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* storage full or blocked: the talk still happened */
  }
}

/** For the parents' "forget" button. */
export function forgetAll() {
  try {
    localStorage.removeItem(KEY)
    localStorage.removeItem('bolo.best.v1') // the old best scores
  } catch {
    /* nothing to forget */
  }
}

/** What to ask again: questions missed (then the ones right only after a clue), at most two. */
export function toComeBack(results: QuestionResult[]): Question[] {
  const missed = results.filter((r) => r && (r.verdict === 'wrong' || r.verdict === 'skipped'))
  const helped = results.filter((r) => r && r.verdict === 'helped')
  return [...missed, ...helped].slice(0, 2).map((r) => r.question)
}

/** Put the questions to come back to first, without repeating any. */
export function withComeBack(fresh: Question[], back: Question[], count: number): Question[] {
  const seen = new Set<string>()
  const out: Question[] = []
  for (const q of [...back, ...fresh]) {
    const sig = q.id.startsWith('maths-') ? q.prompt.en : q.id // maths ids are per quiz
    if (seen.has(sig)) continue
    seen.add(sig)
    out.push(q)
  }
  return out.slice(0, count)
}
