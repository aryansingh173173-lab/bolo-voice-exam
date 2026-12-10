import type { SubjectId } from './types'

/**
 * Light: the subjects and their colours, used on every screen. The question banks are
 * heavy (every question carries its Acharya's lines in three languages), so they live in
 * quiz.ts, loaded only once the child is on the way to choosing a subject.
 */

export const QUIZ_LENGTH = 5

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
