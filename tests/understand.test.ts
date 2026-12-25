import { describe, it, expect, vi, afterEach } from 'vitest'
import { cleanUnderstood, emptyProfile, nameFits, siblingsMentioned, understandLocal, type Profile, type Understood } from '../src/lib/about'
import { jsonIn, parseAboutAsk } from '../api/_about'
import { POST as stt } from '../api/stt'
import { guessesGender } from '../api/_talk'
import { AGENT } from '../src/lib/i18n'
import { matchPlace } from '../src/lib/places'
import { PLACES } from '../src/content/places'
import { LANGS, type Lang, type McqQuestion, type Tri } from '../src/content/types'
import { ExamRunner, type AboutOptions, type VoiceIn, type VoiceOut } from '../src/lib/runner'

/**
 * Understanding the child (Mahacharya Ji, 21 Dec 2026): "I said two brothers, but I also have
 * a sister" must be taken in, not saved as the father's name; an answer that doesn't answer
 * the question is asked again; the chat model reads answers when it is there; the opening is
 * worded differently for different children; Sarvam hears Hindi and Bengali twice.
 */

describe('reading an answer by the rules', () => {
  const known = (p: Partial<Profile>) => ({ ...emptyProfile('hi'), ...p })

  it('brothers and sisters mentioned, and only those', () => {
    expect(siblingsMentioned('मेरे एक बहन भी है')).toEqual({ sisters: 1 })
    expect(siblingsMentioned('two brothers and one sister')).toEqual({ brothers: 2, sisters: 1 })
    expect(siblingsMentioned('मम्मी पापा')).toEqual({})
  })

  it('a name is 1 to 3 words and nothing else', () => {
    expect(nameFits('my name is riya')).toBe('Riya')
    expect(nameFits('मेरा नाम है रिया')).toBe('रिया')
    expect(nameFits('नहीं, उसके पहले देखिए मैं बोला था दो भाई है लेकिन मेरे एक बहन भी है')).toBeNull()
    expect(nameFits('दो भाई है')).toBeNull()
  })

  it("Mahacharya Ji's case: going back to brothers and sisters at the next question", () => {
    const u = understandLocal('father', 'नहीं, उसके पहले देखिए, मैं बोला था दो भाई है लेकिन मेरे एक बहन भी है', known({ brothers: 2, sisters: 0, siblings: 2 }))
    expect(u.answer).toBeNull()
    expect(u.fix).toEqual({ brothers: 2, sisters: 1, siblings: 3 })
    // "I also have a sister": the brothers stay as they were.
    expect(understandLocal('home', 'मम्मी पापा', known({ brothers: 2 })).fix).toEqual({})
    expect(understandLocal('mother', 'I also have a sister', known({ brothers: 2, sisters: 0 })).fix).toEqual({ brothers: 2, sisters: 1, siblings: 3 })
  })

  it('who lives at home may name brothers without it being a correction', () => {
    const u = understandLocal('home', 'mummy papa and my brother', known({ brothers: 1, sisters: 0 }))
    expect(u.fix).toEqual({})
    expect(u.answer).toEqual({ home: 'mummy papa and my brother' })
  })
})

describe("checking the chat model's reading", () => {
  it('keeps only sensible values', () => {
    expect(cleanUnderstood({ answer: 'Rajesh', fix: { brothers: 2, sisters: 1 } }, 'father')).toEqual({ answer: { father: 'Rajesh' }, fix: { brothers: 2, sisters: 1, siblings: 3 } })
    expect(cleanUnderstood({ answer: { brothers: 2, sisters: '1' }, fix: {} }, 'siblings')).toEqual({ answer: { brothers: 2, sisters: 1, siblings: 3 }, fix: {} })
    expect(cleanUnderstood({ answer: 'my brother is two years old', fix: { age: 99, hack: 'x', name: 'a b c d e' } }, 'father')).toEqual({ answer: null, fix: {} })
    expect(cleanUnderstood({ answer: 'Patna <script>', fix: {} }, 'place')).toEqual({ answer: { place: 'Patna script' }, fix: {} })
    expect(cleanUnderstood('nonsense', 'age')).toBeNull()
  })

  it('the request is checked, and the JSON is found in the reply', () => {
    expect(parseAboutAsk({ lang: 'hi', field: 'father', asked: 'और पिताजी का नाम?', said: 'राजेश', known: { brothers: 2, evil: 'x' } })).toEqual({ lang: 'hi', field: 'father', asked: 'और पिताजी का नाम?', said: 'राजेश', known: { brothers: 2 } })
    expect(parseAboutAsk({ lang: 'fr', field: 'father', said: 'x' })).toBeNull()
    expect(parseAboutAsk({ lang: 'hi', field: 'password', said: 'x' })).toBeNull()
    expect(jsonIn('<think>hmm</think>```json\n{"answer": "Riya", "fix": {}}\n```')).toEqual({ answer: 'Riya', fix: {} })
    expect(jsonIn('no json here')).toBeNull()
  })
})

