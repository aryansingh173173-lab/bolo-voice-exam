import type { Lang } from '../content/types'
import type { AcharyaId } from '../content/acharyas'

/**
 * Text-to-speech on top of the browser's speechSynthesis.
 * - Only Indian voices, and a man's voice for a man, a woman's for a woman (Aryan, 23 Dec
 *   2026: Mahacharya Ji came out as an English woman, and so did every other Acharya). A
 *   device without one stays silent and the words are written on the scroll.
 * - Each Acharya sounds different: another voice where the device has several, and their
 *   own pitch and pace.
 * - Splits long text into sentences (Chrome cuts utterances off after ~15 s).
 * - Never hangs: every utterance has a timeout in case `onend` never fires.
 * - If the device has no voice for a language it stays silent and the UI
 *   shows the words on screen instead (`hasVoice(lang) === false`).
 */

export const LOCALES: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' }
/** Voices that sound right for a language, best first. A Hindi voice reads English with an Indian accent; a British or American one never does. */
const INDIAN: Record<Lang, RegExp[]> = {
  en: [/^en-in\b/, /^hi(-in)?$/],
  hi: [/^hi(-in)?$/],
  bn: [/^bn-in\b/, /^bn(-bd)?$/],
}
/** Devices don't say whether a voice is a man's or a woman's, so the known Indian ones are listed by name. */
const MEN = /\b(?:male|ravi|hemant|prabhat|madhur|bashkar|pradeep|rishi|aarav|kunal|rehaan|arjun)\b/i
const WOMEN = /\b(?:female|heera|kalpana|neerja|swara|tanishaa|nabanita|veena|lekha|isha|sangeeta|aashi|ananya|kavya|google (?:हिन्दी|हिंदी|hindi|বাংলা|bangla))/i
type Sex = 'man' | 'woman' | null
export const sexOf = (name: string): Sex => (WOMEN.test(name) ? 'woman' : MEN.test(name) ? 'man' : null)

/**
 * Each Acharya's own way of speaking on a device's voice: `nth` voice of their sex, pitch and
 * pace. All calm (as with Sarvam, api/_lib.ts), Mahacharya Ji the lowest and slowest; pitches
 * stay close to the voice's own, since moving them far makes it sound like a machine.
 */
const MANNER: Record<AcharyaId, { sex: 'man' | 'woman'; nth: number; pitch: number; rate: number }> = {
  mahacharya: { sex: 'man', nth: 0, pitch: 0.8, rate: 0.84 },
  tapan: { sex: 'man', nth: 1, pitch: 0.92, rate: 0.88 },
  dev: { sex: 'man', nth: 2, pitch: 1.04, rate: 0.92 },
  meera: { sex: 'woman', nth: 0, pitch: 0.98, rate: 0.88 },
  ananya: { sex: 'woman', nth: 1, pitch: 1.1, rate: 0.92 },
}

type Listener = (speaking: boolean) => void

export class Speaker {
  private voices: SpeechSynthesisVoice[] = []
  private live = new Set<SpeechSynthesisUtterance>()
  private cancelled = 0
  private listeners = new Set<Listener>()
  /** Called on every word boundary, used to pulse the orb. */
  onWord: (() => void) | null = null
  /** The line being said: characters before this sentence, in it, in all, and how far into it we are. */
  private at = { before: 0, chunk: 0, total: 0, start: 0, word: -1, ms: 0 }

  /**
   * How much of the current line has been said, 0..1 (the scroll writes it in step). Voices
   * that report their words are followed exactly; for the others it goes by an average pace.
   */
  progress(): number {
    const { before, chunk, total, start, word, ms } = this.at
    if (!total) return 1
    const into = !start ? 0 : word >= 0 ? word : (chunk * (performance.now() - start)) / ms
    return Math.min(1, (before + Math.min(chunk, into)) / total)
  }

  constructor() {
    if (!this.supported) return
    const load = () => (this.voices = window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener?.('voiceschanged', load)
  }

  get supported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
  }

  onSpeaking(fn: Listener) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit(v: boolean) {
    this.listeners.forEach((fn) => fn(v))
  }

