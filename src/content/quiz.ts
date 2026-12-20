import type { Grade, Paper, Question, SubjectId } from './types'
import { mathsQuestions } from './maths'
import physics from './physics'
import chemistry from './chemistry'
import biology from './biology'
import gk from './gk'
import { QUIZ_LENGTH, TEST } from './session'
import { DREAMS } from './dreams'

/** The question banks and the quiz builder: a separate chunk, loaded after the first screen. */

const BANKS: Record<Exclude<SubjectId, 'maths'>, Record<Grade, Question[]>> = { physics, chemistry, biology, gk }

const shuffle = <T,>(xs: T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Shuffle a multiple-choice question's options and keep track of the right one. */
function shuffleChoices(q: Question): Question {
  if (q.kind !== 'mcq') return q
  const order = shuffle(q.choices.map((_, i) => i))
  return { ...q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(q.answer) }
}

export function bankSize(subject: SubjectId, grade: Grade) {
  return subject === 'maths' ? Infinity : BANKS[subject][grade].length
}

export function buildQuiz(subject: SubjectId, grade: Grade, count = QUIZ_LENGTH): Question[] {
  const raw =
    subject === 'maths'
      ? mathsQuestions(grade, count)
      : shuffle(BANKS[subject][grade])
          .concat(grade > 2 ? shuffle(BANKS[subject][(grade - 1) as Grade]) : [])
          .slice(0, count)
  return raw.map(shuffleChoices)
}

/** One question per subject for the hero's "hear a sample" line. */
export function sampleQuestion(subject: SubjectId): Question {
  if (subject === 'maths') return mathsQuestions(3, 1)[0]
  return BANKS[subject][4][0]
}

// ---- the test: one paper per sitting, all five subjects mixed --------------------------

/** A small seeded random generator (mulberry32): the same seed gives the same numbers. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const shuffleWith = <T,>(xs: T[], rnd: () => number): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Every way of choosing k of n things, always in the same order. */
function combos(n: number, k: number): number[][] {
  const out: number[][] = []
  const go = (from: number, acc: number[]) => {
    if (acc.length === k) return void out.push(acc)
    for (let i = from; i < n; i++) go(i + 1, [...acc, i])
  }
  go(0, [])
  return out
}

/** The subjects in a paper (the order they are drawn in; the questions are then shuffled). */
export const PAPER_SUBJECTS: SubjectId[] = ['maths', 'physics', 'chemistry', 'biology', 'gk']

/**
 * Paper `no` (1 to TEST.papers) for a class: TEST.perSubject questions from each subject,
 * in a random order (maths, then maths again, then physics…), choices shuffled. The same
 * class and number always give the same paper. Questions come from the class's own bank:
 * paper n takes the n-th way of choosing three of its six, shifted for each subject, so
 * over the 20 papers every question is used equally often. Maths numbers are generated
 * from the paper's seed.
 */
export function makePaper(grade: Grade, no: number): Paper {
  const rnd = seeded(grade * 100003 + no * 7919)
  const picked: Question[] = []
  PAPER_SUBJECTS.forEach((subject, k) => {
    let qs: Question[]
    if (subject === 'maths') qs = mathsQuestions(grade, TEST.perSubject, rnd)
    else {
      const bank = BANKS[subject][grade]
      const ways = combos(bank.length, Math.min(TEST.perSubject, bank.length))
      qs = ways[(no - 1 + k * 7) % ways.length].map((i) => bank[i])
    }
    // Maths is generated, so its ids are made from the paper: the same question has the same id for every child.
    picked.push(...qs.map((q, j) => ({ ...q, subject, ...(subject === 'maths' ? { id: `maths-${grade}-p${no}-${j + 1}` } : {}) })))
  })
  const questions = shuffleWith(picked, rnd).map((q) => {
    if (q.kind !== 'mcq') return q
    const order = shuffleWith(q.choices.map((_, i) => i), rnd)
    return { ...q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(q.answer) }
  })
  // Some papers set one question in a dream (Mahacharya Ji: "a little variation"). Drawn after
  // everything above, so the papers' questions and order stay as they were.
  if (rnd() < 0.6) {
    const k = 2 + Math.floor(rnd() * Math.max(1, questions.length - 4))
    questions[k] = { ...questions[k], lead: DREAMS[Math.floor(rnd() * DREAMS.length)] }
  }
  return { grade, no, questions }
}

const PAPERS_KEY = 'bolo.papers.v1'

/** A paper number for this class at random, never the one this browser sat last time. */
export function nextPaper(grade: Grade, random = Math.random): number {
  let last: Record<string, number> = {}
  try {
    last = JSON.parse(localStorage.getItem(PAPERS_KEY) ?? '{}') ?? {}
  } catch {
    /* no storage */
  }
  let no = 1 + Math.floor(random() * TEST.papers)
  if (TEST.papers > 1 && no === last[grade]) no = (no % TEST.papers) + 1
  try {
    localStorage.setItem(PAPERS_KEY, JSON.stringify({ ...last, [grade]: no }))
  } catch {
    /* no storage */
  }
  return no
}

