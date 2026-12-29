import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../api/place'
import { lookUp, lookUpAny, nameKey, sameName } from '../api/_gazetteer'
import { saidIn, soundsLike, spell } from '../api/_sounds'
import { findPlace, nearSplit, placeWords } from '../src/lib/places'
import { PLACES } from '../src/content/places'
import { AGENT } from '../src/lib/i18n'
import { splitSentences, Speaker, sexOf } from '../src/voice/speaker'
import { SarvamSpeaker, probeSarvam } from '../src/voice/cloud'
import { emptyProfile, type Profile } from '../src/lib/about'
import { ExamRunner, type AboutOptions, type RunnerOptions, type SavedTalk, type VoiceIn, type VoiceOut } from '../src/lib/runner'
import { LANGS, type Lang, type McqQuestion, type Tri } from '../src/content/types'
import type { AcharyaId } from '../src/content/acharyas'
import { guessesGender } from '../api/_talk'

/**
 * What Aryan found on 23 Dec 2026: a foreign woman's voice for every Acharya, a made-up city
 * with a classmate in it, and a talk that ran on in another window and began again.
 */

const later = (ms = 0) => new Promise((r) => setTimeout(r, ms))
const until = async (ok: () => boolean, ms = 8000) => {
  const t0 = Date.now()
  while (!ok()) {
    if (Date.now() - t0 > ms) throw new Error('waited too long')
    await later(5)
  }
}

describe("a device's own voices", () => {
  const speaker = (...voices: [string, string][]) => {
    vi.stubGlobal('window', { speechSynthesis: { getVoices: () => voices.map(([name, lang]) => ({ name, lang })), addEventListener() {}, cancel() {}, speak() {} } })
    return new Speaker()
  }
  const ALL: AcharyaId[] = ['mahacharya', 'tapan', 'dev', 'meera', 'ananya']
  afterEach(() => vi.unstubAllGlobals())

  it('Chrome on a Windows laptop: no British or American voice, and no woman speaks for a man', () => {
    const s = speaker(
      ['Microsoft Hazel - English (United Kingdom)', 'en-GB'], ['Microsoft George - English (United Kingdom)', 'en-GB'], ['Google US English', 'en-US'],
      ['Google UK English Female', 'en-GB'], ['Google UK English Male', 'en-GB'], ['Google हिन्दी', 'hi-IN'],
    )
    for (const l of LANGS) for (const who of ['mahacharya', 'tapan', 'dev'] as const) expect(s.voiceFor(l, who), `${l} ${who}`).toBeNull()
    // The Hindi voice is a woman's; she reads English with an Indian accent.
    for (const l of ['en', 'hi'] as const) for (const who of ['meera', 'ananya'] as const) expect(s.voiceFor(l, who)?.name).toBe('Google हिन्दी')
    expect(s.voiceFor('bn', 'meera')).toBeNull()
  })
  it('Edge: Indian men for the men, Indian women for the women, in all three languages', () => {
    const s = speaker(
      ['Microsoft Neerja Online (Natural) - English (India)', 'en-IN'], ['Microsoft Prabhat Online (Natural) - English (India)', 'en-IN'], ['Microsoft Aarav Online (Natural) - English (India)', 'en-IN'], ['Microsoft Aashi Online (Natural) - English (India)', 'en-IN'],
      ['Microsoft Swara Online (Natural) - Hindi (India)', 'hi-IN'], ['Microsoft Madhur Online (Natural) - Hindi (India)', 'hi-IN'],
      ['Microsoft Tanishaa Online (Natural) - Bengali (India)', 'bn-IN'], ['Microsoft Bashkar Online (Natural) - Bengali (India)', 'bn-IN'],
    )
    for (const l of LANGS)
      for (const who of ALL) {
        const v = s.voiceFor(l, who)!
        expect(v.lang).toMatch(/-IN$/)
        expect(sexOf(v.name), `${l} ${who} ${v.name}`).toBe(who === 'meera' || who === 'ananya' ? 'woman' : 'man')
      }
    expect(s.voiceFor('en', 'mahacharya')).not.toBe(s.voiceFor('en', 'tapan'))
    expect(s.voiceFor('en', 'meera')).not.toBe(s.voiceFor('en', 'ananya'))
  })
  it('one unnamed Indian voice (an Android phone): each Acharya still has their own pitch and pace, his the lowest and slowest', async () => {
    const said: { pitch: number; rate: number }[] = []
    vi.stubGlobal('window', { speechSynthesis: { getVoices: () => [{ name: 'English India', lang: 'en_IN' }], addEventListener() {}, cancel() {}, speak: (u: { pitch: number; rate: number; onend: () => void }) => (said.push({ pitch: u.pitch, rate: u.rate }), setTimeout(() => u.onend())) } })
    vi.stubGlobal('SpeechSynthesisUtterance', function () {})
    const s = new Speaker()
    for (const who of ALL) await s.speak('Hello.', 'en', who)
    expect(new Set(said.map((x) => `${x.pitch}/${x.rate}`)).size).toBe(5)
    expect(said[0].pitch).toBe(Math.min(...said.map((x) => x.pitch)))
    expect(said[0].rate).toBe(Math.min(...said.map((x) => x.rate)))
  })
})

