/**
 * Live microphone loudness (0–1) so the orb can move with the child's voice.
 * Desktop only: on phones, holding the microphone open alongside speech
 * recognition can stop recognition from working, so there we animate from
 * recognition events instead.
 */
export class MicMeter {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private buf: Uint8Array<ArrayBuffer> | null = null
  private starting: Promise<void> | null = null

  static get allowed() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return false
    return !/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)
  }

  start() {
    if (!MicMeter.allowed || this.stream || this.starting) return this.starting ?? Promise.resolve()
    this.starting = (async () => {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        })
        this.ctx = new AudioContext()
        const src = this.ctx.createMediaStreamSource(this.stream)
        this.analyser = this.ctx.createAnalyser()
        this.analyser.fftSize = 512
        this.buf = new Uint8Array(new ArrayBuffer(this.analyser.fftSize))
        src.connect(this.analyser)
      } catch {
        this.stop()
      } finally {
        this.starting = null
      }
    })()
    return this.starting
  }

  /** Current loudness, roughly 0 (silence) to 1 (shouting). */
  level(): number {
    if (!this.analyser || !this.buf) return 0
    this.analyser.getByteTimeDomainData(this.buf)
    let sum = 0
    for (let i = 0; i < this.buf.length; i++) {
      const v = (this.buf[i] - 128) / 128
      sum += v * v
    }
    return Math.min(1, Math.sqrt(sum / this.buf.length) * 5)
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close().catch(() => {})
    this.stream = null
    this.ctx = null
    this.analyser = null
    this.buf = null
  }
}
