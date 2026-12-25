import { describe, it, expect } from 'vitest'
import { ageOf, emptyProfile, homeOf, nameOf, parentNameOf, saidOf, siblingsOf, type Profile } from '../src/lib/about'
import { friendFor, matchPlace, placeFacts, FRIENDS } from '../src/lib/places'
import { parsePlaceAsk, parsePlaceReply, placeId, placeMessages } from '../api/_place'
import { guessesGender } from '../api/_talk'
import { AGENT } from '../src/lib/i18n'
import { PLACES } from '../src/content/places'
import { WONDERS } from '../src/content/wonders'
import { DREAMS } from '../src/content/dreams'
import { makePaper } from '../src/content/quiz'
import { LANGS, type Lang, type McqQuestion, type Tri } from '../src/content/types'
import { ExamRunner, type AboutOptions, type VoiceIn, type VoiceOut } from '../src/lib/runner'
import type { AcharyaId } from '../src/content/acharyas'

/**
 * The opening (Mahacharya Ji and Aryan, 20 Dec 2026): a story, the child's details by
 * voice, a fact about their town (learned when he doesn't know it), a made-up classmate,
 * a summary; a fascinating fact once a subject is picked; dream scenes in some test papers.
 */

describe("understanding the child's answers", () => {
  it('names, in three languages and however they are said', () => {
    expect(nameOf('my name is riya')).toBe('Riya')
    expect(nameOf("I'm Aman.")).toBe('Aman')
    expect(nameOf('Kabir')).toBe('Kabir')
    expect(nameOf('मेरा नाम रिया है')).toBe('रिया')
    expect(nameOf('मेरा नाम अमन कुमार है।')).toBe('अमन कुमार')
    expect(nameOf('আমার নাম সৌরভ')).toBe('সৌরভ')
    expect(nameOf('mera naam rohan hai')).toBe('Rohan')
    expect(nameOf('')).toBeNull()
    expect(nameOf('12345')).toBeNull()
  })

  it("ages: the number said, if it is a child's age", () => {
    expect(ageOf('I am nine')).toBe(9)
    expect(ageOf('नौ साल')).toBe(9)
    expect(ageOf('আমার বয়স দশ')).toBe(10)
    expect(ageOf('8 years')).toBe(8)
    expect(ageOf('a hundred')).toBeNull()
    expect(ageOf("I don't know")).toBeNull()
  })

  it('brothers and sisters: counted, one when no number, none, or only a total', () => {
    expect(siblingsOf('two brothers and one sister')).toEqual({ brothers: 2, sisters: 1, siblings: 3 })
    expect(siblingsOf('दो भाई और एक बहन')).toEqual({ brothers: 2, sisters: 1, siblings: 3 })
    expect(siblingsOf('এক ভাই আর দুই বোন')).toEqual({ brothers: 1, sisters: 2, siblings: 3 })
    expect(siblingsOf('I have a sister')).toEqual({ brothers: 0, sisters: 1, siblings: 1 })
    expect(siblingsOf('ek bhai')).toEqual({ brothers: 1, sisters: 0, siblings: 1 })
    expect(siblingsOf('none')).toEqual({ brothers: 0, sisters: 0, siblings: 0 })
    expect(siblingsOf('कोई नहीं')).toEqual({ brothers: 0, sisters: 0, siblings: 0 })
    expect(siblingsOf('three')).toEqual({ brothers: null, sisters: null, siblings: 3 })
    expect(siblingsOf('')).toEqual({ brothers: null, sisters: null, siblings: null })
  })

  it('who is at home: their own words, without the question echoed', () => {
    expect(homeOf('at home there is mummy papa and dadi.')).toBe('mummy papa and dadi')
    expect(homeOf('घर पर मम्मी पापा और दादी')).toBe('मम्मी पापा और दादी')
    expect(homeOf('বাড়িতে মা বাবা')).toBe('মা বাবা')
    expect(homeOf('')).toBeNull()
  })
})

