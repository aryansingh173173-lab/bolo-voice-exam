import type { Lang } from '../content/types'
import { LOCALES } from './speaker'

/**
 * Speech-to-text built for children:
 * - waits through thinking pauses (finalises only after `silenceMs` of quiet),
 * - but finishes early once the answer is clearly complete (`isComplete`),
 * - returns every alternative transcript so the matcher can try them all,
 * - copes with Android Chrome repeating the whole phrase in each result.
 */

export interface Heard {
  /** Full transcripts, best first. */
  alternatives: string[]
  text: string
}

export type ListenError = 'unsupported' | 'denied' | 'no-mic' | 'network'

export class ListenFailure extends Error {
  constructor(public reason: ListenError) {
    super(reason)
  }
}

export interface ListenOptions {
  onInterim?: (text: string) => void
  onSound?: () => void
  /** Return true when the words so far already contain a complete answer. */
  isComplete?: (text: string) => boolean
  silenceMs?: number
  /** An answer in the child's own words, not one of a few expected ones: a longer pause is allowed (Sarvam listening; the browser uses `silenceMs`). */
  open?: boolean
  noSpeechMs?: number
  maxMs?: number
  /** Words the child is likely to say now (used by Sarvam listening; the browser ignores them). */
  hints?: string[]
}

// Minimal typing for the Web Speech API (not in lib.dom for every TS version).
interface SRAlternative { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SR {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number
  start(): void; stop(): void; abort(): void
  onresult: ((e: SREvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onsoundstart: (() => void) | null
  onspeechstart: (() => void) | null
}

function ctor(): (new () => SR) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** 'blocked' when the page is embedded somewhere that does not allow the microphone. */
export function listenSupport(): 'ok' | 'no-api' | 'blocked' {
  if (!ctor()) return 'no-api'
  const doc = document as unknown as { permissionsPolicy?: { allowsFeature(f: string): boolean }; featurePolicy?: { allowsFeature(f: string): boolean } }
  const policy = doc.permissionsPolicy ?? doc.featurePolicy
  try {
    if (policy && !policy.allowsFeature('microphone')) return 'blocked'
  } catch {
    /* unknown: assume allowed */
  }
  return 'ok'
}

export const canListen = () => listenSupport() === 'ok'

export class Listener {
  /** Does this browser have speech recognition (Chrome, Edge, Android)? */
  static supported() {
    return !!ctor()
  }

  private rec: SR | null = null
  private settle: ((h: Heard | null) => void) | null = null

  /** Stop listening now and use whatever has been heard so far. */
  finish() {
    this.rec?.stop()
  }

  /** Stop and discard. */
  abort() {
    const s = this.settle
    this.settle = null
    try {
      this.rec?.abort()
    } catch {
      /* already stopped */
    }
    this.rec = null
    s?.(null)
  }

  listen(lang: Lang, opts: ListenOptions = {}): Promise<Heard | null> {
    const Ctor = ctor()
    if (!Ctor) return Promise.reject(new ListenFailure('unsupported'))
    const silenceMs = opts.silenceMs ?? 1700
    const noSpeechMs = opts.noSpeechMs ?? 9000
    const maxMs = opts.maxMs ?? 25000

    return new Promise<Heard | null>((resolve, reject) => {
      const rec = new Ctor()
      this.rec = rec
      rec.lang = LOCALES[lang]
      rec.continuous = true
      rec.interimResults = true
      rec.maxAlternatives = 4

      let finals: string[][] = [] // alternatives per final segment
      let interim = ''
      let silenceTimer: ReturnType<typeof setTimeout> | undefined
      let settled = false
      let stopping = false

      const text = () => [...finals.map((f) => f[0]), interim].filter(Boolean).join(' ').trim()

      const done = (h: Heard | null) => {
        if (settled) return
        settled = true
        clearTimeout(silenceTimer)
        clearTimeout(noSpeech)
        clearTimeout(hardStop)
        this.settle = null
        if (this.rec === rec) this.rec = null
        resolve(h)
      }
      this.settle = done

      const result = (): Heard | null => {
        const best = text()
        if (!best) return null
        const alts = [best]
        // Variants: swap in each alternative of the last final segment.
        const last = finals[finals.length - 1]
        if (last && !interim) {
          const head = finals.slice(0, -1).map((f) => f[0]).join(' ')
          for (const alt of last.slice(1)) alts.push(`${head} ${alt}`.trim())
        }
        return { alternatives: [...new Set(alts)], text: best }
      }

      const stop = () => {
        if (stopping) return
        stopping = true
        try {
          rec.stop()
        } catch {
          done(result())
        }
        // Some engines never fire onend after stop(); don't hang.
        setTimeout(() => done(result()), 1500)
      }

      const noSpeech = setTimeout(() => {
        if (!text()) stop()
      }, noSpeechMs)
      const hardStop = setTimeout(stop, maxMs)

      rec.onsoundstart = () => opts.onSound?.()
      rec.onspeechstart = () => opts.onSound?.()
      rec.onresult = (e) => {
        const nextFinals: string[][] = []
        let nextInterim = ''
        for (let i = 0; i < e.results.length; i++) {
          const r = e.results[i]
          const alts: string[] = []
          for (let a = 0; a < r.length; a++) alts.push(r[a].transcript.trim())
          if (r.isFinal) {
            // Android repeats earlier words inside later results: keep the longer one.
            const prev = nextFinals[nextFinals.length - 1]
            if (prev && alts[0].toLowerCase().startsWith(prev[0].toLowerCase())) nextFinals[nextFinals.length - 1] = alts
            else nextFinals.push(alts)
          } else nextInterim += ' ' + alts[0]
        }
        finals = nextFinals
        interim = nextInterim.trim()
        const t = text()
        opts.onInterim?.(t)
        opts.onSound?.()
        clearTimeout(silenceTimer)
        const complete = !!opts.isComplete?.(t)
        const wait = complete ? (interim ? 900 : 600) : interim ? silenceMs + 500 : silenceMs
        silenceTimer = setTimeout(stop, wait)
      }
      rec.onerror = (e) => {
        if (settled) return
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          settled = true
          this.settle = null
          reject(new ListenFailure('denied'))
        } else if (e.error === 'audio-capture') {
          settled = true
          this.settle = null
          reject(new ListenFailure('no-mic'))
        } else if (e.error === 'network') {
          settled = true
          this.settle = null
          reject(new ListenFailure('network'))
        } else if (e.error === 'language-not-supported') {
          // This browser can't hear Bengali (or Hindi): say so and offer typing, rather than "I didn't hear you" for ever.
          settled = true
          this.settle = null
          reject(new ListenFailure('unsupported'))
        }
        // 'no-speech' and 'aborted' end normally through onend.
      }
      rec.onend = () => done(result())

      try {
        rec.start()
      } catch {
        reject(new ListenFailure('unsupported'))
      }
    })
  }
}
