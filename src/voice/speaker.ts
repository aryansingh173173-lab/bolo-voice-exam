import type { Lang } from '../content/types'

/**
 * Text-to-speech on top of the browser's speechSynthesis.
 * - Picks the best local voice for en-IN / hi-IN / bn-IN.
 * - Splits long text into sentences (Chrome cuts utterances off after ~15 s).
 * - Never hangs: every utterance has a timeout in case `onend` never fires.
 * - If the device has no voice for a language it stays silent and the UI
 *   shows the words on screen instead (`hasVoice(lang) === false`).
 */

export const LOCALES: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' }
const PREFERRED: Record<Lang, string[]> = {
  en: ['en-IN', 'en-GB', 'en-US', 'en'],
  hi: ['hi-IN', 'hi'],
  bn: ['bn-IN', 'bn-BD', 'bn'],
}

type Listener = (speaking: boolean) => void

export class Speaker {
  private voices: SpeechSynthesisVoice[] = []
  private live = new Set<SpeechSynthesisUtterance>()
  private cancelled = 0
  private listeners = new Set<Listener>()
  /** Called on every word boundary, used to pulse the orb. */
  onWord: (() => void) | null = null
  rate = 0.95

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

  voiceFor(lang: Lang): SpeechSynthesisVoice | null {
    if (!this.voices.length && this.supported) this.voices = window.speechSynthesis.getVoices()
    for (const tag of PREFERRED[lang]) {
      const hits = this.voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(tag.toLowerCase()))
      if (hits.length) {
        const rank = (v: SpeechSynthesisVoice) =>
          (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/female|swara|tanishaa|heera|kalpana/i.test(v.name) ? 1 : 0)
        return hits.sort((a, b) => rank(b) - rank(a))[0]
      }
    }
    return null
  }

  hasVoice(lang: Lang) {
    return this.supported && !!this.voiceFor(lang)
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

  async speak(text: string, lang: Lang): Promise<void> {
    const ticket = this.cancelled
    const chunks = splitSentences(text)
    if (!this.hasVoice(lang)) {
      // No voice on this device: give the child time to read it on screen.
      this.emit(true)
      const until = Date.now() + Math.min(9000, 1200 + text.length * 55)
      while (Date.now() < until && ticket === this.cancelled) await sleep(100)
      if (ticket === this.cancelled) this.emit(false)
      return
    }
    this.emit(true)
    for (const chunk of chunks) {
      if (ticket !== this.cancelled) return
      await this.utter(chunk, lang, ticket)
    }
    if (ticket === this.cancelled) this.emit(false)
  }

  private utter(text: string, lang: Lang, ticket: number) {
    return new Promise<void>((resolve) => {
      if (ticket !== this.cancelled) return resolve()
      const u = new SpeechSynthesisUtterance(text)
      const voice = this.voiceFor(lang)
      if (voice) u.voice = voice
      u.lang = voice?.lang ?? LOCALES[lang]
      u.rate = this.rate
      u.pitch = 1.05
      let done = false
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(timer)
        this.live.delete(u)
        resolve()
      }
      const timer = setTimeout(finish, 2500 + text.length * 110)
      u.onend = finish
      u.onerror = finish
      // Started after a cancel (the screen was left): silence it at once.
      u.onstart = () => {
        if (ticket !== this.cancelled) window.speechSynthesis.cancel()
      }
      u.onboundary = () => this.onWord?.()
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