describe("the parents' names and what the child likes", () => {
  it("a parent's name, however it is said", () => {
    expect(parentNameOf("my mother's name is sunita")).toBe('Sunita')
    expect(parentNameOf('Sunita Devi')).toBe('Sunita Devi')
    expect(parentNameOf('papa ka naam rajesh hai')).toBe('Rajesh')
    expect(parentNameOf('मेरी माँ का नाम सुनीता है')).toBe('सुनीता')
    expect(parentNameOf('पापा का नाम राजेश है')).toBe('राजेश')
    expect(parentNameOf('আমার মায়ের নাম রুমা')).toBe('রুমা')
    expect(parentNameOf('বাবার নাম অমল')).toBe('অমল')
    expect(parentNameOf('')).toBeNull()
  })
  it('what the child likes, in their own words', () => {
    expect(saidOf('I like drawing and cricket.')).toBe('drawing and cricket')
    expect(saidOf('dancing')).toBe('dancing')
    expect(saidOf('')).toBeNull()
  })
})

describe('places', () => {
  const patna = PLACES.find((p) => p.id === 'patna')!
  it('the known places cover the children’s states and the big cities, each with facts in three languages', () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(40)
    for (const id of ['patna', 'nawada', 'gaya', 'kolkata', 'delhi', 'ranchi', 'varanasi']) expect(PLACES.some((p) => p.id === id), id).toBe(true)
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length)
    for (const p of PLACES) {
      expect(p.facts.length, p.id).toBeGreaterThanOrEqual(3)
      for (const f of [p.name, p.state, ...p.facts]) checkTri(f, p.id)
    }
  })

  it('finds the place in what the child said, in any script', () => {
    expect(matchPlace('I live in Patna', PLACES)?.id).toBe('patna')
    expect(matchPlace('मैं पटना में रहता हूँ', PLACES)?.id).toBe('patna')
    expect(matchPlace('আমি পাটনায় থাকি', PLACES)?.id).toBe('patna')
    expect(matchPlace('nawada', PLACES)?.id).toBe('nawada')
    expect(matchPlace('मेरा घर नवादा में है', PLACES)?.id).toBe('nawada')
    expect(matchPlace('bodh gaya', PLACES)?.id).toBe('bodh-gaya') // the longest name wins
    expect(matchPlace('मैं कल बाज़ार गया', PLACES)).toBeNull() // "गया" = went, not Gaya
    expect(matchPlace('मैं आराम से हूँ', PLACES)).toBeNull() // "आराम" (rest) is not आरा (Arrah)
    expect(matchPlace('আমি আরামে আছি', PLACES)).toBeNull()
    expect(matchPlace('আমি কলকাতাতে থাকি', PLACES)?.id).toBe('kolkata')
    expect(matchPlace('गया जी', PLACES)?.id).toBe('gaya')
    expect(matchPlace('गया', PLACES)?.id).toBe('gaya')
    expect(matchPlace('somewhere far away', PLACES)).toBeNull()
  })

  it('says one or two of its facts', () => {
    const fs = placeFacts(patna, 'hi', 2)
    expect(fs).toHaveLength(2)
    expect(new Set(fs).size).toBe(2)
    for (const f of fs) expect(patna.facts.map((x) => x.hi)).toContain(f)
  })

  it('a made-up child from the same place, never with the child’s own name', () => {
    for (let i = 0; i < 50; i++) expect(friendFor('Riya').name.en).not.toBe('Riya')
    expect(FRIENDS.every((f) => LANGS.every((l) => f.name[l].length > 1))).toBe(true)
  })

  it('learning a place: the request is checked, and only a well-formed answer is kept', () => {
    expect(parsePlaceAsk({ said: 'मैं वारिसलीगंज में रहता हूँ', lang: 'hi', name: ' वारिसलीगंज ' })).toEqual({ said: 'मैं वारिसलीगंज में रहता हूँ', lang: 'hi', name: 'वारिसलीगंज' })
    expect(parsePlaceAsk({ said: '', lang: 'hi' })).toBeNull()
    expect(parsePlaceAsk({ said: 'x', lang: 'ta' })).toBeNull()
    expect(parsePlaceAsk({ said: 'x'.repeat(500), lang: 'en' })!.said).toHaveLength(200)
    expect(placeId('Bodh Gaya')).toBe('bodh-gaya')

    const reply = `<think>hmm</think>Here you go: {"place": {"en": "Warisaliganj", "hi": "वारिसलीगंज", "bn": "ওয়ারিসলিগঞ্জ"},
      "state": {"en": "Bihar", "hi": "बिहार", "bn": "বিহার"}, "alt": ["warsaliganj", "http://x.com"],
      "facts": [
        {"en": "It is a town in Nawada district of Bihar.", "hi": "यह बिहार के नवादा ज़िले का एक शहर है।", "bn": "এটি বিহারের নওয়াদা জেলার একটি শহর।"}
      ]}`
    const p = parsePlaceReply(reply)!
    expect(p.id).toBe('warisaliganj')
    expect(p.name.hi).toBe('वारिसलीगंज')
    expect(p.alt).toEqual(['warsaliganj']) // the link is dropped
    expect(p.facts).toEqual([]) // it isn't asked for facts, and any it adds are dropped
    expect(JSON.stringify(placeMessages({ said: 'x', lang: 'en', name: 'x' }))).not.toMatch(/facts/i)
    expect(parsePlaceReply('{"place": null}')).toBeNull()
    expect(parsePlaceReply('not json')).toBeNull()
    expect(parsePlaceReply('{"place": {"en": "X", "hi": "Latin", "bn": "নাম"}}')).toBeNull()
  })
})