describe('the Acharyas keep their own voices', () => {
  const audio = () =>
    vi.stubGlobal('AudioContext', function () {
      return {
        currentTime: 0, destination: {}, resume: async () => {},
        createAnalyser: () => ({ connect() {}, fftSize: 0 }),
        createBufferSource: () => {
          const n = { onended: null as null | (() => void), connect() {}, stop() {}, start: () => void setTimeout(() => n.onended?.()) }
          return n
        },
        decodeAudioData: async () => ({ duration: 0.01 }),
      }
    })
  const backup = () => {
    const said: [string, AcharyaId | undefined][] = []
    return { said, voice: { onSpeaking: () => () => {}, cancel() {}, progress: () => 1, speak: async (t: string, _l: Lang, who?: AcharyaId) => void said.push([t, who]) } as unknown as Speaker }
  }
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('a slow start of the server is asked again, not taken for "no voice"', async () => {
    let n = 0
    vi.stubGlobal('fetch', async () => {
      if (++n < 3) throw new Error('slow')
      return { ok: true, status: 200, json: async () => ({ sarvam: true, voice: 'tag' }) }
    })
    expect(await probeSarvam([50, 50, 50])).toBe('tag')
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => ({ sarvam: false }) }))
    expect(await probeSarvam([50])).toBeNull()
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('offline')))
    expect(await probeSarvam([50])).toBeUndefined()
  })
  it('one hiccup is asked again in the same voice; the backup knows who is speaking', async () => {
    audio()
    const b = backup()
    const urls: string[] = []
    let fails = 1
    vi.stubGlobal('fetch', async (u: string) => (urls.push(u), fails-- > 0 ? { ok: false, status: 502 } : { ok: true, arrayBuffer: async () => new ArrayBuffer(1) }))
    const s = new SarvamSpeaker('v', b.voice)
    await s.speak('Hello there.', 'en', 'meera')
    expect(b.said).toEqual([])
    expect(urls).toHaveLength(2)
    expect(urls.every((u) => u.includes('who=meera'))).toBe(true)
    fails = 99
    await s.speak('Hello again.', 'en', 'dev')
    expect(b.said).toEqual([['Hello again.', 'dev']])
  })
  it('after two failures the backup speaks for a while, then Sarvam is tried again', async () => {
    audio()
    const b = backup()
    let up = false
    let asked = 0
    vi.stubGlobal('fetch', async () => (asked++, up ? { ok: true, arrayBuffer: async () => new ArrayBuffer(1) } : { ok: false, status: 502 }))
    const s = new SarvamSpeaker('v', b.voice)
    await s.speak('One.', 'en')
    await s.speak('Two.', 'en')
    const before = asked
    await s.speak('Three.', 'en')
    expect(asked).toBe(before) // resting
    expect(b.said.map((x) => x[0])).toEqual(['One.', 'Two.', 'Three.'])
    up = true
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 31_000)
    await s.speak('Four.', 'en')
    expect(b.said).toHaveLength(3)
    vi.restoreAllMocks()
  })
})

