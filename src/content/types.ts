export type Lang = 'en' | 'hi' | 'bn'
export const LANGS: Lang[] = ['en', 'hi', 'bn']

/** A string in all three languages. */
export type Tri = Record<Lang, string>

export type SubjectId = 'maths' | 'physics' | 'chemistry' | 'biology' | 'gk'
export type Grade = 2 | 3 | 4 | 5 | 6
export const GRADES: Grade[] = [2, 3, 4, 5, 6]

export interface Choice {
  text: Tri
  /** Extra spoken forms the child might use (any language / script). */
  alt: string[]
}

/**
 * How the Acharya talks about one question: written for the question, in their own
 * voice, so the exchange is about this question and not a card with a tick.
 */
export interface QuestionTalk {
  /** The question as the Acharya asks it out loud: open, in character, never listing the choices. Missing: the prompt is said. */
  ask?: Tri
  /** Said to a right answer, before the follow-up. Not the fact: that comes after the child's reply. */
  right: Tri
  /** After a wrong answer or "I don't know": narrows the question, never gives the answer. */
  clue: Tri
  /** One follow-up question after the answer, about the child's own life or reasoning. */
  follow: Tri
  /** A few words naming what it is about ("the biggest ocean"), for the goodbye and for next time. */
  topic: Tri
}

interface Base {
  id: string
  /** Set on a test paper's questions, where the subjects are mixed (content/quiz.ts `makePaper`). */
  subject?: SubjectId
  /** Said just before the question: a dream scene, in some test papers (content/dreams.ts). */
  lead?: Tri
  prompt: Tri
  explain?: Tri
  talk?: QuestionTalk
}

/** Multiple choice: the child says the option (or its number). */
export interface McqQuestion extends Base {
  kind: 'mcq'
  choices: Choice[]
  answer: number
  /** The prompt already reads the choices out, so don't list them again. */
  listed?: boolean
}

/** Numeric answer: the child says a number in any of the three languages. */
export interface NumberQuestion extends Base {
  kind: 'number'
  answer: number
}

/** One-word answer: the child says the word; any accepted form counts. */
export interface WordQuestion extends Base {
  kind: 'word'
  display: Tri
  accept: string[]
}

export type Question = McqQuestion | NumberQuestion | WordQuestion

/** `helped`: right on the second try, after the Acharya's clue (not counted in the score). */
export type Verdict = 'correct' | 'helped' | 'wrong' | 'skipped'

export interface QuestionResult {
  question: Question
  verdict: Verdict
  /** What the child said for the answer, in their own words (or the choice they touched). */
  heard: string
  /** The Acharya's follow-up question, and what the child said back. */
  follow?: string
  reply?: string
  /** Index of the choice the child picked (mcq only). */
  picked: number | null
  ms: number
  /** Test only: the child's answering time for this question (their clock), and whether it ran out. */
  answerMs?: number
  timedOut?: boolean
}

/** A test paper: one of a class's fixed papers, all five subjects mixed (content/quiz.ts `makePaper`). */
export interface Paper {
  grade: Grade
  /** 1 to TEST.papers (content/session.ts). */
  no: number
  questions: Question[]
}