describe('the words', () => {
  it('the subject facts: ten each, in three languages, never guessing the child’s gender', () => {
    for (const [s, list] of Object.entries(WONDERS)) {
      expect(list.length, s).toBeGreaterThanOrEqual(8)
      for (const w of list) checkTri(w, s)
    }
  })
  it('the dream scenes', () => {
    expect(DREAMS.length).toBeGreaterThanOrEqual(6)
    for (const d of DREAMS) checkTri(d, 'dream')
  })
  it('the summary says what was noted, in each language', () => {
    const p = { name: 'Riya', age: 9, place: 'Patna', brothers: 2, sisters: 1, siblings: 3, home: 'mummy and papa' }
    expect(AGENT.summary('en', p)).toBe("So: your name is Riya, you are 9 years old, you live in Patna, you have 2 brothers and 1 sister and at home there is mummy and papa. I've noted it all down!")
    expect(AGENT.summary('hi', { ...p, name: 'रिया', place: 'पटना', home: 'मम्मी और पापा' })).toBe('तो: तुम्हारा नाम रिया है, उम्र 9 साल, घर पटना में, 2 भाई और 1 बहन, और घर पर मम्मी और पापा। मैंने सब याद रख लिया!')
    expect(AGENT.summary('bn', { ...p, brothers: 0, sisters: 0 })).toContain('কোনো ভাইবোন নেই')
    expect(AGENT.summary('bn', { ...p, brothers: 0, sisters: 0 })).toContain('৯')
    expect(AGENT.summary('en', { name: null, age: null, place: null, brothers: null, sisters: null, siblings: null, home: null })).toBe("Let's begin!")
    for (const l of LANGS) expect(guessesGender(AGENT.summary(l, p), l), l).toBe(false)
    for (const l of LANGS) for (const f of [true, false]) expect(guessesGender(AGENT.friend(l, 'Aarav', f, '4', 'Patna'), l)).toBe(false)
  })
})

describe('dream scenes in test papers', () => {
  it('some papers set one question in a dream; the questions themselves stay the same', () => {
    let dreams = 0
    for (let no = 1; no <= 20; no++) {
      const p = makePaper(4, no).questions
      const leads = p.filter((q) => q.lead)
      expect(leads.length).toBeLessThanOrEqual(1)
      dreams += leads.length
      if (leads.length) expect(DREAMS).toContain(leads[0].lead)
    }
    expect(dreams).toBeGreaterThan(5)
    expect(dreams).toBeLessThan(20)
  })
})

// ---- the opening, with a pretend voice, ears and places -----------------------------------