describe('a place must exist', () => {
  const GEO = ['Nawāda', 'Bodh Gaya']
  const POST_OFFICES = ['Warisaliganj']
  let down = false
  beforeEach(() => {
    down = false
    vi.stubEnv('SARVAM_API_KEY', '')
    vi.stubGlobal('fetch', async (u: string) => {
      if (down) throw new Error('offline')
      const url = new URL(u)
      if (url.host.includes('open-meteo')) {
        const q = url.searchParams.get('name')!
        const world = !url.searchParams.get('countryCode')
        const all = [...GEO.map((name) => ({ name, country_code: 'IN' })), { name: 'Gothamada', country_code: 'IN' }, ...(world ? [{ name: 'London', country_code: 'GB', population: 8_900_000 }, { name: 'Gotham', country_code: 'GB', population: 1500 }] : [])]
        return new Response(JSON.stringify({ results: all.filter((g) => nameKey(g.name).startsWith(nameKey(q).slice(0, 4))) }))
      }
      const q = decodeURIComponent(url.pathname.split('/').pop()!)
      return new Response(JSON.stringify([{ PostOffice: POST_OFFICES.filter((n) => n.toLowerCase().includes(q.toLowerCase())).map((Name) => ({ Name, District: 'Nawada' })) }]))
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  it('real towns are found however they are spelled; made-up ones are not', async () => {
    for (const n of ['Nawada', 'navada', 'Bodhgaya', 'Warisaliganj', 'London']) expect((await lookUp(n)).found, n).toBe('yes')
    for (const n of ['Blimpur', 'Zorbatown', 'Gotham']) expect((await lookUp(n)).found, n).toBe('no')
    expect((await lookUpAny(['Blimpur', 'Nawada'])).found).toBe('yes')
    expect(sameName('Gothamada', 'Gotham')).toBe(false)
  })
  it('a town said in Hindi or Bengali letters is found by its sound, without the model; a made-up one is refused', async () => {
    for (const [n, name] of [['नवादा', 'Nawada'], ['নওয়াদা', 'Nawada'], ['वारिसलीगंज', 'Warisaliganj'], ['বরিসলিগঞ্জ', null], ['ब्लिमपुर', null], ['ব্লিমপুর', null], ['गोथम', null]] as const) expect(await lookUp(n), n).toEqual(name ? { found: 'yes', name } : { found: 'no' })
    down = true
    expect((await lookUp('ब्लिमपुर')).found).toBe('unknown')
  })
  it('names are spelled and compared by sound', () => {
    for (const [said, en] of [['हिसुआ', 'Hisua'], ['पकरीबरावां', 'Pakribarawan'], ['नलहाटी', 'Nalhati'], ['लखीसराय', 'Lakhisarai'], ['रक्सौल', 'Raxaul'], ['बेतिया', 'Bettiah'], ['लंदन', 'London'], ['पूर्णिया', 'Purnia'], ['বোলপুর', 'Bolpur'], ['কাটোয়া', 'Katwa'], ['আসানসোল', 'Asansol'], ['কৃষ্ণনগর', 'Krishnanagar']])
      expect(spell(said).some((x) => soundsLike(x, en)), `${said} ${spell(said)} ${en}`).toBe(true)
    for (const [said, en] of [['हिसुआ', 'Hisa'], ['ब्लिमपुर', 'Balimpur'], ['ब्लिमपुर', 'Balrampur'], ['गोथम', 'Gothamada'], ['গয়া', 'Goa']])
      expect(spell(said).some((x) => soundsLike(x, en)), `${said} ${en}`).toBe(false)
    expect(saidIn('मैं हिसुआ में रहता हूँ', ['Hisa'])).toBe(false)
    expect(saidIn('মা, আমি বোলপুরে থাকি', ['Bolpur'])).toBe(true)
    expect(saidIn('I live in Bodh Gaya', ['Bodh Gaya'])).toBe(true)
  })
  it('when the lists are down it says so, not "no such place"', async () => {
    down = true
    expect((await lookUp('Blimpur')).found).toBe('unknown')
  })
  it("the name is picked out of the child's sentence", () => {
    for (const [said, want] of [['I live in Blimpur', 'Blimpur'], ['my home is in Bodh Gaya', 'Bodh Gaya'], ['मैं ब्लिमपुर में रहता हूँ', 'ब्लिमपुर'], ['मेरा घर नवादा में है', 'नवादा'], ['আমি ব্লিমপুরে থাকি', 'ব্লিমপুর'], ['main nawada mein rehta hoon', 'Nawada'], ['আমি Blimpur-এ থাকি।', 'Blimpur'], ['আমি Patna-য় থাকি', 'Patna'], ['मैं Blimpur में रहती हूँ।', 'Blimpur']]) expect(placeWords(said)).toBe(want)
  })
  it('"Hisua, near Nawada" is Hisua; the city is used only when the first name is not found', async () => {
    for (const [said, own, near] of [['Hisua, near Nawada', 'Hisua', 'Nawada'], ['it is a small village near Patna', '', 'Patna'], ['हिसुआ, नवादा के पास', 'हिसुआ', 'नवादा'], ['hisua nawada ke paas', 'hisua', 'nawada'], ['ব্লিমপুর, পাটনার কাছে', 'ব্লিমপুর', 'পাটনার']]) expect(nearSplit(said), said).toEqual({ own, near })
    expect(nearSplit('I live in Nawada')).toBeNull()
    vi.stubGlobal('fetch', async (_u: string, o: { body: string }) => {
      const { name } = JSON.parse(o.body)
      return new Response(JSON.stringify(name === 'Hisua' ? { found: 'yes', place: { id: 'hisua', name: { en: 'Hisua', hi: 'हिसुआ', bn: 'হিসুয়া' }, state: null, alt: [], facts: [] } } : { found: 'no', place: null }))
    })
    expect((await findPlace('Hisua, near Nawada', 'en'))?.place?.id).toBe('hisua')
    expect((await findPlace('Blimpur, near Patna', 'en'))?.place?.id).toBe('patna')
    expect(await findPlace('Blimpur', 'en')).toEqual({ place: null })
  })
  it('facts are told only about our own 50 towns: any other real one is only said back', async () => {
    const tri = (en: string, hi: string, bn: string) => ({ en, hi, bn })
    // A server that still sends facts (an old deployment, or a row kept before): they are dropped here too.
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ found: 'yes', place: { id: 'rajgarh', name: tri('Rajgarh', 'राजगढ़', 'রাজগড়'), state: null, alt: [], facts: [tri('It has a big river.', 'यहाँ एक बड़ी नदी है।', 'এখানে একটি বড় নদী আছে।')] } })))
    for (let i = 0; i < 2; i++) expect((await findPlace('Rajgarh', 'en'))?.place, `child ${i + 1}`).toMatchObject({ id: 'rajgarh', facts: [] })
    expect(PLACES).toHaveLength(50)
    for (const p of PLACES) expect((await findPlace(p.name.en, 'en'))?.place?.facts.length, p.id).toBeGreaterThan(0)
  })
  it('rows learned before that rule still hold facts the model wrote: they are never told', async () => {
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'test-only-not-a-key')
    vi.resetModules()
    const fresh = await import('../src/lib/places')
    const row = { id: 'rajgarh', name: { en: 'Rajgarh', hi: 'राजगढ़', bn: 'রাজগড়' }, state: null, alt: [], facts: [{ en: 'It has a big river.', hi: 'यहाँ एक बड़ी नदी है।', bn: 'এখানে একটি বড় নদী আছে।' }] }
    vi.stubGlobal('fetch', async (u: string) => new Response(JSON.stringify(String(u).includes('/rest/v1/places') ? [row] : { found: 'yes', place: { ...row, facts: [] } })))
    expect(await fresh.learnedPlaces()).toEqual([{ ...row, facts: [] }])
    expect(await fresh.findPlace('मैं राजगढ़ में रहता हूँ', 'hi')).toEqual({ place: { ...row, facts: [] }, learned: false })
    vi.resetModules()
  })
  const ask = async (body: object) => (await POST(new Request('http://localhost:5173/api/place', { method: 'POST', headers: { origin: 'http://localhost:5173', 'content-type': 'application/json' }, body: JSON.stringify(body) }))).json()
  it("the model's word is not enough: a town it describes but no list has is refused", async () => {
    vi.stubEnv('SARVAM_API_KEY', 'test-only-not-a-key')
    const lists = globalThis.fetch
    const tri = (en: string, hi: string, bn: string) => ({ en, hi, bn })
    const says = (place: unknown) => vi.stubGlobal('fetch', async (u: string) => (String(u).includes('sarvam') ? new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(place) } }] })) : lists(u)))
    const facts = [tri('It has a big river.', 'यहाँ एक बड़ी नदी है।', 'এখানে একটি বড় নদী আছে।')]
    says({ place: tri('Blimpur', 'ब्लिमपुर', 'ব্লিমপুর'), alt: [], facts })
    expect(await ask({ said: 'I live in Blimpur', lang: 'en', name: 'Blimpur' })).toEqual({ found: 'no', place: null })
    says({ place: tri('Warisaliganj', 'वारिसलीगंज', 'ওয়ারিসলিগঞ্জ'), alt: [], facts })
    expect(await ask({ said: 'मैं वारिसलीगंज में रहता हूँ', lang: 'hi', name: 'वारिसलीगंज' })).toMatchObject({ found: 'yes', place: { id: 'warisaliganj', facts: [] } })
    // It turned a made-up name into a real town that looks a little like it: refused too.
    says({ place: tri('Nawada', 'नवादा', 'নওয়াদা'), alt: [], facts })
    expect(await ask({ said: 'मैं ब्लिमपुर में रहता हूँ', lang: 'hi', name: 'ब्लिमपुर' })).toEqual({ found: 'no', place: null })
    // It repeats the made-up name with a real town among its "other spellings", or the other way round (seen live, 23 Dec 2026).
    for (const [en, alt] of [['Blimpur', ['nawada', 'bodh gaya']], ['Nawada', ['blimpur']]] as const) {
      says({ place: tri(en, 'ब्लिमपुर', 'ব্লিমপুর'), alt, facts })
      expect(await ask({ said: 'मैं ब्लिमपुर में रहता हूँ', lang: 'hi', name: 'ब्लिमपुर' }), en).toEqual({ found: 'no', place: null })
      expect(await ask({ said: 'I live in Blimpur', lang: 'en', name: 'Blimpur' }), en).toEqual({ found: 'no', place: null })
    }
    // A real small town, and the model names another one.
    says({ place: tri('Nawada', 'नवादा', 'নওয়াদা'), alt: ['warisaliganj'], facts })
    expect(await ask({ said: 'मैं वारिसलीगंज में रहता हूँ', lang: 'hi', name: 'वारिसलीगंज' })).toMatchObject({ found: 'yes', place: { name: { en: 'Warisaliganj' }, facts: [] } })
    // It knows nothing about a real small town: still a real town.
    says({ place: null })
    expect(await ask({ said: 'मैं वारिसलीगंज में रहता हूँ', lang: 'hi', name: 'वारिसलीगंज' })).toMatchObject({ found: 'yes', place: { name: { en: 'Warisaliganj', hi: 'वारिसलीगंज' }, facts: [] } })
    expect(await ask({ said: 'मुझे आम पसंद है', lang: 'hi', name: 'आम पसंद' })).toEqual({ found: 'no', place: null })
  })
  it('without a Sarvam key it still knows what is real', async () => {
    expect(await ask({ said: 'Warisaliganj', lang: 'en', name: 'Warisaliganj' })).toMatchObject({ found: 'yes', place: { name: { en: 'Warisaliganj' }, facts: [] } })
    expect(await ask({ said: 'Blimpur', lang: 'en', name: 'Blimpur' })).toEqual({ found: 'no', place: null })
  })
})

