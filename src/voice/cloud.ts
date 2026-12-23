import type { Lang } from '../content/types'
import type { AcharyaId } from '../content/acharyas'
import { Listener, ListenFailure, type Heard, type ListenOptions } from './listener'
import { Speaker, sleep, splitSentences } from './speaker'

/**
 * Sarvam AI voice, through this app's own server functions in /api (the key stays
 * on the server). Mahacharya Ji speaks with Sarvam Bulbul; the child's answer is
 * recorded and transcribed by Sarvam Saaras.
 *
 * Both fall back to the browser's own speech if Sarvam isn't set up, runs out of
 * credits, or fails, so a quiz never stops because of the cloud.
 */

export const API = ((import.meta.env.VITE_VOICE_API as string | undefined) ?? './api').replace(/\/$/, '')

/** What the server said about Sarvam: its voice tag (part of every audio URL, for caching), `null` when it has no key, `undefined` when it couldn't be reached. */
export type Probe = string | null | undefined

/**
 * Is Sarvam set up on the server? Asked up to three times: one slow start of the server
 * used to leave a child with the browser's own voice for the whole visit.
 */
export async function probeSarvam(waits = [5000, 8000, 8000]): Promise<Probe> {
  for (let i = 0; i < waits.length; i++) {
    if (i) await sleep(400 * i)
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), waits[i])
    try {
      const r = await fetch(`${API}/voice`, { signal: ctl.signal })
      // No such address (GitHub Pages has no server functions): there is nothing to wait for.
      if (r.status === 404 || r.status === 405) return null
      if (!r.ok) continue
      const d = (await r.json()) as { sarvam?: boolean; voice?: string }
      return d.sarvam ? (d.voice ?? 'v') : null
    } catch {
      /* slow or offline: once more */
    } finally {
      clearTimeout(timer)
    }
  }
  return undefined
}

/** RMS loudness of an analyser, about 0 (silence) to 1 (very loud). */
function loudness(a: AnalyserNode, buf: Float32Array<ArrayBuffer>) {
  a.getFloatTimeDomainData(buf)
  let sum = 0
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
  return Math.sqrt(sum / buf.length)
}

// ---- speaking --------------------------------------------------------------------

export class SarvamSpeaker {
  onWord: (() => void) | null = null
  private ctx: AudioContext | null = null
  private out: AnalyserNode | null = null
  private buf = new Float32Array(new ArrayBuffer(1024 * 4))
  private source: AudioBufferSourceNode | null = null
  private ticket = 0
  private listeners = new Set<(speaking: boolean) => void>()
  private failures = 0
  /** After two failures in a row the browser's voice takes over until this moment; then Sarvam is tried again. */
  private restUntil = 0
  /** The line being said: characters before this sentence, in it, in all; when its sound started and how long it is. */
  private at = { before: 0, chunk: 0, total: 0, start: -1, secs: 1, other: false }

  constructor(
    /** The server's voice tag (`probeSarvam`); may be filled in after the tap that unlocked the sound. */
    public voice: string,
    private fallback: Speaker,
  ) {}

  /** Sarvam speaks English, Hindi and Bengali on every device. */
  hasVoice(_lang: Lang) {
    return true
  }

  onSpeaking(fn: (speaking: boolean) => void) {
    this.listeners.add(fn)
    const off = this.fallback.onSpeaking(fn) // the fallback voice drives the same animation
    return () => {
      this.listeners.delete(fn)
      off()
    }
  }

  private emit(v: boolean) {
    this.listeners.forEach((fn) => fn(v))
  }