const tri = (en: string, hi = en, bn = en): Tri => ({ en, hi, bn })
const LIGHT: McqQuestion = {
  id: 'light', kind: 'mcq', answer: 0,
  prompt: tri('Which of these gives us light?'),
  choices: [{ text: tri('Sun'), alt: [] }, { text: tri('Stone'), alt: [] }, { text: tri('Chair'), alt: [] }],
}

function rig(heard: (string | null)[], about: Partial<AboutOptions> = {}, lang: Lang = 'en') {
  const said: { text: string; who?: AcharyaId }[] = []
  const saved: Profile[] = []
  const voice: VoiceOut = { speak: async (text, _l, who) => void said.push({ text, who }), cancel() {}, unlock() {}, hasVoice: () => true, onSpeaking: () => () => {}, onWord: null }
  const ears: VoiceIn = {
    listen: async () => {
      const next = heard.shift()
      return next === undefined || next === null ? null : { alternatives: [next], text: next }
    },
    finish() {},
    abort() {},
    level: () => 0,
  }
  const runner = new ExamRunner({
    lang, mode: 'practice', speaker: voice, listener: ears, tapMode: false, keep: false, rng: () => 0,
    build: () => [LIGHT],
    about: {
      known: null,
      save: (p) => void saved.push(p),
      place: async (s) => {
        const p = matchPlace(s, PLACES)
        return p ? { place: p, learned: false } : null
      },
      ...about,
    },
  })
  const done = new Promise<void>((resolve) => runner.subscribe(() => runner.getState().closing && resolve()))
  return { runner, said, saved, lines: () => said.map((x) => x.text), done: () => done.then(() => new Promise((r) => setTimeout(r, 30))) }
}

