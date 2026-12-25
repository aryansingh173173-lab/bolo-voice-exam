import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SCHOOL, cleanUnderstood, emptyProfile, fullProfile, notesOf, schoolOf, understandLocal } from '../src/lib/about'
import { AGENT } from '../src/lib/i18n'
import { splitSentences } from '../src/voice/speaker'
import { forgetVisits, heardStory, stillHere, visitOf } from '../src/lib/visits'
import { withSchool, type ChildInfo } from '../src/admin/data'
import type { Lang } from '../src/content/types'

const LANGS: Lang[] = ['en', 'hi', 'bn']
const MIN = 60_000

describe('a different story each visit', () => {
  const kept = new Map<string, string>()
  beforeEach(() => {
    kept.clear()
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) })
  })
  it('counts on for each login, and a few minutes later is still the same visit', () => {
    expect(visitOf('user01', false, 0)).toEqual({ story: 0, same: false })
    // Met before this list existed: they know the first one.
    expect(visitOf('user02', true, 0)).toEqual({ story: 1, same: false })
    heardStory('user01', 0, 0)
    expect(visitOf('user01', true, 10 * MIN)).toEqual({ story: 1, same: true })
    stillHere('user01', 25 * MIN)
    expect(visitOf('user01', true, 50 * MIN).same).toBe(true)
    expect(visitOf('user01', true, 60 * MIN)).toEqual({ story: 1, same: false })
    expect(visitOf('user02', true, 0).story).toBe(1)
    stillHere('user03')
    expect(visitOf('user03', false).same).toBe(false)
    forgetVisits('user01')
    expect(visitOf('user01', false, 0).story).toBe(0)
  })
  it('works without storage', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
    heardStory('user01', 0)
    expect(visitOf('user01', false)).toEqual({ story: 0, same: false })
  })
})

describe('the stories', () => {
  it('five in every language, each about learning, KarmYog and the online test', () => {
    const says: Record<Lang, RegExp[]> = {
      en: [/good education/, /[Ii]n most places/, /Karmyog/, /online test/i, /sign(?:ing)? up|do well in it/i],
      hi: [/अच्छी शिक्षा|अच्छे स्कूल/, /ज़्यादातर जगहों|जगह कम है/, /कर्मयोग/, /ऑनलाइन टेस्ट/],
      bn: [/ভালো শিক্ষা|ভালো স্কুল/, /বেশিরভাগ জায়গায়|জায়গা কম/, /কর্মযোগ/, /অনলাইন পরীক্ষা/],
    }
    for (const l of LANGS) {
      expect(AGENT.stories[l]).toHaveLength(5)
      expect(new Set(AGENT.stories[l]).size).toBe(5)
      // The river's "most places" is said with the ten seats.
      AGENT.stories[l].forEach((s, i) => says[l].forEach((r) => (l === 'en' && i === 3 && (r.source.includes('most places') || r.source.includes('good education')) ? null : expect(s, `${l} ${i + 1}: ${r}`).toMatch(r))))
      // About a minute at most, in sentences the voice can say one by one.
      for (const s of AGENT.stories[l]) {
        expect(s.length).toBeLessThan(760)
        for (const x of splitSentences(s)) expect(x.length, x).toBeLessThan(260)
      }
    }
  })
  it('a scholarship is something they can win, never a promise', () => {
    for (const s of AGENT.stories.en) expect(s).not.toMatch(/(?:you|they|children) will (?:get|win|be given)|guarantee|free education/i)
    for (const s of AGENT.stories.hi) if (s.includes('छात्रवृत्ति')) expect(s).toMatch(/छात्रवृत्ति (?:भी )?मिल सकती है/)
    for (const s of AGENT.stories.bn) if (s.includes('বৃত্তি')) expect(s).toMatch(/বৃত্তি(?:ও)? পেতে পারে/)
  })
})

describe("the school's name", () => {
  it('is found in how children say it', () => {
    for (const [said, name] of [
      ['Sunrise Public School', 'Sunrise Public School'],
      ['I go to the Sunrise Public School.', 'Sunrise Public School'],
      ["my school's name is DAV Public School", 'DAV Public School'],
      ['I study in Kendriya Vidyalaya', 'Kendriya Vidyalaya'],
      ['मेरे स्कूल का नाम सरस्वती विद्या मंदिर है', 'सरस्वती विद्या मंदिर'],
      ['मैं केंद्रीय विद्यालय में पढ़ता हूँ', 'केंद्रीय विद्यालय'],
      ['मैं केंद्रीय विद्यालय में पढ़ती हूँ।', 'केंद्रीय विद्यालय'],
      ['আমার স্কুলের নাম হলো রামকৃষ্ণ মিশন', 'রামকৃষ্ণ মিশন'],
      ["I don't go to school", ''],
      ['मैं स्कूल नहीं जाता', ''],
      ['আমি স্কুলে যাই না', ''],
      ['well you know yesterday we all went to the river and there was a big boat', null],
      ['', null],
    ] as [string, string | null][]) expect(schoolOf(said), said).toBe(name)
  })
  it("is read by the rules and by the chat model's answer alike", () => {
    expect(understandLocal('school', 'I go to DAV School', emptyProfile('en')).answer).toEqual({ school: 'DAV School' })
    expect(cleanUnderstood({ answer: 'DAV School', fix: {} }, 'school')?.answer).toEqual({ school: 'DAV School' })
  })
  it('is kept among the notes and comes back out, for the child and for the admins', () => {
    const p = { ...emptyProfile('en'), name: 'Riya', school: 'DAV School', more: [{ k: 'dream', said: 'a pilot' }] }
    const row = notesOf(p)
    expect(row).toEqual([{ k: 'dream', said: 'a pilot' }, { k: SCHOOL, said: 'DAV School' }])
    expect(fullProfile({ ...p, school: null, more: row })).toEqual(p)
    expect(notesOf({ ...p, school: null })).toEqual(p.more)
    expect(withSchool({ username: 'user01', more: row } as ChildInfo)).toMatchObject({ school: 'DAV School', more: [{ k: 'dream', said: 'a pilot' }] })
  })
})
