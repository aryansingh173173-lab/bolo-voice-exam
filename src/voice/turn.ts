/**
 * Is the child speaking right now, and have they finished? Plain arithmetic on the
 * microphone's loudness (tests/latency.test.ts), used by `SarvamListener` in cloud.ts.
 *
 * The room's own noise is followed all the time: the quietest tenth of the last two seconds
 * (speech is full of tiny gaps, a fan is not). With a fixed limit, a fan or a classroom
 * counted as the child still talking, and the Acharya waited out the whole 15 seconds.
 */
const WINDOW_MS = 2000
/** Before there is enough to go by, the "noise" may be a child who answered at once: don't believe more than this. */
const FIRST_MS = 600
const FIRST_CAP = 0.02

export class VoiceGate {
  private seen: { v: number; at: number }[] = []
  private began = -1
  private peak = 0
  /** `room`: the noise measured the last time the microphone was open, if it was. */
  constructor(private room: number | null = null) {}

  /** The room's noise as it is known now. */
  get noise(): number {
    if (!this.seen.length) return this.room ?? 0
    const sorted = this.seen.map((x) => x.v).sort((a, b) => a - b)
    const low = sorted[Math.floor(sorted.length * 0.1)]
    const span = this.seen[this.seen.length - 1].at - this.began
    if (span >= FIRST_MS) return low
    return Math.min(low, this.room ?? FIRST_CAP)
  }

  /** One reading of the microphone (0..1): is it a voice? */
  hear(v: number, now: number): boolean {
    if (this.began < 0) this.began = now
    this.seen.push({ v, at: now })
    while (this.seen[0].at < now - WINDOW_MS) this.seen.shift()
    this.peak = Math.max(v, this.peak * 0.985)
    // Well above the room, and not just the tail of a much louder voice (an echo, someone far away).
    return v > Math.max(0.012, this.noise * 2.2, this.peak * 0.12)
  }
}

/** Quiet for this long: what was said so far goes to be read, while still listening. */
export const PEEK_MS = 450

/** A sentence that isn't over: "two brothers and…", "मेरे दो भाई और…". */
const MORE_TO_COME = /(?:^|\s)(?:and|or|but|because|with|the|a|my|is|um+|uh+|hmm+|aur|lekin|और|या|लेकिन|क्योंकि|मेरा|मेरी|मेरे|আর|ও|কিন্তু|কারণ|আমার)\s*[,.…।-]*$/i
export const unfinished = (said: string) => MORE_TO_COME.test(said.trim()) || /(?:…|\.\.\.|,|-)$/.test(said.trim())

/**
 * How much quiet ends the child's turn. `said`: the words so far, once they have been read
 * (null: not yet). An answer that is complete ends it soonest; a sentence that stops at
 * "and…" gets the longest wait; the child's own words get more than a quiz answer.
 */
export function quietNeeded(said: string | null, open: boolean, complete: boolean): number {
  if (said === null) return open ? 1900 : 1300
  if (unfinished(said)) return 2200
  if (complete) return 600
  return open ? 1100 : 1000
}