// ---- the talk, with a voice that takes time, so it can be interrupted --------------------

const tri = (en: string): Tri => ({ en, hi: en, bn: en })
const Q = (id: string): McqQuestion => ({ id, kind: 'mcq', answer: 0, prompt: tri(`Question ${id}?`), choices: [{ text: tri('Sun'), alt: [] }, { text: tri('Stone'), alt: [] }, { text: tri('Chair'), alt: [] }] })

/** Lines are "said" until `next()`, unless `quick`; the child answers from `heard`, and waits when it runs out. */
function rig(heard: string[], o: { about?: Partial<AboutOptions>; opts?: Partial<RunnerOptions> } = {}) {
  const lines: string[] = []
  const saved: Profile[] = []
  let speaking = false
  let tell = (_v: boolean) => {}
  let stop: (() => void) | null = null
  const hold = { on: null as null | ((line: string) => boolean), progress: 0 }
  const voice: VoiceOut = {
    speak: (text) =>
      new Promise((ok) => {
        lines.push(text)
        speaking = true
        tell(true)
        const end = () => {
          speaking = false
          stop = null
          tell(false)
          ok()
        }
        if (hold.on?.(text)) stop = end
        else setTimeout(end)
      }),
    cancel: () => stop?.(),
    unlock() {}, hasVoice: () => true, onWord: null,
    onSpeaking: (fn) => ((tell = fn), () => {}),
    progress: () => hold.progress,
  }
  let drop: (() => void) | null = null
  const ears: VoiceIn = {
    listen: () => (heard.length ? Promise.resolve({ alternatives: [heard[0]], text: heard.shift()! }) : new Promise((ok) => (drop = () => ok(null)))),
    finish() {}, abort: () => drop?.(), level: () => 0,
  }
  const make = (extra: Partial<RunnerOptions> = {}, about: Partial<AboutOptions> = {}) =>
    new ExamRunner({
      lang: 'en', mode: 'practice', speaker: voice, listener: ears, tapMode: false, keep: false, rng: () => 0, carryAfterMs: 0,
      build: () => [Q('one'), Q('two')],
      about: {
        known: null, save: (p) => void saved.push({ ...p }),
        place: async (s) => {
          const p = PLACES.find((x) => s.includes(x.name.en))
          return p ? { place: p, learned: false } : { place: null }
        },
        ...o.about, ...about,
      },
      ...o.opts, ...extra,
    })
  const runner = make()
  return { runner, make, lines, saved, heard, hold, stop: () => stop?.(), speaking: () => speaking, listening: (r = runner) => until(() => r.getState().phase === 'listening' && !heard.length && !!drop) }
}

