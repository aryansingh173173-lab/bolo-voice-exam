/** Tiny synthesized sound cues: no audio files to download. */

let ctx: AudioContext | null = null

export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function tone(freq: number, start: number, dur: number, gain = 0.08, type: OscillatorType = 'sine') {
  if (!ctx) return
  const t0 = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0, t0)
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export const sfx = {
  /** "Your turn to speak." */
  listen() {
    tone(660, 0, 0.12, 0.06)
    tone(990, 0.08, 0.16, 0.06)
  },
  correct() {
    tone(784, 0, 0.14, 0.07, 'triangle')
    tone(1047, 0.1, 0.14, 0.07, 'triangle')
    tone(1319, 0.2, 0.26, 0.07, 'triangle')
  },
  wrong() {
    tone(392, 0, 0.18, 0.05, 'sine')
    tone(330, 0.12, 0.28, 0.05, 'sine')
  },
  /** An answer is in (a test): the same for right and wrong. */
  noted() {
    tone(698, 0, 0.16, 0.05, 'sine')
  },
  done() {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 0.05, 'triangle'))
  },
}
