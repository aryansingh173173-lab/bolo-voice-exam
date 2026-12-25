import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GET, audiosOf, keptLine } from '../api/tts'
import { STAND_IN, speakerFor } from '../api/_lib'
import { matchPlace } from '../src/lib/places'
import { PLACES } from '../src/content/places'
import { AGENT } from '../src/lib/i18n'
import type { McqQuestion, Tri } from '../src/content/types'
import { ExamRunner, type VoiceIn, type VoiceOut } from '../src/lib/runner'

// What Mahacharya Ji says is bought from Sarvam once and then reused (api/tts.ts); only
// the child's own sentences (their name, the chat model's words to them) are never kept.

const b64 = (s: string) => btoa(s)
const ask = (text: string, extra = '') =>
  new Request(`http://localhost:5173/api/tts?lang=en&v=t&text=${encodeURIComponent(text)}${extra}`, { headers: { origin: 'http://localhost:5173' } })

describe('each sentence is bought from Sarvam once', () => {
  let sarvam: ReturnType<typeof vi.fn>
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}) // "Runtime Cache unavailable… in-memory" outside Vercel
    vi.stubEnv('SARVAM_API_KEY', 'test-only-not-a-key')
    sarvam = vi.fn(async () => new Response(JSON.stringify({ audios: [b64('ID3-one'), b64('-two')] }), { status: 200 }))
    vi.stubGlobal('fetch', sarvam)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('the second time, it comes from the cache and Sarvam is not asked', async () => {
    const first = await GET(ask('Let us begin, said the test.'))
    expect(first.headers.get('x-voice')).toBe('new')
    expect(first.headers.get('cache-control')).toContain('s-maxage=31536000')
    expect(new TextDecoder().decode(await first.arrayBuffer())).toBe('ID3-one-two')
    await new Promise((r) => setTimeout(r, 0)) // kept after the reply has gone
    const again = await GET(ask('Let us begin, said the test.'))
    expect(again.headers.get('x-voice')).toBe('kept')
    expect(new TextDecoder().decode(await again.arrayBuffer())).toBe('ID3-one-two')
    expect(sarvam).toHaveBeenCalledTimes(1)
  })

  it("a child's own sentence is never kept: not by the cache, the CDN or the browser", async () => {
    const r = await GET(ask('What a lovely name, Zoya!', '&own=1'))
    expect(r.headers.get('x-voice')).toBe('own')
    expect(r.headers.get('cache-control')).toBe('private, no-store')
    await new Promise((r) => setTimeout(r, 0))
    expect(await keptLine('en', 'mahacharya', 'What a lovely name, Zoya!').get()).toBeNull()
    await GET(ask('What a lovely name, Zoya!', '&own=1'))
    expect(sarvam).toHaveBeenCalledTimes(2)
  })

  it('a stand-in voice is not kept, so the Acharya’s own voice is bought once it works again', async () => {
    const spoke: { speaker: string; temperature?: number }[] = []
    sarvam.mockImplementation(async (_: string, o: { body: string }) => {
      const asked = JSON.parse(o.body)
      spoke.push(asked)
      return asked.speaker === speakerFor('en', 'tapan') ? new Response('no such voice', { status: 400 }) : new Response(JSON.stringify({ audios: [b64('ID3')] }))
    })
    const r = await GET(ask('Hello from Tapan, said the test.', '&who=tapan'))
    expect(r.headers.get('x-voice')).toBe('new')
    // His own voice twice (the second time without the steadiness setting), then another man's.
    expect(spoke.map((x) => x.speaker)).toEqual([speakerFor('en', 'tapan'), speakerFor('en', 'tapan'), speakerFor('en', STAND_IN.tapan)])
    expect(spoke.map((x) => x.temperature)).toEqual([0.4, undefined, undefined])
    await new Promise((r) => setTimeout(r, 0))
    expect(await keptLine('en', 'tapan', 'Hello from Tapan, said the test.').get()).toBeNull()
  })

  it('asks Sarvam for each Acharya’s own voice, in the calm way they all speak', async () => {
    const said = async (who: string, lang: string) => {
      await GET(new Request(`http://localhost:5173/api/tts?lang=${lang}&who=${who}&v=t&text=Calm`, { headers: { origin: 'http://localhost:5173' } }))
      return JSON.parse((sarvam.mock.lastCall as [string, { body: string }])[1].body)
    }
    expect(await said('meera', 'hi')).toMatchObject({ language_code: 'hi-IN', speaker: 'suhani', pace: 1, temperature: 0.4 })
    expect(await said('dev', 'hi')).toMatchObject({ language_code: 'hi-IN', speaker: 'ashutosh', temperature: 0.4 })
    expect(await said('dev', 'bn')).toMatchObject({ language_code: 'bn-IN', speaker: 'rehan', temperature: 0.4 })
    expect(await said('mahacharya', 'hi')).toMatchObject({ speaker: 'shubh', pace: 0.84, temperature: 0.4 })
  })

  it('the same words in another voice or language are separate sentences', async () => {
    await GET(ask('Shared words.'))
    await new Promise((r) => setTimeout(r, 0))
    expect(await keptLine('en', 'mahacharya', 'Shared words.').get()).not.toBeNull()
    expect(await keptLine('en', 'tapan', 'Shared words.').get()).toBeNull()
    expect(await keptLine('hi', 'mahacharya', 'Shared words.').get()).toBeNull()
  })

  it('only base64 MP3 pieces are taken from Sarvam or the cache', () => {
    expect(audiosOf(['SUQz', 'AAA='])).toEqual(['SUQz', 'AAA='])
    expect(audiosOf([])).toBeNull()
    expect(audiosOf('SUQz')).toBeNull()
    expect(audiosOf(['SUQz', 5])).toBeNull()
    expect(audiosOf(['<script>'])).toBeNull()
  })
})

