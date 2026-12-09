import { describe, it, expect } from 'vitest'
import { allowedCaller, localeOf, tooMany } from '../api/_lib'
import { answerHints, gradeHints, subjectHints } from '../src/voice/hints'
import { splitSentences } from '../src/voice/speaker'
import { AGENT } from '../src/lib/i18n'
import { GRADES, LANGS, type McqQuestion, type NumberQuestion, type Question } from '../src/content/types'
import physics from '../src/content/physics'
import chemistry from '../src/content/chemistry'
import biology from '../src/content/biology'
import gk from '../src/content/gk'
import { mathsQuestions } from '../src/content/maths'

const req = (url: string, from?: { origin?: string; referer?: string }) =>
  new Request(url, { headers: { ...(from?.origin ? { origin: from.origin } : {}), ...(from?.referer ? { referer: from.referer } : {}) } })

describe('who may spend the Sarvam credits', () => {
  it('allows the app itself, its previews and localhost', () => {
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { referer: 'https://mahacharya.vercel.app/#talk' }))).toBe(true)
    expect(allowedCaller(req('https://mahacharya-abc123-team.vercel.app/api/tts', { referer: 'https://mahacharya-abc123-team.vercel.app/' }))).toBe(true)
    expect(allowedCaller(req('http://localhost:5173/api/stt', { origin: 'http://localhost:5173' }))).toBe(true)
  })
  it('refuses look-alike sites and localhost pages calling the live site', () => {
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { origin: 'https://mahacharya-copy.vercel.app' }))).toBe(false)
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { origin: 'http://localhost:3000' }))).toBe(false)
    expect(allowedCaller(req('http://localhost:5173/api/tts', { origin: 'https://evil.example' }))).toBe(false)
  })
  it('refuses other sites and callers that hide where they come from', () => {
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { referer: 'https://evil.example/' }))).toBe(false)
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { origin: 'https://other.vercel.app' }))).toBe(false)
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts'))).toBe(false)
  })
  it('knows the three languages only', () => {
    expect(localeOf('hi')).toBe('hi-IN')
    expect(localeOf('bn')).toBe('bn-IN')
    expect(localeOf('en')).toBe('en-IN')
    expect(localeOf('ta')).toBeNull()
    expect(localeOf(null)).toBeNull()
  })
})

describe('limits on paid calls', () => {
  it('stops one address after its share, but not another address', () => {
    const from = (ip: string) => new Request('https://mahacharya.vercel.app/api/tts', { headers: { 'x-real-ip': ip } })
    for (let i = 0; i < 5; i++) expect(tooMany(from('1.1.1.1'), 'test', 5)).toBe(false)
    expect(tooMany(from('1.1.1.1'), 'test', 5)).toBe(true)
    expect(tooMany(from('2.2.2.2'), 'test', 5)).toBe(false)
  })
  it('every sentence Mahacharya says fits the 500-character limit', () => {
    const banks: Question[] = [physics, chemistry, biology, gk].flatMap((b) => GRADES.flatMap((g) => b[g]))
    const questions = banks.concat(GRADES.flatMap((g) => mathsQuestions(g, 30)))
    const lines: string[] = []
    for (const lang of LANGS) {
      for (const q of questions) {
        lines.push(q.prompt[lang] + (q.kind === 'mcq' ? ' ' + q.choices.map((c, i) => AGENT.option(lang, i, c.text[lang])).join(' ') : ''))
        if (q.explain) lines.push(AGENT.why[lang] + ' ' + q.explain[lang])
      }
      lines.push(AGENT.brief(lang, '5', true), AGENT.askGrade[lang], AGENT.wait[lang])
    }
    const longest = Math.max(...lines.flatMap((l) => splitSentences(l)).map((s) => s.length))
    expect(longest).toBeLessThanOrEqual(500)
  })
})

describe('words Sarvam is told to expect', () => {
  const tri = (en: string, hi: string, bn: string) => ({ en, hi, bn })
  it('lists the choices on screen and "option one…"', () => {
    const q: McqQuestion = {
      id: 'q', kind: 'mcq', prompt: tri('', '', ''), answer: 2,
      choices: [{ text: tri('Cat', 'बिल्ली', 'বিড়াল'), alt: [] }, { text: tri('Dog', 'कुत्ता', 'কুকুর'), alt: [] }, { text: tri('Fish', 'मछली', 'মাছ'), alt: [] }],
    }
    expect(answerHints(q, 'hi')).toEqual(['बिल्ली', 'कुत्ता', 'मछली', 'विकल्प एक', 'विकल्प दो', 'विकल्प तीन'])
  })
  it('never gives away the answer to an open question', () => {
    const q: NumberQuestion = { id: 'n', kind: 'number', prompt: tri('', '', ''), answer: 120 }
    expect(answerHints(q, 'en')).toEqual([])
  })
  it('covers the class numbers and subject names', () => {
    expect(gradeHints('bn')).toContain('চার')
    expect(subjectHints('hi')).toEqual(expect.arrayContaining(['गणित', 'Maths', 'सामान्य ज्ञान', 'General knowledge']))
    expect(subjectHints('en').length).toBe(5)
  })
})