describe('a city that does not exist', () => {
  it('is asked about once more, then left: no facts, no classmate "from" there, not in the summary', async () => {
    const { runner, lines, saved } = rig(['riya', 'nine', 'I live in Blimpur', 'Blimpur', 'DAV School', 'none', 'mummy', 'Sunita', 'Rajesh', 'drawing', 'a pilot'])
    runner.start()
    await until(() => saved.length > 0 && lines.includes(AGENT.askGrade.en))
    expect(lines).toContain(AGENT.placeNotFound('en', 'Blimpur'))
    expect(lines).toContain(AGENT.placeGiveUp.en)
    expect(lines.some((x) => /also talks with us|you live in/.test(x))).toBe(false)
    expect(saved[0]).toMatchObject({ name: 'Riya', place: 'Blimpur', placeId: null })
    runner.exit()
  })
  it('a second, real answer is taken', async () => {
    const { runner, lines, saved } = rig(['riya', 'nine', 'Blimpur', 'it is near Patna', 'no', 'DAV School', 'none', 'mummy', 'Sunita', 'Rajesh', 'drawing', 'a pilot'])
    runner.start()
    await until(() => saved.length > 0)
    expect(lines.some((x) => /also talks with us from Patna/.test(x))).toBe(true)
    expect(saved[0]).toMatchObject({ place: 'Patna', placeId: 'patna' })
    runner.exit()
  })
  it('an old profile with a place nobody found is not told "you live in" it', async () => {
    const { runner, lines } = rig([], { about: { known: { ...emptyProfile('en'), name: 'Riya', place: 'Blimpur' } } })
    runner.start()
    await until(() => lines.length >= 2)
    expect(lines[1]).toBe(AGENT.welcomeName('en', 'Riya'))
    runner.exit()
  })
  it('the new lines fit every child and every language', () => {
    for (const l of LANGS) for (const x of [AGENT.placeNotFound(l, 'X'), AGENT.placeReal(l, 'X'), AGENT.placeGiveUp[l], AGENT.placeUnsure[l], AGENT.carryOn(l), AGENT.carryOn(l, 'X')]) expect(guessesGender(x, l), x).toBe(false)
  })
})