const tri = (en: string): Tri => ({ en, hi: en, bn: en })
const LIGHT: McqQuestion = {
  id: 'light', kind: 'mcq', answer: 0,
  prompt: tri('Which of these gives us light?'),
  choices: [{ text: tri('Sun'), alt: [] }, { text: tri('Stone'), alt: [] }, { text: tri('Chair'), alt: [] }],
}

function rig(heard: (string | null)[], chat?: () => Promise<string | null>) {
  const said: { text: string; keep: boolean }[] = []
  const voice: VoiceOut = { speak: async (text, _l, _w, keep) => void said.push({ text, keep: keep ? keep(text) : true }), cancel() {}, unlock() {}, hasVoice: () => true, onSpeaking: () => () => {}, onWord: null }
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
    lang: 'en', mode: 'practice', speaker: voice, listener: ears, tapMode: false, keep: false, rng: () => 0,
    build: () => [LIGHT],
    chat: chat ? async () => chat() : undefined,
    about: {
      known: null,
      save: () => {},
      place: async (s) => {
        const p = matchPlace(s, PLACES)
        return p ? { place: p, learned: false } : null
      },
    },
  })
  const done = new Promise<void>((resolve) => runner.subscribe(() => runner.getState().closing && resolve()))
  return { runner, said, done: () => done.then(() => new Promise((r) => setTimeout(r, 30))) }
}

describe('which sentences are kept for every child', () => {
  it('the story, the questions and the town facts are kept; lines with the child’s name are not', async () => {
    const { runner, said, done } = rig(['my name is riya', 'nine', 'I live in Patna', 'no', 'DAV School', 'two brothers', 'mummy papa', 'Sunita', 'Rajesh', 'drawing', 'a pilot', 'class four', 'physics', '', 'sun', ''])
    runner.start()
    await done()
    const keep = (t: string) => said.find((x) => x.text === t)?.keep
    expect(keep(AGENT.stories.en[0])).toBe(true)
    expect(keep(AGENT.askName.en)).toBe(true)
    expect(keep('What a lovely name, Riya! How old are you?')).toBe(false)
    expect(said.find((x) => x.text.includes('So: your name is Riya'))?.keep).toBe(false)
    expect(said.find((x) => x.text.startsWith('Patna! '))?.keep).toBe(true)
    // The school's name is theirs too; the questions he asks every child are kept.
    expect(said.find((x) => x.text.startsWith('DAV School! '))?.keep).toBe(false)
    expect(said.find((x) => x.text.includes(AGENT.visit[0].en))?.keep).toBe(true)
    expect(said.find((x) => x.text.includes('Which of these gives us light?'))?.keep).toBe(true)
    // A name that is part of a longer word doesn't count ("Riya" is not in "Riyadh").
    expect(runner.keepable('Riyadh is a city.')).toBe(true)
    expect(runner.keepable('Well done, riya.')).toBe(false)
  }, 30000)

  it("the chat model's words to this child are not kept", async () => {
    const { runner, said, done } = rig(['', 'nine', 'Patna', 'no', 'DAV School', 'none', 'mummy', 'Sunita', 'Rajesh', 'cricket', 'a pilot', 'class four', 'physics', 'I like mangoes', 'sun', 'because it is bright', ''], async () => 'Mangoes are sweet and full of sunshine, my friend!')
    runner.start()
    await done()
    const mine = said.filter((x) => x.text.includes('Mangoes are sweet and full of sunshine'))
    expect(mine.length).toBeGreaterThan(0)
    for (const x of mine) expect(x.keep).toBe(false)
    expect(said.find((x) => x.text === AGENT.stories.en[0])?.keep).toBe(true)
    // With no name said, the summary still carries this child's details: never kept.
    expect(said.find((x) => x.text.includes('your mother is Sunita'))?.keep).toBe(false)
  }, 30000)
})
