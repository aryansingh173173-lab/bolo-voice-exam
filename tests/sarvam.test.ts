import { describe, it, expect, vi } from 'vitest'
import { STAND_IN, allowedCaller, localeOf, speakerFor, tooMany, ttsSettings, voiceTag, whoOf } from '../api/_lib'
import { ACHARYA, MEET, teacherOf } from '../src/content/acharyas'
import { SUBJECT_TEXT } from '../src/lib/i18n'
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
    expect(localeOf('constructor')).toBeNull()
  })
})

describe('the Acharyas and their voices', () => {
  it('has one Acharya per subject, Mahacharya Ji for general knowledge', () => {
    expect(new Set(MEET.map((a) => a.subject)).size).toBe(5)
    expect(teacherOf('gk').id).toBe('mahacharya')
    expect(teacherOf('maths').id).toBe('tapan')
    expect(teacherOf('physics').id).toBe('dev')
    expect(teacherOf('chemistry').id).toBe('meera')
    expect(teacherOf('biology').id).toBe('ananya')
    expect(MEET.filter((a) => a.female).map((a) => a.id)).toEqual(['meera', 'ananya'])
  })
  it('gives each Acharya a voice and refuses unknown ones', () => {
    expect(whoOf(null)).toBe('mahacharya')
    expect(whoOf('')).toBe('mahacharya')
    expect(whoOf('meera')).toBe('meera')
    expect(whoOf('nobody')).toBeNull()
    expect(whoOf('constructor')).toBeNull()
    expect(whoOf('__proto__')).toBeNull()
    expect(speakerFor('bn')).toBe('shubh')
    for (const l of ['en', 'hi', 'bn'] as const) expect(new Set(MEET.map((a) => speakerFor(l, a.id))).size, l).toBe(5)
  })
  it('Hindi is spoken by voices that suit Hindi, Bengali by voices that suit Bengali (Sarvam’s guide)', () => {
    // `ratan` is Sarvam's pick for Indian English and its Hindi phone lines.
    for (const a of MEET) expect(['shubh', 'ashutosh', 'ratan', 'priya', 'suhani'], a.id).toContain(speakerFor('hi', a.id))
    for (const who of ['meera', 'ananya', 'dev'] as const) expect(['rehan', 'roopa', 'suhani'], who).toContain(speakerFor('bn', who))
  })
  it('everyone speaks as steadily as Mahacharya Ji, and nobody hurries', () => {
    expect(ttsSettings('mahacharya')).toMatchObject({ pace: 0.84, temperature: 0.4 })
    for (const a of MEET) {
      expect(ttsSettings(a.id).temperature, a.id).toBe(0.4)
      // Ananya's voice is slow by itself: at 1 it dragged and broke off mid-sentence (api/_lib.ts).
      expect(ttsSettings(a.id).pace, a.id).toBeLessThanOrEqual(a.id === 'ananya' ? 1.15 : 1)
    }
    expect(voiceTag('ananya')).toBe('bulbulv3.priya.roopa.1.15.0.4')
  })
  it('a new voice is never mixed with old recordings, and Mahacharya Ji’s, already bought, are still used', () => {
    expect(voiceTag('mahacharya')).toBe('bulbulv3.shubh.shubh.shubh.roopa.ratan.aditya.priya.0.92.calm0.84.0.4')
    expect(voiceTag('meera')).toBe('bulbulv3.suhani.1.0.4')
    expect(voiceTag('dev')).toBe('bulbulv3.ashutosh.rehan.0.95.0.4')
    // The browser's copies: the address differs from the one before, and changes with any of the five.
    const before = voiceTag()
    expect(before).not.toBe('bulbulv3.shubh.shubh.shubh.roopa.ratan.aditya.priya.0.92.calm0.84.0.4')
    vi.stubEnv('SARVAM_SPEAKER_TAPAN', 'anand')
    expect(voiceTag()).not.toBe(before)
    expect(voiceTag('tapan')).toBe('bulbulv3.anand.0.88.0.4')
    expect(voiceTag('meera')).toBe('bulbulv3.suhani.1.0.4')
    vi.stubEnv('SARVAM_SPEAKER_TAPAN', '')
    vi.stubEnv('SARVAM_CALM', '0.5')
    expect(voiceTag('mahacharya')).toBe('bulbulv3.shubh.0.84.0.5')
    vi.unstubAllEnvs()
  })
  it('a stand-in is never a man for a woman or a woman for a man', () => {
    for (const a of MEET) {
      expect(STAND_IN[a.id]).not.toBe(a.id)
      expect(ACHARYA[STAND_IN[a.id]].female, a.id).toBe(ACHARYA[a.id].female)
    }
  })
  it('hands over in words that fit each Acharya', () => {
    const tapan = ACHARYA.tapan
    const meera = ACHARYA.meera
    expect(AGENT.handover('hi', tapan.name.hi, SUBJECT_TEXT.maths.hi.name, false)).toBe('अब सवाल तपन आचार्य पूछेंगे। गणित उनका विषय है।')
    expect(AGENT.handover('hi', meera.name.hi, SUBJECT_TEXT.chemistry.hi.name, true)).toBe('अब सवाल मीरा आचार्य पूछेंगी। रसायन उनका विषय है।')
    expect(AGENT.handover('en', meera.name.en, 'Chemistry', true)).toBe('Now Meera Acharya will ask the questions. Chemistry is her subject.')
    expect(AGENT.brief('hi', '5', false, true)).toContain('पूछूँगी')
    expect(AGENT.brief('hi', '5', false, false)).toContain('पूछूँगा')
    expect(AGENT.sayAgain('hi', true)).toContain('पाई')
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
        lines.push(q.prompt[lang] + (q.kind === 'mcq' ? ' ' + AGENT.either(lang, q.choices.map((c) => c.text[lang])) : ''))
        if (q.explain) lines.push(AGENT.why[lang] + ' ' + q.explain[lang])
      }
      lines.push(AGENT.brief(lang, '5', true), AGENT.askGrade[lang], AGENT.wait[lang])
      for (const a of MEET) lines.push(AGENT.handover(lang, a.name[lang], SUBJECT_TEXT[a.subject][lang].name, a.female) + ' ' + AGENT.iAm(lang, a.name[lang]))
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