  private audio() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.out = this.ctx.createAnalyser()
      this.out.fftSize = 1024
      this.out.connect(this.ctx.destination)
    }
    return this.ctx
  }

  /** Call from a tap: phones only allow audio after the child has touched the page. */
  unlock() {
    void this.audio().resume()
    this.fallback.unlock()
  }

  /** How loud the Acharya talking is right now, 0..1 (drives the glow and the voice bars). */
  level(): number {
    if (!this.out || !this.source) return 0
    return Math.min(1, loudness(this.out, this.buf) * 4)
  }

  /** How much of the current line has been said, 0..1, from the sound's own clock (the scroll writes in step). */
  progress(): number {
    const { before, chunk, total, start, secs, other } = this.at
    if (!total) return 1
    const into = other ? this.fallback.progress() : start < 0 ? 0 : (this.audio().currentTime - start) / secs
    return Math.min(1, (before + chunk * Math.max(0, Math.min(1, into))) / total)
  }

  cancel() {
    this.ticket++
    try {
      this.source?.stop()
    } catch {
      /* already stopped */
    }
    this.source = null
    this.fallback.cancel()
    this.emit(false)
  }

  /**
   * Says `text` in the voice of `who` (the Acharya talking; Mahacharya Ji by default).
   * `keep` says whether a sentence may be kept for other children (api/tts.ts reuses it
   * instead of buying it again); a sentence that is this child's own is not.
   */
  async speak(text: string, lang: Lang, who: AcharyaId = 'mahacharya', keep?: (sentence: string) => boolean): Promise<void> {
    const chunks = splitSentences(text)
    const total = chunks.reduce((a, c) => a + c.length, 0)
    if (Date.now() < this.restUntil) {
      this.at = { before: 0, chunk: total, total, start: -1, secs: 1, other: true }
      return this.fallback.speak(text, lang, who)
    }
    const ticket = this.ticket
    let before = 0
    this.at = { before, chunk: 0, total, start: -1, secs: 1, other: false }
    // Fetch every sentence at once so there is no gap between them.
    const loads = chunks.map((c) => this.load(c, lang, who, keep ? !keep(c) : false))
    loads.forEach((p) => p.catch(() => {}))
    this.emit(true)
    for (let i = 0; i < chunks.length; i++) {
      if (ticket !== this.ticket) return
      let buffer: AudioBuffer
      try {
        buffer = await loads[i]
        this.failures = 0
      } catch {
        // Sarvam is unreachable or out of credits: say the rest with the browser's voice.
        if (++this.failures >= 2) this.restUntil = Date.now() + 30_000
        if (ticket !== this.ticket) return
        this.at = { before, chunk: total - before, total, start: -1, secs: 1, other: true }
        await this.fallback.speak(chunks.slice(i).join(' '), lang, who)
        return
      }
      if (ticket !== this.ticket) return
      this.at = { before, chunk: chunks[i].length, total, start: this.audio().currentTime, secs: buffer.duration || 1, other: false }
      await this.play(buffer, ticket)
      before += chunks[i].length
    }
    if (ticket === this.ticket) this.emit(false)
  }

  private async load(text: string, lang: Lang, who: AcharyaId, own: boolean): Promise<AudioBuffer> {
    const as = who === 'mahacharya' ? '' : `&who=${who}`
    const url = `${API}/tts?lang=${lang}${as}${own ? '&own=1' : ''}&v=${encodeURIComponent(this.voice)}&text=${encodeURIComponent(text)}`
    // A child shouldn't wait: if Sarvam is slow (a cold start, a busy moment), give up after
    // 8 seconds and let the browser's voice say it instead. A quick "no" is asked once more:
    // it is usually a hiccup, and the Acharya should keep their own voice.
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 8000)
    try {
      for (let again = false; ; again = true) {
        try {
          const r = await fetch(url, { signal: ctl.signal })
          if (!r.ok) throw new Error(`tts ${r.status}`)
          return await this.audio().decodeAudioData(await r.arrayBuffer())
        } catch (e) {
          if (again || ctl.signal.aborted) throw e
          await sleep(350)
        }
      }
    } finally {
      clearTimeout(timer)
    }
  }

  private play(buffer: AudioBuffer, ticket: number) {
    return new Promise<void>((resolve) => {
      if (ticket !== this.ticket) return resolve()
      const ctx = this.audio()
      void ctx.resume()
      const s = ctx.createBufferSource()
      s.buffer = buffer
      s.connect(this.out!)
      this.source = s
      let done = false
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(guard)
        if (this.source === s) this.source = null
        resolve()
      }
      // Never hang if "ended" doesn't arrive (a suspended audio context, for example).
      const guard = setTimeout(finish, buffer.duration * 1000 + 1500)
      s.onended = finish
      s.start()
    })
  }
}

// ---- listening -------------------------------------------------------------------

/** Can this browser record the child (Sarvam listening)? Works in Safari and Firefox too. */
export function canRecord() {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
}

function recordingType() {
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported?.(t)) return t
  }
  return ''
}

/**
 * Records the child's answer and sends it to Sarvam. Listens for the voice to start,
 * then stops after a short silence (or when the big button says "I'm done").
 */
export class SarvamListener {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private mic: AnalyserNode | null = null
  private buf = new Float32Array(new ArrayBuffer(1024 * 4))
  private stopNow: (() => void) | null = null
  private dropNow: (() => void) | null = null
  private fallback = new Listener()
  private broken = false
  /** Bumped by abort(), so a listen that was still opening the mic gives up. */
  private gen = 0

