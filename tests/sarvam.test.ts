import { describe, it, expect } from 'vitest'
import { allowedCaller, localeOf } from '../api/_lib'
import { answerHints, gradeHints, subjectHints } from '../src/voice/hints'
import type { McqQuestion, NumberQuestion } from '../src/content/types'

const req = (url: string, from?: { origin?: string; referer?: string }) =>
  new Request(url, { headers: { ...(from?.origin ? { origin: from.origin } : {}), ...(from?.referer ? { referer: from.referer } : {}) } })

describe('who may spend the Sarvam credits', () => {
  it('allows the app itself, its previews and localhost', () => {
    expect(allowedCaller(req('https://mahacharya.vercel.app/api/tts', { referer: 'https://mahacharya.vercel.app/#talk' }))).toBe(true)
    expect(allowedCaller(req('https://mahacharya-abc123-team.vercel.app/api/tts', { referer: 'https://mahacharya-abc123-team.vercel.app/' }))).toBe(true)
    expect(allowedCaller(req('http://localhost:5173/api/stt', { origin: 'http://localhost:5173' }))).toBe(true)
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