// ---- the opening, with a pretend voice and ears --------------------------------------------

const tri = (en: string, hi = en, bn = en): Tri => ({ en, hi, bn })
const LIGHT: McqQuestion = {
  id: 'light', kind: 'mcq', answer: 0,
  prompt: tri('Which of these gives us light?'),
  choices: [{ text: tri('Sun'), alt: [] }, { text: tri('Stone'), alt: [] }, { text: tri('Chair'), alt: [] }],
}

function rig(heard: (string | null)[], about: Partial<AboutOptions> = {}, lang: Lang = 'en', rng = () => 0) {
  const said: string[] = []
  const saved: Profile[] = []
  const voice: VoiceOut = { speak: async (text) => void said.push(text), cancel() {}, unlock() {}, hasVoice: () => true, onSpeaking: () => () => {}, onWord: null }
  const ears: VoiceIn = {
    listen: async () => {
      const next = heard.shift()
      return next === undefined || next === null ? null : { alternatives: [next], text: next }
    },
    finish() {}, abort() {}, level: () => 0,
  }
  const runner = new ExamRunner({
    lang, mode: 'practice', speaker: voice, listener: ears, tapMode: false, keep: false, rng,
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
  return { runner, said, saved, done: () => done.then(() => new Promise((r) => setTimeout(r, 30))) }
}

describe('the opening understands the child', () => {
  it("in Hindi: a correction about brothers and sisters is taken in and said back, then the question comes again", async () => {
    const { runner, said, saved, done } = rig([
      'मेरा नाम रिया है', 'नौ', 'पटना', 'नहीं', 'डीएवी स्कूल',
      'दो भाई',
      'नहीं, उसके पहले देखिए, मैं बोला था दो भाई है लेकिन मेरे एक बहन भी है',
      'मम्मी पापा', 'सुनीता', 'राजेश', 'चित्र बनाना', 'डॉक्टर',
      'कक्षा चार', 'भौतिकी', '', 'सूरज', '',
    ], {}, 'hi')
    runner.start()
    await done()
    const noted = 'अच्छा, तो 2 भाई और 1 बहन। ठीक है, लिख लिया!'
    expect(said).toContain(noted + ' ' + AGENT.askHome.hi)
    expect(saved[0]).toMatchObject({ brothers: 2, sisters: 1, siblings: 3, home: 'मम्मी पापा', mother: 'सुनीता', father: 'राजेश' })
    for (const x of said) expect(guessesGender(x, 'hi'), x).toBe(false)
    // The correction has the child's details in it: never kept for other children.
    expect(runner.keepable(noted)).toBe(false)
  }, 30000)

  it('an answer that is not a name is asked again, kindly, once', async () => {
    const { runner, said, saved, done } = rig([
      'I want to play cricket with my friends after school today because it is sunday', 'Aman',
      'ten', 'Patna', 'no', 'DAV School', 'none', 'my parents', 'Sunita', 'Rajesh', 'cricket', 'a pilot',
      'class four', 'physics', '', 'sun', '',
    ])
    runner.start()
    await done()
    expect(said).toContain(AGENT.notCaught.en + ' ' + AGENT.askName.en)
    expect(saved[0]).toMatchObject({ name: 'Aman', age: 10, siblings: 0 })
  }, 30000)

  it("the chat model's reading is used when there is one, and its correction too", async () => {
    const asked: string[] = []
    const understand = async ({ field, said }: { field: string; said: string }): Promise<Understood | null> => {
      asked.push(field)
      if (field === 'place') return { answer: { place: 'Patna' }, fix: {} }
      if (field === 'likes' && said.includes('sister')) return { answer: null, fix: { sisters: 1, brothers: 2, siblings: 3 } }
      return null // the rules decide
    }
    const { runner, said, saved, done } = rig([
      'riya', 'nine', 'we stay near the big river in Patna city', 'no', 'DAV School', 'two brothers', 'mummy', 'Sunita', 'Rajesh',
      'oh wait I forgot my little sister', 'dancing', 'a pilot',
      'class four', 'physics', '', 'sun', '',
    ], { understand })
    runner.start()
    await done()
    expect(asked).toContain('place')
    expect(said.some((x) => x.startsWith('Patna! '))).toBe(true)
    expect(said).toContain('Oh, I see: you have 2 brothers and 1 sister. Got it! ' + AGENT.askLikes.en)
    expect(saved[0]).toMatchObject({ place: 'Patna', placeId: 'patna', brothers: 2, sisters: 1, likes: 'dancing' })
  }, 30000)

  it('other children hear the questions worded differently', async () => {
    const { runner, said, done } = rig([...Array(20).fill(null), 'class four', 'physics', '', 'sun', ''], {}, 'en', () => 0.99)
    runner.start()
    await done()
    expect(said).toContain(AGENT.askNameWays.en.at(-1)!)
    expect(said).not.toContain(AGENT.askName.en)
  }, 30000)
})

describe('the new lines', () => {
  it("never guess the child's gender, in any wording", () => {
    for (const lang of LANGS) {
      for (const k of ['askNameWays', 'askAgeWays', 'askPlaceWays', 'askSchoolWays', 'askSiblingsWays', 'askHomeWays', 'askMotherWays', 'askFatherWays', 'askLikesWays'] as const) {
        for (const l of AGENT[k][lang]) expect(guessesGender(l, lang), l).toBe(false)
      }
      for (const qs of Object.values(AGENT.life)) for (const q of qs) expect(guessesGender(q[lang], lang), q[lang]).toBe(false)
      expect(guessesGender(AGENT.noted(lang, { brothers: 2, sisters: 1 }), lang)).toBe(false)
      expect(guessesGender(AGENT.notCaught[lang], lang)).toBe(false)
      for (const q of AGENT.visit) for (const l of [q[lang], q.ok[lang]]) expect(guessesGender(l, lang), l).toBe(false)
    }
  })
})

describe('listening: Hindi and Bengali are heard twice', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
  const call = (lang: string) =>
    stt(new Request(`http://localhost:5173/api/stt?lang=${lang}&hints=[]`, { method: 'POST', headers: { origin: 'http://localhost:5173', 'content-type': 'audio/webm' }, body: new Uint8Array(400) }))

  it('codemix and transcribe for Hindi, both readings sent back; English once', async () => {
    vi.stubEnv('SARVAM_API_KEY', 'test-only-not-a-key')
    const modes: string[] = []
    vi.stubGlobal('fetch', async (_url: string, init: { body: FormData }) => {
      const mode = String(init.body.get('mode'))
      modes.push(mode)
      return new Response(JSON.stringify({ transcript: mode === 'codemix' ? 'मेरे दो brothers हैं' : 'मेरे दो ब्रदर्स हैं' }), { status: 200 })
    })
    const r = await call('hi')
    expect(modes.sort()).toEqual(['codemix', 'transcribe'])
    expect(await r.json()).toEqual({ transcript: 'मेरे दो brothers हैं', also: ['मेरे दो ब्रदर्स हैं'] })
    modes.length = 0
    await call('en')
    expect(modes).toEqual(['transcribe'])
  })

  it('one reading failing still gives the other', async () => {
    vi.stubEnv('SARVAM_API_KEY', 'test-only-not-a-key')
    vi.stubGlobal('fetch', async (_url: string, init: { body: FormData }) =>
      init.body.get('mode') === 'codemix' ? new Response('down', { status: 500 }) : new Response(JSON.stringify({ transcript: 'पटना' }), { status: 200 }),
    )
    expect(await (await call('hi')).json()).toEqual({ transcript: 'पटना', also: [] })
  })
})