  private async open() {
    if (this.stream?.active && this.mic) return
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        // One channel, cleaned up by the browser: what Sarvam hears best (it works at 16 kHz, mono).
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      })
    } catch (e) {
      const name = (e as DOMException)?.name
      throw new ListenFailure(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'no-mic' : 'denied')
    }
    this.ctx = new AudioContext()
    this.mic = this.ctx.createAnalyser()
    this.mic.fftSize = 1024
    this.ctx.createMediaStreamSource(this.stream).connect(this.mic)
  }

  /** The child's loudness while recording, 0..1. */
  level(): number {
    if (this.broken) return 0
    return this.mic ? Math.min(1, loudness(this.mic, this.buf) * 5) : 0
  }

  finish() {
    if (this.broken) return this.fallback.finish()
    this.stopNow?.()
  }

  abort() {
    this.gen++
    if (this.broken) return this.fallback.abort()
    this.dropNow?.()
  }

  async listen(lang: Lang, opts: ListenOptions = {}): Promise<Heard | null> {
    if (this.broken) return this.fallback.listen(lang, opts)
    const gen = this.gen
    await this.open()
    if (gen !== this.gen) return null
    void this.ctx!.resume()
    // Children pause to think mid-answer ("two brothers… and one sister"): don't cut them off too soon.
    const silenceMs = opts.silenceMs ?? 1500
    const noSpeechMs = opts.noSpeechMs ?? 9000
    const maxMs = opts.maxMs ?? 15000
    const type = recordingType()

    const audio = await new Promise<Blob | null>((resolve) => {
      // A clearer recording than the browser's default bit rate, still far under the 1 MB limit for 15 s.
      const rec = new MediaRecorder(this.stream!, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 64000 })
      const parts: Blob[] = []
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data)
      const t0 = performance.now()
      let floor = 0
      let samples = 0
      let spoke = false
      let loudFor = 0
      let lastLoud = 0
      let keep = false
      let ended = false
      const end = (useIt: boolean) => {
        if (ended) return
        ended = true
        keep = useIt
        clearInterval(tick)
        this.stopNow = this.dropNow = null
        if (rec.state !== 'inactive') rec.stop()
        else resolve(null)
      }
      rec.onstop = () => resolve(keep ? new Blob(parts, { type: rec.mimeType || type || 'audio/webm' }) : null)
      this.stopNow = () => end(spoke)
      this.dropNow = () => end(false)
      const tick = setInterval(() => {
        const now = performance.now()
        const v = loudness(this.mic!, this.buf)
        if (now - t0 < 300) {
          // The first moment is the room's own noise: listen for a voice above it.
          floor = (floor * samples + v) / ++samples
          return
        }
        // A child who starts answering at once makes the "room noise" their own voice; capping
        // it keeps a quick answer from going unheard ("I didn't hear you" to a child who spoke).
        const threshold = Math.max(0.012, Math.min(floor, 0.02) * 2.6)
        if (v > threshold) {
          loudFor += 50
          lastLoud = now
          opts.onSound?.()
          if (!spoke && loudFor >= 100) {
            spoke = true
            opts.onInterim?.('…') // lets the big button turn into "I'm done"
          }
        } else loudFor = 0
        if (!spoke && now - t0 > noSpeechMs) end(false)
        else if (spoke && now - lastLoud > silenceMs) end(true)
        else if (now - t0 > maxMs) end(spoke)
      }, 50)
      rec.start(250)
    })
    if (!audio || gen !== this.gen) return null

    const hints = encodeURIComponent(JSON.stringify(opts.hints ?? []))
    let r: Response
    try {
      r = await fetch(`${API}/stt?lang=${lang}&hints=${hints}`, {
        method: 'POST',
        headers: { 'content-type': audio.type },
        body: audio,
      })
    } catch {
      throw new ListenFailure('network')
    }
    if (!r.ok) {
      // Out of credits, bad key, or Sarvam down: listen with the browser from now on
      // (if it can), and ask the child again.
      if (Listener.supported()) this.broken = true
      return null
    }
    const { transcript, also } = (await r.json()) as { transcript?: string; also?: unknown }
    const text = (transcript ?? '').trim()
    // The other readings of the same audio (Hindi and Bengali: with English words in English, and all in the language's script).
    const more = Array.isArray(also) ? also.filter((t): t is string => typeof t === 'string' && !!t.trim()).map((t) => t.trim()) : []
    return text ? { alternatives: [text, ...more.filter((t) => t !== text)], text } : null
  }
}
