import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { VoiceGate, quietNeeded, unfinished } from '../src/voice/turn'
import { SarvamListener } from '../src/voice/cloud'

/**
 * No long waits (Aryan, 29 Dec 2026: "so much latency… we will be dropping users"): a noisy
 * room doesn't count as the child talking, and the words are read during the pause.
 */
const wave = (i: number, loud: number) => (i % 5 === 4 ? loud * 0.15 : loud * (0.7 + 0.3 * Math.sin(i))) // speech has gaps

describe('hearing a voice above the room', () => {
  const run = (gate: VoiceGate, from: number, n: number, v: (i: number) => number) => Array.from({ length: n }, (_, i) => gate.hear(v(i), from + i * 50))

  it('a loud fan is not a voice, a child over it is, and the end of their turn is noticed', () => {
    const gate = new VoiceGate(null)
    const fan = (i: number) => 0.06 + 0.006 * Math.sin(i * 1.7)
    expect(run(gate, 0, 40, fan).slice(14).some(Boolean)).toBe(false)
    expect(run(gate, 2000, 30, (i) => fan(i) + wave(i, 0.25)).filter(Boolean).length).toBeGreaterThan(15)
    expect(run(gate, 3500, 40, fan).some(Boolean)).toBe(false)
  })
  it('a child who answers at once, in a quiet room, is heard', () => {
    expect(run(new VoiceGate(null), 0, 12, (i) => wave(i, 0.12)).filter(Boolean).length).toBeGreaterThan(5)
  })
})

describe('how long to wait', () => {
  it('least after a complete answer, most after "and…"', () => {
    expect(quietNeeded('Patna', false, true)).toBeLessThan(quietNeeded('Patna', true, false))
    expect(quietNeeded('Patna', true, false)).toBeLessThan(quietNeeded(null, true, false))
    expect(quietNeeded('two brothers and', true, false)).toBeGreaterThan(2000)
    for (const x of ['two brothers and', 'मेरे दो भाई और', 'আমার দুই ভাই আর', 'my name is']) expect(unfinished(x), x).toBe(true)
    for (const x of ['two brothers', 'मम्मी पापा घर पर', 'Riya.', 'দুই ভাই']) expect(unfinished(x), x).toBe(false)
  })
})

describe('listening with a pretend microphone', () => {
  let sound: (ms: number) => number
  let t0 = 0
  let posts: number[] = []
  let answer: (n: number) => Response | Promise<Response>
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] })
    t0 = performance.now()
    posts = []
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ active: true }) } })
    vi.stubGlobal('AudioContext', class {
      resume = async () => {}
      createAnalyser = () => ({ fftSize: 0, getFloatTimeDomainData: (b: Float32Array) => b.fill(sound(performance.now() - t0)) })
      createMediaStreamSource = () => ({ connect() {} })
    })
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported = () => true
      state = 'inactive'
      mimeType = 'audio/webm'
      ondataavailable: (e: { data: Blob }) => void = () => {}
      onstop = () => {}
      timer: ReturnType<typeof setInterval> | undefined
      start() {
        this.state = 'recording'
        this.timer = setInterval(() => this.ondataavailable({ data: new Blob(['x'.repeat(300)]) }), 250)
      }
      stop() {
        this.state = 'inactive'
        clearInterval(this.timer)
        setTimeout(() => this.onstop())
      }
    })
    vi.stubGlobal('fetch', async () => {
      posts.push(performance.now() - t0)
      const n = posts.length
      await new Promise((r) => setTimeout(r, 300))
      return answer(n)
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const words = (t: string) => new Response(JSON.stringify({ transcript: t }))
  const listen = async (opts = {}) => {
    let at = -1
    const p = new SarvamListener().listen('en', opts).then((h) => ((at = performance.now() - t0), h))
    await vi.advanceTimersByTimeAsync(20_000)
    return { heard: await p, at }
  }
  const talk = (from: number, to: number, room = 0.004) => (ms: number) => room + (ms >= from && ms < to ? wave(Math.floor(ms / 50), 0.2) : 0)

  it('a right answer is over within a second of the last word, read once', async () => {
    sound = talk(1000, 2000)
    answer = () => words('the sun')
    const { heard, at } = await listen({ isComplete: (t: string) => t.includes('sun') })
    expect(heard?.text).toBe('the sun')
    expect(at - 2000).toBeLessThan(1000)
    expect(posts).toHaveLength(1)
  })
  it('the child’s own words: under a second and a half (it was over two and a half)', async () => {
    sound = talk(1000, 2500)
    answer = () => words('I live in Patna')
    expect((await listen({ open: true })).at - 2500).toBeLessThan(1500)
  })
  it('with a fan running it doesn’t wait out the fifteen seconds', async () => {
    sound = talk(1500, 2500, 0.05)
    answer = () => words('Riya')
    const { heard, at } = await listen({ open: true })
    expect(heard?.text).toBe('Riya')
    expect(at).toBeLessThan(6000)
  })
  it('a pause after "and" is waited for, and the whole answer counts', async () => {
    sound = (ms) => Math.max(talk(1000, 2000)(ms), talk(3500, 4500)(ms))
    answer = (n) => words(n === 1 ? 'two brothers and' : 'two brothers and one sister')
    expect((await listen({ open: true })).heard?.text).toBe('two brothers and one sister')
  })
  it('a cough is not an answer: it goes on listening', async () => {
    sound = (ms) => Math.max(talk(500, 800)(ms), talk(3000, 4000)(ms))
    answer = (n) => words(n === 1 ? '' : 'nine')
    expect((await listen()).heard?.text).toBe('nine')
  })
  it('one hiccup of the server is asked again, not the child', async () => {
    sound = talk(1000, 2000)
    answer = (n) => (n === 1 ? new Response('busy', { status: 503 }) : words('nine'))
    expect((await listen()).heard?.text).toBe('nine')
  })
})
