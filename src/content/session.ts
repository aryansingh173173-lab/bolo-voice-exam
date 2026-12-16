import type { SubjectId } from './types'

/**
 * Light: the subjects and their colours, used on every screen. The question banks are
 * heavy (every question carries its Acharya's lines in three languages), so they live in
 * quiz.ts, loaded only once the child is on the way to choosing a subject.
 */

export const QUIZ_LENGTH = 5

/**
 * The test (Aryan, 16 Dec 2026: "one big test… 20 varieties… a random sequence… timed…
 * evaluation at the end… no hint"). One test per class with all five subjects mixed, in a
 * random order. Each class has `papers` fixed papers; a sitting gets one of them at random.
 * The clock runs only while it is the child's turn to answer (not while an Acharya speaks,
 * so a slow network or a long question costs the child nothing).
 */
export const TEST = {
  /** Questions per subject in a paper (five subjects: 15 questions). */
  perSubject: 3,
  /** Different papers per class. */
  papers: 20,
  /** Answering time for one question, and for the whole test. */
  answerSeconds: 40,
  minutes: 6,
}

export interface SubjectMeta {
  id: SubjectId
  /** This subject's colour. */
  hue: string
}

// Each subject has one bright colour, used for its icon and tiles.
export const SUBJECTS: SubjectMeta[] = [
  { id: 'gk', hue: '#ff6b57' },
  { id: 'maths', hue: '#ffb224' },
  { id: 'biology', hue: '#62d27a' },
  { id: 'physics', hue: '#3db8ff' },
  { id: 'chemistry', hue: '#b98cff' },
]
export const hueOf = (id: SubjectId) => SUBJECTS.find((s) => s.id === id)!.hue