describe('the opening', () => {
  it('a story, the details by voice, a fact about the town, a classmate, a summary; then the class and subject', async () => {
    const { runner, lines, saved, done } = rig(['my name is riya', 'nine', 'I live in Patna', 'no', 'I go to Sunrise Public School', 'two brothers and one sister', 'mummy papa and dadi', "my mother's name is Sunita", 'Rajesh', 'I like drawing', 'I want to be a pilot', 'class four', 'physics', '', 'sun', ''])
    runner.start()
    await done()
    const l = lines()
    expect(l[0]).toBe("Namaste! I'm Mahacharya.")
    expect(l[1]).toBe(AGENT.stories.en[0])
    expect(l[2]).toBe(AGENT.askName.en)
    expect(l).toContain('What a lovely name, Riya! How old are you?')
    expect(l).toContain('9! A wonderful age. And where is your home? Which town or village?')
    const placeLine = l.find((x) => x.startsWith('Patna! '))!
    expect(PLACES.find((p) => p.id === 'patna')!.facts.some((f) => placeLine.includes(f.en))).toBe(true)
    expect(l.some((x) => /also talks with us from Patna\. Do you know \w+\?$/.test(x))).toBe(true)
    expect(l).toContain(AGENT.friendNo.en)
    // A warm word for each answer, in front of the next question.
    expect(l).toContain(AGENT.askSchool.en)
    expect(l).toContain(AGENT.schoolOk('en', 'Sunrise Public School') + ' ' + AGENT.askSiblings.en)
    expect(l).toContain(AGENT.siblingsOk.en + ' ' + AGENT.askHome.en)
    expect(l).toContain(AGENT.homeOk.en + ' ' + AGENT.askMother.en)
    expect(l).toContain(AGENT.askFather.en)
    expect(l).toContain(AGENT.parentsOk.en + ' ' + AGENT.askLikes.en)
    const dream = AGENT.visit.find((q) => q.k === 'dream')!
    expect(l).toContain(AGENT.likesOk.en + ' ' + dream.en)
    expect(l).toContain(dream.ok.en + ' ' + "So: your name is Riya, you are 9 years old, you live in Patna, your school is Sunrise Public School, you have 2 brothers and 1 sister, at home there is mummy papa and dadi, your mother is Sunita and your father is Rajesh and you like drawing. I've noted it all down!")
    expect(saved[0]).toMatchObject({ name: 'Riya', age: 9, place: 'Patna', placeId: 'patna', school: 'Sunrise Public School', brothers: 2, sisters: 1, home: 'mummy papa and dadi', mother: 'Sunita', father: 'Rajesh', likes: 'drawing', more: [{ k: 'dream', said: 'I want to be a pilot' }], lang: 'en' })
    expect(l.indexOf(dream.ok.en + ' ' + "So: your name is Riya, you are 9 years old, you live in Patna, your school is Sunrise Public School, you have 2 brothers and 1 sister, at home there is mummy papa and dadi, your mother is Sunita and your father is Rajesh and you like drawing. I've noted it all down!")).toBeLessThan(l.indexOf(AGENT.askGrade.en))
    // The subject's Acharya opens with a fact to wonder at.
    const dev = l.find((x) => x.startsWith("Hello! I'm Dev Acharya. "))!
    expect(WONDERS.physics.some((w) => dev.includes(w.en))).toBe(true)
    expect(runner.getState().results[0].verdict).toBe('correct')
  }, 30000)

  const RIYA = { ...emptyProfile('en'), name: 'Riya', age: 9, place: 'Patna', placeId: 'patna', brothers: 0, sisters: 0, siblings: 0 }

  it('a child who comes back: welcomed by name, a new story, their school and three new things; then the class', async () => {
    const heard: number[] = []
    const { runner, lines, saved, done } = rig(['DAV School', 'a doctor', 'Pooja, we play', 'games period', 'class four', 'physics', '', 'sun', ''], { known: RIYA, story: 6, heard: (n) => void heard.push(n) })
    runner.start()
    await done()
    const l = lines()
    expect(l[1]).toBe('Welcome back, Riya! Last time you told me: you live in Patna and you have no brothers or sisters. Your journey goes on.')
    expect(l[2]).toBe(AGENT.stories.en[1]) // the 7th visit: round to the second story again
    expect(heard).toEqual([6])
    const ask = (k: string) => AGENT.visit.find((q) => q.k === k)!
    expect(l.slice(3, 9)).toEqual([
      AGENT.visitLead.en + ' ' + AGENT.askSchool.en,
      AGENT.schoolOk('en', 'DAV School') + ' ' + ask('dream').en,
      ask('dream').ok.en + ' ' + ask('friends').en,
      ask('friends').ok.en + ' ' + ask('class').en,
      ask('class').ok.en + ' ' + AGENT.visitDone.en,
      AGENT.askGrade.en,
    ])
    expect(l).not.toContain(AGENT.askName.en)
    expect(saved.at(-1)).toMatchObject({ name: 'Riya', age: 9, school: 'DAV School', more: [{ k: 'dream', said: 'a doctor' }, { k: 'friends', said: 'Pooja, we play' }, { k: 'class', said: 'games period' }] })
  }, 30000)

  it('what they told him before is not asked again while there is something new', async () => {
    const told = ['dream', 'friends', 'class', 'teacher'].map((k) => ({ k, said: 'x' }))
    const { runner, lines, done } = rig(["I don't know", null, null, 'Diwali', 'class four', 'physics', '', 'sun', ''], { known: { ...RIYA, school: 'DAV School', more: told } })
    runner.start()
    await done()
    const l = lines().join('\n')
    expect(l).not.toContain(AGENT.askSchool.en)
    for (const { k } of told) expect(l).not.toContain(AGENT.visit.find((q) => q.k === k)!.en)
    // "I don't know" and silence are fine: a kind word, and on.
    expect(l).toContain(AGENT.visitPass.en + ' ' + AGENT.visit.find((q) => q.k === 'tale')!.en)
    expect(l).toContain(AGENT.visit.find((q) => q.k === 'festival')!.ok.en)
  }, 30000)

  it('back within the same visit: a welcome only, then the class', async () => {
    const { runner, lines, saved, done } = rig(['class four', 'physics', '', 'sun', ''], { known: RIYA, same: true, story: 1 })
    runner.start()
    await done()
    expect(lines()[1]).toMatch(/^Welcome back, Riya!/)
    expect(lines()[2]).toBe(AGENT.askGrade.en)
    expect(saved).toHaveLength(0)
  }, 30000)

  it("a child who doesn't go to school is told that's all right, and isn't asked again", async () => {
    const { runner, lines, saved, done } = rig(['riya', 'nine', 'Patna', 'no', "I don't go to school", 'none', 'mummy', 'Sunita', 'Rajesh', 'drawing', 'a pilot', 'class four', 'physics', '', 'sun', ''])
    runner.start()
    await done()
    expect(lines()).toContain(AGENT.schoolNone.en + ' ' + AGENT.askSiblings.en)
    expect(lines()).toContain(AGENT.siblingsNone.en + ' ' + AGENT.askHome.en)
    expect(lines().some((x) => x.includes('your school is'))).toBe(false)
    expect(saved[0]).toMatchObject({ school: '' })
  }, 30000)

  it("silence never stops it; a place that couldn't be checked gets no facts and no classmate", async () => {
    const { runner, lines, saved, done } = rig([null, null, 'ten', 'Warisaliganj', ...Array(14).fill(null), 'class four', 'physics', '', 'sun', ''])
    runner.start()
    await done()
    expect(lines()).toContain(AGENT.noHear.en[0] + ' ' + AGENT.askName.en)
    expect(lines()).toContain(AGENT.placeUnsure.en)
    expect(lines().some((x) => /also talks with us/.test(x))).toBe(false)
    expect(lines().some((x) => x.includes('you live in'))).toBe(false)
    expect(saved[0]).toMatchObject({ name: null, age: 10, place: 'Warisaliganj', placeId: null, siblings: null, home: null })
    expect(runner.getState().results[0].verdict).toBe('correct')
  }, 30000)

  it('in Hindi, nothing guesses whether the child is a boy or a girl', async () => {
    const { runner, lines, done } = rig(['मेरा नाम रिया है', 'नौ', 'पटना', 'नहीं', 'मेरे स्कूल का नाम सरस्वती विद्या मंदिर है', 'एक भाई', 'मम्मी पापा', 'मेरी माँ का नाम सुनीता है', 'राजेश', 'मुझे चित्र बनाना अच्छा लगता है', 'डॉक्टर', 'कक्षा चार', 'भौतिकी', '', 'सूरज', ''], {}, 'hi')
    runner.start()
    await done()
    for (const x of lines()) expect(guessesGender(x, 'hi'), x).toBe(false)
    expect(lines()).toContain(AGENT.visit[0].ok.hi + ' ' + 'तो: तुम्हारा नाम रिया है, उम्र 9 साल, घर पटना में, स्कूल का नाम सरस्वती विद्या मंदिर, 1 भाई, घर पर मम्मी पापा, माँ का नाम सुनीता, पिताजी का नाम राजेश, और तुम्हें अच्छा लगता है: चित्र बनाना अच्छा लगता है। मैंने सब याद रख लिया!')
  }, 30000)
})