  /** The device's voice for this Acharya in this language, or null: Indian, and theirs to have (never a woman's for a man). */
  voiceFor(lang: Lang, who: AcharyaId = 'mahacharya'): SpeechSynthesisVoice | null {
    if (!this.voices.length && this.supported) this.voices = window.speechSynthesis.getVoices()
    const { sex, nth } = MANNER[who]
    const rank = (v: SpeechSynthesisVoice) => (sexOf(v.name) === sex ? 8 : 0) + (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0)
    for (const tag of INDIAN[lang]) {
      const hits = this.voices
        .filter((v) => tag.test(v.lang.replace('_', '-').toLowerCase()) && (sexOf(v.name) ?? sex) === sex)
        .sort((a, b) => rank(b) - rank(a))
      if (hits.length) return hits[nth % hits.length]
    }
    return null
  }

  hasVoice(lang: Lang, who: AcharyaId = 'mahacharya') {
    return this.supported && !!this.voiceFor(lang, who)
  }

  /** Must be called once from a click/tap so mobile browsers allow speech later. */
  unlock() {
    if (!this.supported) return
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    window.speechSynthesis.speak(u)
  }

  /**
   * Stop talking now. Chrome sometimes keeps going if cancel() lands while an
   * utterance is still being queued, so it cancels again a moment later
   * (unless something new was spoken since).
   */
  cancel() {
    const ticket = ++this.cancelled
    if (this.supported) {
      window.speechSynthesis.cancel()
      for (const ms of [60, 250]) {
        setTimeout(() => {
          if (ticket === this.cancelled && window.speechSynthesis.speaking) window.speechSynthesis.cancel()
        }, ms)
      }
    }
    this.live.clear()
    this.emit(false)
  }

  async speak(text: string, lang: Lang, who: AcharyaId = 'mahacharya'): Promise<void> {
    const ticket = this.cancelled
    const chunks = splitSentences(text)
    const total = chunks.reduce((a, c) => a + c.length, 0)
    this.at = { before: 0, chunk: total, total, start: 0, word: -1, ms: 1 }
    if (!this.hasVoice(lang, who)) {
      // No voice of theirs on this device: give the child time to read it on screen.
      this.emit(true)
      const ms = Math.min(9000, 1200 + text.length * 55)
      const until = Date.now() + ms
      this.at = { ...this.at, start: performance.now(), ms: ms * 0.8 }
      while (Date.now() < until && ticket === this.cancelled) await sleep(100)
      if (ticket === this.cancelled) this.emit(false)
      return
    }
    this.emit(true)
    for (const chunk of chunks) {
      if (ticket !== this.cancelled) return
      this.at = { before: this.at.before, chunk: chunk.length, total, start: 0, word: -1, ms: (chunk.length * 65) / MANNER[who].rate }
      await this.utter(chunk, lang, who, ticket)
      if (ticket === this.cancelled) this.at = { ...this.at, before: this.at.before + chunk.length, chunk: 0, start: 0 }
    }
    if (ticket === this.cancelled) this.emit(false)
  }

  private utter(text: string, lang: Lang, who: AcharyaId, ticket: number) {
    return new Promise<void>((resolve) => {
      if (ticket !== this.cancelled) return resolve()
      const u = new SpeechSynthesisUtterance(text)
      const voice = this.voiceFor(lang, who)
      if (voice) u.voice = voice
      u.lang = voice?.lang ?? LOCALES[lang]
      u.rate = MANNER[who].rate
      u.pitch = MANNER[who].pitch
      let done = false
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(timer)
        this.live.delete(u)
        resolve()
      }
      const timer = setTimeout(finish, 2500 + text.length * 125)
      u.onend = finish
      u.onerror = finish
      // Started after a cancel (the screen was left): silence it at once.
      u.onstart = () => {
        if (ticket !== this.cancelled) window.speechSynthesis.cancel()
        else this.at.start = performance.now()
      }
      u.onboundary = (e) => {
        this.onWord?.()
        if (ticket !== this.cancelled) return
        this.at.start ||= performance.now()
        if (!(e.charIndex >= 0)) return
        this.at.word = e.charIndex + (e.charLength || 1)
      }
      this.live.add(u) // keep a reference so Chrome doesn't garbage-collect it mid-sentence
      window.speechSynthesis.speak(u)
    })
  }
}

export function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?।])\s+/)
  const out: string[] = []
  for (const p of parts) {
    const t = p.trim()
    if (!t) continue
    if (out.length && (out[out.length - 1].length + t.length < 160)) out[out.length - 1] += ' ' + t
    else out.push(t)
  }
  return out
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
