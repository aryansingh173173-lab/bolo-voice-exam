import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Speaker } from '../src/voice/speaker'
import { SarvamSpeaker } from '../src/voice/cloud'

/** The scroll writes the Acharya's line in step with the voice: how far each voice says it has got. */

const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve()
}

describe("the browser's own voice", () => {
  let said: { text: string; onstart?: (e: unknown) => void; onend?: (e: unknown) => void; onboundary?: (e: unknown) => void }[]
  beforeEach(() => {
    said = []
    const synth = { speaking: false, getVoices: () => [{ name: 'x', lang: 'en-IN' }], addEventListener() {}, cancel() {}, speak: (u: never) => said.push(u) }
    vi.stubGlobal('window', { speechSynthesis: synth })
    vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, text: string) {
      this.text = text
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is all written before anything is said', () => {
    expect(new Speaker().progress()).toBe(1)
  })
  it('follows the words the voice reports, and goes on from sentence to sentence', async () => {
    const s = new Speaker()
    const one = 'a'.repeat(99) + '.' // two sentences too long to be said as one
    const two = 'b'.repeat(99) + '.'
    const done = s.speak(`${one} ${two}`, 'en')
    expect(s.progress()).toBe(0)
    said[0].onstart!({})
    said[0].onboundary!({ charIndex: 40, charLength: 10 })
    expect(s.progress()).toBeCloseTo(0.25)
    said[0].onend!({})
    await flush()
    expect(s.progress()).toBeCloseTo(0.5)
    said[1].onstart!({})
    said[1].onboundary!({ charIndex: 90, charLength: 10 })
    expect(s.progress()).toBe(1)
    said[1].onend!({})
    await done
  })
  it("goes by an average pace when the voice doesn't report its words", async () => {
    let now = 1000
    vi.stubGlobal('performance', { now: () => now })
    const s = new Speaker()
    void s.speak('x'.repeat(100), 'en')
    said[0].onstart!({})
    now += (100 * 65) / 0.84 / 2 // half of 100 letters at Mahacharya Ji's calm pace
    expect(s.progress()).toBeCloseTo(0.5)
    now += 60_000
    expect(s.progress()).toBe(1) // never past the end of the sentence
  })
})

describe('the Sarvam voice', () => {
  it("goes by the sound's own clock, and waits while the sound is still loading", async () => {
    const ctx = {
      currentTime: 5, destination: {}, resume: async () => {},
      createAnalyser: () => ({ connect() {}, fftSize: 0 }),
      createBufferSource: () => (source = Object.assign({ onended: null }, { connect() {}, start() {}, stop() {} })),
      decodeAudioData: async () => ({ duration: 4 }),
    }
    let source: { onended: null | (() => void) } = { onended: null }
    vi.stubGlobal('AudioContext', function () {
      return ctx
    })
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }))
    const s = new SarvamSpeaker('v', { onSpeaking: () => () => {}, cancel() {}, progress: () => 1 } as unknown as Speaker)
    const done = s.speak('One short line.', 'en')
    expect(s.progress()).toBe(0)
    await flush()
    ctx.currentTime = 7
    expect(s.progress()).toBeCloseTo(0.5)
    ctx.currentTime = 9.5
    expect(s.progress()).toBe(1)
    source.onended!()
    await done
    vi.unstubAllGlobals()
  })
})