describe('looking away and coming back', () => {
  const times = (lines: string[], x: string) => lines.filter((l) => l === x).length

  it('stops at once, and goes on with the same question: no story, no name again', async () => {
    const t = rig(['riya', 'nine'])
    t.runner.start()
    await t.listening() // asked: which town or village?
    const place = t.lines.at(-1)!
    expect(place).toContain(AGENT.askPlace.en)
    t.runner.away()
    expect(t.runner.getState().phase).toBe('paused')
    const n = t.lines.length
    await later(400)
    expect(t.lines).toHaveLength(n) // nothing goes on while the child is away
    t.runner.back()
    await t.listening()
    expect(t.lines.slice(n)).toEqual([AGENT.carryOn('en'), AGENT.askPlace.en])
    expect(times(t.lines, AGENT.stories.en[0])).toBe(1)
    expect(times(t.lines, AGENT.askName.en)).toBe(1)
    t.runner.exit()
  })
  it('a glance elsewhere: straight on with the question only, without what was heard before it', async () => {
    const t = rig(['riya', 'nine'], { opts: { carryAfterMs: 15_000 } })
    t.runner.start()
    await t.listening()
    const n = t.lines.length
    for (let i = 0; i < 2; i++) {
      t.runner.away()
      t.runner.back()
      await t.listening()
    }
    expect(t.lines.slice(n)).toEqual([AGENT.askPlace.en, AGENT.askPlace.en])
    t.runner.exit()
  })
  it('a line cut in the middle goes on from the part that was cut, not from its beginning', async () => {
    const t = rig(['riya', 'nine'], { opts: { carryAfterMs: 15_000 } })
    const both = AGENT.ageOk('en', '9') + ' ' + AGENT.askPlace.en
    t.hold.on = (x) => x === both
    t.hold.progress = 0.6 // the word about their age has been said
    t.runner.start()
    await until(() => t.lines.includes(both))
    t.runner.away()
    t.hold.on = null
    t.runner.back()
    await t.listening()
    expect(t.lines.at(-1)).toBe(AGENT.askPlace.en)
    expect(times(t.lines, both)).toBe(1)
    t.runner.exit()
  })
  it('the X in the middle of the questions, and talking again: the same question, no greeting', async () => {
    const t = rig(['class four', 'gk', 'fine'], { about: { known: { ...emptyProfile('en'), name: 'Riya' }, same: true } })
    t.runner.start()
    await until(() => t.lines.some((x) => x.includes('Question one?')) && t.runner.getState().phase === 'listening', 15000)
    const kept = JSON.parse(JSON.stringify(t.runner.snapshot())) as SavedTalk
    t.runner.exit()
    const n = t.lines.length
    const again = t.make({ from: kept })
    again.resume()
    await until(() => again.getState().phase === 'listening')
    expect(t.lines.slice(n)).toEqual([AGENT.carryOn('en'), 'Question one?'])
    again.exit()
  }, 20000)
  it('a story cut half-way goes on from the same sentence', async () => {
    const t = rig([])
    t.hold.on = (x) => x === AGENT.stories.en[0]
    t.hold.progress = 0.5
    t.runner.start()
    await until(() => t.lines.includes(AGENT.stories.en[0]))
    t.runner.away()
    t.hold.on = null
    t.runner.back()
    await t.listening()
    const rest = t.lines[t.lines.indexOf(AGENT.carryOn('en')) + 1]
    expect(AGENT.stories.en[0].endsWith(rest)).toBe(true)
    expect(rest.length).toBeLessThan(AGENT.stories.en[0].length)
    expect(splitSentences(AGENT.stories.en[0])).toEqual(expect.arrayContaining(splitSentences(rest))) // the same pieces, so nothing is bought again
    t.runner.exit()
  })
  it('the tap that brings the child back does not cut the question short; without a focus event the big button goes on', async () => {
    const t = rig(['riya'])
    t.runner.start()
    await t.listening()
    t.runner.away()
    t.runner.back()
    t.runner.talk()
    expect(t.runner.getState().phase).not.toBe('paused')
    await t.listening()
    t.runner.away()
    await later(720)
    t.runner.talk()
    expect(t.runner.getState().phase).not.toBe('paused')
    t.runner.exit()
  })
  it('pressing X and starting again goes on from the next question, by name', async () => {
    const t = rig(['riya', 'nine'])
    t.runner.start()
    await t.listening()
    const left = t.runner.snapshot()!
    expect(left.opening).toMatchObject({ step: 'place', profile: { name: 'Riya', age: 9 } })
    t.runner.exit()
    const n = t.lines.length
    const again = t.make({}, { draft: JSON.parse(JSON.stringify(left.opening)) })
    again.start()
    await t.listening(again)
    expect(t.lines.slice(n)).toEqual([AGENT.hello.en, AGENT.carryOn('en', 'Riya'), AGENT.askPlace.en])
    again.exit()
  })
  it("a returning child's questions go on after a pause and after the X, not from the story", async () => {
    const known = { ...emptyProfile('en'), name: 'Riya', school: 'DAV School' }
    const t = rig(['a pilot'], { about: { known, story: 2 } })
    t.runner.start()
    await t.listening()
    const asked = AGENT.visit[1].en
    expect(t.lines.at(-1)).toBe(AGENT.visit[0].ok.en + ' ' + asked)
    let n = t.lines.length
    t.runner.away()
    t.runner.back()
    await t.listening()
    expect(t.lines.slice(n)).toEqual([AGENT.carryOn('en'), asked])
    const left = JSON.parse(JSON.stringify(t.runner.snapshot()!.opening))
    expect(left).toMatchObject({ step: 'asks', again: true, story: 2, asks: ['friends', 'class'] })
    t.runner.exit()
    n = t.lines.length
    const again = t.make({}, { draft: left })
    again.start()
    await t.listening(again)
    expect(t.lines.slice(n)).toEqual([AGENT.hello.en, AGENT.carryOn('en', 'Riya'), asked])
    again.exit()
  })
  it('an opening left before this version (its step kept as a number) goes on from the same question', async () => {
    const t = rig([])
    const old = { step: 5, storyAt: 0, town: 'Patna', friend: null, profile: { ...emptyProfile('en'), name: 'Riya', age: 9 } }
    const again = t.make({}, { draft: old })
    again.start()
    await t.listening(again)
    expect(t.lines).toEqual([AGENT.hello.en, AGENT.carryOn('en', 'Riya'), AGENT.askSiblings.en])
    again.exit()
  })
  it('no touch cuts an Acharya short: they finish the line, and the touch is not kept for later', async () => {
    const t = rig([])
    const story = AGENT.stories.en[0]
    t.hold.on = (x) => x === story
    t.runner.start()
    await until(() => t.lines.includes(story))
    for (const touch of [() => t.runner.talk(), () => t.runner.skip(), () => t.runner.repeat(), () => t.runner.tap(0), () => t.runner.type('hello')]) touch()
    await later(30)
    expect(t.speaking()).toBe(true)
    expect(t.lines.at(-1)).toBe(story)
    t.stop()
    await t.listening()
    expect(t.lines.at(-1)).toBe(AGENT.askName.en)
    expect(times(t.lines, story)).toBe(1)
    // On the child's own turn the buttons work.
    t.runner.skip()
    await until(() => t.lines.at(-1) !== AGENT.askName.en)
    t.runner.exit()
  })
  it('a tap just as the turn opens does not turn the microphone off; a later one does', async () => {
    const t = rig([])
    t.runner.start()
    await t.listening()
    t.runner.talk()
    expect(t.runner.getState().phase).toBe('listening')
    await later(620)
    t.runner.talk()
    expect(t.runner.getState().phase).toBe('paused')
    t.runner.exit()
  })
  it('the classmate from the same town is the same child after a pause and after a reload', async () => {
    const t = rig(['riya', 'nine', 'Patna'])
    t.runner.start()
    await until(() => t.lines.some((x) => /also talks with us/.test(x)))
    await t.listening()
    const asked = t.lines.at(-1)!
    t.runner.away()
    t.runner.back()
    await t.listening()
    expect(t.lines.at(-1)).toBe(asked)
    const kept = JSON.parse(JSON.stringify(t.runner.snapshot())) as SavedTalk
    t.runner.exit()
    const again = t.make({ from: kept })
    again.talk()
    await t.listening(again)
    expect(t.lines.at(-1)).toBe(asked)
    again.exit()
  })
  it('a reload in the middle of the questions opens paused at the same one, with the answers so far', async () => {
    const t = rig(['class four', 'gk', 'fine', 'sun', 'nice'], { about: { known: { ...emptyProfile('en'), name: 'Riya' }, same: true } })
    t.runner.start()
    await until(() => t.runner.getState().index === 1 && t.runner.getState().phase === 'listening', 15000)
    const kept = JSON.parse(JSON.stringify(t.runner.snapshot())) as SavedTalk
    t.runner.exit()
    const n = t.lines.length
    const again = t.make({ from: kept })
    expect(again.getState()).toMatchObject({ phase: 'paused', index: 1, grade: 4, subject: 'gk' })
    expect(again.getState().results).toHaveLength(1)
    expect(t.lines).toHaveLength(n) // silent until the child taps
    again.talk()
    await until(() => again.getState().phase === 'listening')
    expect(t.lines[n]).toBe(AGENT.carryOn('en'))
    expect(t.lines[n + 1]).toContain('Question two?')
    again.exit()
  }, 20000)
  it("in a test, time away on the child's own turn still counts, up to that question's time", async () => {
    const t = rig(['class four'], { about: { known: { ...emptyProfile('en'), name: 'Riya' }, same: true }, opts: { mode: 'test', test: { paper: (g) => ({ grade: g, no: 1, questions: [{ ...Q('one'), subject: 'gk' }, { ...Q('two'), subject: 'gk' }] }), questionMs: 40_000, totalMs: 360_000 } } })
    t.runner.start()
    await until(() => t.runner.getState().clock?.since != null, 15000)
    const now = performance.now()
    t.runner.away()
    await later()
    const spy = vi.spyOn(performance, 'now').mockReturnValue(now + 10_000)
    t.runner.back()
    spy.mockRestore()
    const c = t.runner.getState().clock!
    expect(c.question).toBeGreaterThan(29_000)
    expect(c.question).toBeLessThan(30_100)
    expect(c.total).toBeLessThan(350_100)
    t.runner.exit()
  }, 20000)
})