const SCRIPT: Record<Lang, RegExp> = { en: /[A-Za-z]/, hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ }
function checkTri(t: Tri, where: string) {
  for (const l of LANGS) {
    const s = t[l]
    expect(s, `${where}.${l}`).toBeTruthy()
    const letters = s.match(/\p{L}/gu) ?? []
    expect(letters.filter((c) => SCRIPT[l].test(c)).length / letters.length, `${where}.${l} script: ${s}`).toBeGreaterThan(0.8)
    expect(guessesGender(s, l), `${where}.${l} guesses gender: ${s}`).toBe(false)
    expect(s.length, `${where}.${l} too long: ${s}`).toBeLessThan(260)
    if (l === 'bn') expect(/[0-9]/.test(s), `${where}.bn has 0-9: ${s}`).toBe(false)
  }
}

describe('life questions during a test and a talk', () => {
  const qs = (n: number) => Array.from({ length: n }, (_, i) => ({ ...LIGHT, id: `light-${i}`, subject: (['biology', 'maths', 'chemistry', 'physics', 'gk'] as const)[i % 5] }))

  it('a test asks two, off the clock and never marked; the answers are kept, and the summary is never kept for others', async () => {
    const said: { text: string; who?: AcharyaId; keep?: (s: string) => boolean }[] = []
    const saved: Profile[] = []
    const heard: (string | null)[] = ['class four', 'sun', 'sun', 'sun', 'sun', 'sun', 'we have a cow and a mango tree', 'sun', 'sun', 'sun', 'sun', 'sun', 'my favourite food is khichdi', 'sun', 'sun', 'sun', 'sun', 'sun']
    const voice: VoiceOut = { speak: async (text, _l, who, keep) => void said.push({ text, who, keep }), cancel() {}, unlock() {}, hasVoice: () => true, onSpeaking: () => () => {}, onWord: null }
    const ears: VoiceIn = {
      listen: async () => {
        const next = heard.shift()
        return next === undefined || next === null ? null : { alternatives: [next], text: next }
      },
      finish() {}, abort() {}, level: () => 0,
    }
    const paper = qs(15)
    const runner = new ExamRunner({
      lang: 'en', mode: 'test', speaker: voice, listener: ears, tapMode: false, keep: false, rng: () => 0,
      test: { paper: (g) => ({ grade: g, no: 1, questions: paper }), questionMs: 40_000, totalMs: 360_000 },
      about: { known: { ...emptyProfile('en'), name: 'Riya' }, same: true, save: (p) => void saved.push(p), place: async () => null },
    })
    const done = new Promise<void>((resolve) => runner.subscribe(() => runner.getState().closing && resolve()))
    runner.start()
    await done
    const l = said.map((x) => x.text)
    const first = l.find((x) => x.includes(AGENT.life.biology[0].en))!
    const second = l.find((x) => x.includes(AGENT.life.biology[1].en))!
    expect(first).toBe(AGENT.lifeLead.en + ' ' + AGENT.life.biology[0].en)
    expect(said.find((x) => x.text === first)!.who).toBe('ananya')
    expect(second).toBeTruthy()
    expect(l.filter((x) => x === AGENT.lifeThanks.en)).toHaveLength(2)
    // Every question still answered and marked; the life answers are not results.
    expect(runner.getState().results).toHaveLength(15)
    expect(runner.getState().results.every((r) => r.verdict === 'correct')).toBe(true)
    expect(saved.at(-1)!.more).toEqual([
      { k: 'animals', said: 'we have a cow and a mango tree' },
      { k: 'outside', said: 'my favourite food is khichdi' },
    ])
  }, 30000)

  it('a talk asks one, before the 4th question, and not one the child answered before', async () => {
    const said: string[] = []
    const saved: Profile[] = []
    const heard: (string | null)[] = ['class four', 'biology', '', 'sun', '', 'sun', '', 'sun', '', 'my school is Kendriya Vidyalaya', 'sun', '', 'sun', '', '']
    const voice: VoiceOut = { speak: async (text) => void said.push(text), cancel() {}, unlock() {}, hasVoice: () => true, onSpeaking: () => () => {}, onWord: null }
    const ears: VoiceIn = {
      listen: async () => {
        const next = heard.shift()
        return next === undefined || next === null ? null : { alternatives: [next], text: next }
      },
      finish() {}, abort() {}, level: () => 0,
    }
    const runner = new ExamRunner({
      lang: 'en', mode: 'practice', speaker: voice, listener: ears, tapMode: false, keep: false, rng: () => 0,
      build: () => qs(5).map((q) => ({ ...q, subject: 'biology' as const })),
      about: { known: { ...emptyProfile('en'), name: 'Riya', more: [{ k: 'animals', said: 'a cat' }] }, same: true, save: (p) => void saved.push(p), place: async () => null },
    })
    const done = new Promise<void>((resolve) => runner.subscribe(() => runner.getState().closing && resolve()))
    runner.start()
    await done
    expect(said).toContain(AGENT.lifeLead.en + ' ' + AGENT.life.biology[1].en)
    expect(said.some((x) => x.includes(AGENT.life.biology[0].en))).toBe(false)
    expect(saved.at(-1)!.more.map((m) => m.k)).toEqual(['animals', 'outside'])
  }, 30000)
})
