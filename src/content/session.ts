import type { Grade, Question, SubjectId } from './types'
import { mathsQuestions } from './maths'
import physics from './physics'
import chemistry from './chemistry'
import biology from './biology'
import gk from './gk'

export const QUIZ_LENGTH = 5

export interface SubjectMeta {
  id: SubjectId
  /** Colour of this subject's band of the rainbow. */
  hue: string
}

// Ordered like the spectrum that leaves the prism: warm to cool.
export const SUBJECTS: SubjectMeta[] = [
  { id: 'gk', hue: '#ff6b57' },
  { id: 'maths', hue: '#ffb224' },
  { id: 'biology', hue: '#62d27a' },
  { id: 'physics', hue: '#3db8ff' },
  { id: 'chemistry', hue: '#b98cff' },
]
export const hueOf = (id: SubjectId) => SUBJECTS.find((s) => s.id === id)!.hue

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
