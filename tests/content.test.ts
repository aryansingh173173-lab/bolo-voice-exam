import { describe, it, expect } from 'vitest'
import { GRADES, LANGS, type Lang, type Question, type SubjectId } from '../src/content/types'
import physics from '../src/content/physics'
import chemistry from '../src/content/chemistry'
import biology from '../src/content/biology'
import gk from '../src/content/gk'
import { mathsQuestions } from '../src/content/maths'
import { evaluate } from '../src/voice/match'
import { AGENT } from '../src/lib/i18n'
import { guessesGender } from '../api/_talk'

/**
 * Every question carries the Acharya's own lines (QuestionTalk): how they ask it, what they
 * say to a right answer, a clue after a miss, one follow-up question, and its topic.
 * These checks keep those lines honest: complete in three languages, short enough to say,
 * never reading the choices out, and a clue that never gives the answer away.
 */

const BANKS: [SubjectId, Record<number, Question[]>][] = [
  ['physics', physics],
  ['chemistry', chemistry],
  ['biology', biology],
  ['gk', gk],
]
const SCRIPT: Record<Lang, RegExp> = { en: /[A-Za-z]/, hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ }
const BN = '০১২৩৪৫৬৭৮৯'
const fold = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(BN.indexOf(d)))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()} `
const has = (text: string, phrase: string) => fold(text).includes(fold(phrase))

const answerOf = (q: Question, lang: Lang) => (q.kind === 'mcq' ? q.choices[q.answer].text[lang] : q.kind === 'number' ? String(q.answer) : q.display[lang])

const LIMITS = { ask: 240, right: 170, clue: 240, follow: 130, topic: 48 }

function checkTalk(q: Question, where: string) {
  const t = q.talk
  expect(t, `${where}: no talk lines`).toBeDefined()
  if (!t) return
  for (const lang of LANGS) {
    for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
      const v = t[k]?.[lang]
      if (k === 'ask' && !v) continue
      expect(v, `${where} ${k}.${lang} is empty`).toBeTruthy()
      expect(v!.length, `${where} ${k}.${lang} is too long: ${v}`).toBeLessThanOrEqual(LIMITS[k])
      expect(v, `${where} ${k}.${lang} has a stray "|"`).not.toContain('|')
      if (lang !== 'en') expect(SCRIPT[lang].test(v!), `${where} ${k}.${lang} is not in its script: ${v}`).toBe(true)
      // Never a guess at whether the child is a boy or a girl (the model's lines are held to the same rule).
      expect(guessesGender(v!, lang), `${where} ${k}.${lang} guesses the child's gender: ${v}`).toBe(false)
    }
    // The clue narrows the question; it never says the answer.
    expect(has(t.clue[lang], answerOf(q, lang)), `${where} clue.${lang} gives the answer away: ${t.clue[lang]}`).toBe(false)
    expect(t.follow[lang].trim(), `${where} follow.${lang} must be a question`).toMatch(/[?？]$/)
    // The question is asked the way a person asks it, not by reading the buttons out.
    if (t.ask && q.kind === 'mcq' && q.choices.length >= 3) {
      const named = q.choices.filter((c) => has(t.ask![lang], c.text[lang])).length
      expect(named, `${where} ask.${lang} reads the choices out: ${t.ask[lang]}`).toBeLessThan(q.choices.length)
    }
  }
}

describe('the Acharyas talk about every question', () => {
  for (const [subject, bank] of BANKS) {
    it(`${subject}: every question has its own lines`, () => {
      for (const g of GRADES) bank[g].forEach((q) => checkTalk(q, q.id))
    })
    it(`${subject}: each choice is still heard as itself`, () => {
      for (const g of GRADES)
        for (const q of bank[g]) {
          if (q.kind !== 'mcq') continue
          for (const lang of LANGS)
            q.choices.forEach((c, i) => {
              const ev = evaluate(q, [c.text[lang]], lang)
              expect(ev.type === 'answer' && ev.picked, `${q.id}.${lang}: "${c.text[lang]}"`).toBe(i)
            })
        }
    })
  }
  it("the Acharyas' own lines never guess whether the child is a boy or a girl", () => {
    for (const [key, v] of Object.entries(AGENT) as [string, unknown][]) {
      if (!v || typeof v !== 'object') continue
      for (const lang of LANGS) {
        const line = (v as Record<string, unknown>)[lang]
        const lines = typeof line === 'string' ? [line] : Array.isArray(line) ? line.filter((x): x is string => typeof x === 'string') : []
        for (const l of lines) expect(guessesGender(l, lang), `AGENT.${key}.${lang}: ${l}`).toBe(false)
      }
    }
  })
  it('maths: every generated question has its own lines', () => {
    for (const g of GRADES) for (let k = 0; k < 40; k++) mathsQuestions(g, 5).forEach((q) => checkTalk(q, `maths class ${g}: ${q.prompt.en}`))
  })
})
