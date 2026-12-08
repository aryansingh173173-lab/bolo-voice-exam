import type { Choice, Grade, Question, SubjectId, Tri } from './types'

/**
 * Compact authoring format for the question banks.
 *
 *   'English|हिन्दी|বাংলা|alias one, alias two'
 *
 * The 4th segment (optional) lists other ways a child might say it, in any
 * language or script. In a multiple-choice row the FIRST option is the
 * correct one; options are shuffled when a quiz is built.
 */
export type Row =
  | [prompt: string, options: string[], explain: string] // multiple choice
  | [prompt: string, answer: number, explain: string] // spoken number
  | [prompt: string, word: string, explain: string] // spoken word

export function tri(s: string): Tri {
  const [en, hi, bn] = s.split('|').map((x) => x.trim())
  if (!en || !hi || !bn) throw new Error(`Missing a language in: ${s}`)
  return { en, hi, bn }
}

export function choice(s: string): Choice {
  const alt = s.split('|')[3]
  return { text: tri(s), alt: alt ? alt.split(',').map((a) => a.trim()).filter(Boolean) : [] }
}

export function compile(subject: SubjectId, rows: Record<Grade, Row[]>): Record<Grade, Question[]> {
  const out = {} as Record<Grade, Question[]>
  for (const [g, list] of Object.entries(rows)) {
    out[Number(g) as Grade] = list.map(([prompt, answer, explain], i) => {
      const base = { id: `${subject}-${g}-${i + 1}`, prompt: tri(prompt), explain: tri(explain) }
      if (Array.isArray(answer)) return { ...base, kind: 'mcq', choices: answer.map(choice), answer: 0 }
      if (typeof answer === 'number') return { ...base, kind: 'number', answer }
      const c = choice(answer)
      return { ...base, kind: 'word', display: c.text, accept: c.alt }
    })
  }
  return out
}
