import type { Lang, Question, QuestionResult, SubjectId, Grade, Verdict } from '../content/types'
import { evaluate, type Command, type Evaluation } from '../voice/match'
import { Listener, ListenFailure, type Heard, type ListenError } from '../voice/listener'
import { Speaker, sleep } from '../voice/speaker'
import { MicMeter } from '../voice/meter'
import { sfx } from '../voice/sfx'
import { AGENT, SUBJECT_TEXT, num, praiseLevel } from './i18n'

/**
 * The exam state machine. The questions and the marking are deterministic
 * (decided here, never improvised by a model); the voice layer only reads
 * questions aloud and turns the child's speech into text.
 */

export type Phase = 'ready' | 'intro' | 'speaking' | 'listening' | 'feedback' | 'paused' | 'done' | 'error'
export type Mode = 'practice' | 'test'

export interface RunnerState {
  phase: Phase
  index: number
  question: Question | null
  /** Live words while the child is speaking. */
  interim: string
  /** What Mahacharya understood the child to say. */
  heard: string
  picked: number | null
  verdict: Verdict | null
  /** What Mahacharya is saying right now (shown as a caption). */
  caption: string
  results: QuestionResult[]
  error: ListenError | null
  tapMode: boolean
}

type Input =
  | { kind: 'speech'; heard: Heard }
  | { kind: 'none' }
  | { kind: 'tap'; index: number }
  | { kind: 'text'; text: string }
  | { kind: 'cmd'; cmd: Command }

class Cancelled extends Error {}

export interface RunnerOptions {
  subject: SubjectId
  grade: Grade
  lang: Lang
  mode: Mode
  questions: Question[]
  speaker: Speaker
  tapMode: boolean
}

export class ExamRunner {
  private state: RunnerState
  private subs = new Set<() => void>()
  private listener = new Listener()
  private meter = new MicMeter()
  private gen = 0
  private introDone = false
  private queued: Input | null = null
  private pending: ((i: Input) => void) | null = null
  private speaking = false
  private wordAt = 0
  private soundAt = 0
  private unsubSpeaker: () => void
  /** Set once the child leaves the quiz: nothing may speak or listen after this. */
  private dead = false

  constructor(private o: RunnerOptions) {
    this.state = {
      phase: 'ready', index: 0, question: null, interim: '', heard: '', picked: null, verdict: null,
      caption: '', results: [], error: null, tapMode: o.tapMode,
    }
    this.unsubSpeaker = o.speaker.onSpeaking((v) => (this.speaking = v))
    o.speaker.onWord = () => (this.wordAt = performance.now())
  }

  get total() {
    return this.o.questions.length
  }

  subscribe = (fn: () => void) => {
    this.subs.add(fn)
    return () => {
      this.subs.delete(fn)
    }
  }

  getState = () => this.state

  private set(patch: Partial<RunnerState>) {
    this.state = { ...this.state, ...patch }
    this.subs.forEach((fn) => fn())
  }

  /** 0..1 loudness for the orb: Mahacharya's voice while speaking, the child's while listening. */
  level(now: number): number {
    const p = this.state.phase
    if (this.speaking) {
      const word = Math.exp(-(now - this.wordAt) / 180)
      return 0.38 + 0.22 * Math.abs(Math.sin(now / 95) * Math.sin(now / 37)) + 0.3 * word
    }
    if (p === 'listening') {
      const mic = this.meter.level()
      const sound = Math.exp(-(now - this.soundAt) / 350) * 0.55
      return Math.max(0.08, mic, sound)
    }
    return 0
  }

  get isSpeaking() {
    return this.speaking
  }

  // ---- controls -----------------------------------------------------------

  /** Call from the Start tap: unlocks audio, then runs the quiz. */
  start() {
    if (this.dead) return
    this.o.speaker.unlock()
    if (!this.state.tapMode) void this.meter.start()
    void this.loop(0)
  }

  pause() {
    if (this.state.phase === 'done' || this.state.phase === 'paused') return
    this.interrupt()
    this.set({ phase: 'paused', caption: '' })
  }

  resume() {
    if (this.dead || (this.state.phase !== 'paused' && this.state.phase !== 'error')) return
    this.set({ error: null })
    void this.loop(this.state.index)
  }

  useTaps() {
    if (this.dead) return
    this.set({ tapMode: true, error: null })
    this.meter.stop()
    void this.loop(this.state.index)
  }

  exit() {
    if (this.dead) return
    this.dead = true
    this.interrupt()
    this.meter.stop()
    this.unsubSpeaker()
    this.o.speaker.onWord = null
  }

  repeat() {
    this.inject({ kind: 'cmd', cmd: 'repeat' })
  }

  skip() {
    this.inject({ kind: 'cmd', cmd: 'skip' })
  }

  tap(index: number) {
    this.inject({ kind: 'tap', index })
  }

  type(text: string) {
    if (text.trim()) this.inject({ kind: 'text', text })
  }

  /** Child says they're finished: stop waiting for more words. */
  doneSpeaking() {
    this.listener.finish()
  }

  private inject(input: Input) {
    const p = this.state.phase
    if (p !== 'speaking' && p !== 'listening') return
    if (this.pending) {
      this.pending(input)
    } else {
      this.queued = input
      this.o.speaker.cancel() // stop reading the question; the answer is in
    }
  }

  private interrupt() {
    this.gen++
    this.queued = null
    const p = this.pending
    this.pending = null
    p?.({ kind: 'none' })
    this.o.speaker.cancel()
    this.listener.abort()
  }

  // ---- flow ---------------------------------------------------------------

  private check(gen: number) {
    if (gen !== this.gen || this.dead) throw new Cancelled()
  }

  private async say(text: string, gen: number, caption = true) {
    this.check(gen)
    if (caption) this.set({ caption: text })
    await this.o.speaker.speak(text, this.o.lang)
    this.check(gen)
  }

  private async loop(from: number) {
    const gen = ++this.gen
    const { lang, subject, grade, mode } = this.o
    try {
      if (!this.introDone) {
        this.set({ phase: 'intro' })
        await this.say(AGENT.intro(lang, SUBJECT_TEXT[subject][lang].name, num(grade, lang), num(this.total, lang), mode === 'test'), gen)
        this.introDone = true
      }
      for (let i = from; i < this.total; i++) {
        if (this.state.results.length > i) continue
        await this.ask(i, gen)
      }
      await this.finish(gen)
    } catch (e) {
      if (e instanceof Cancelled) return
      if (e instanceof ListenFailure) {
        this.o.speaker.cancel()
        this.set({ phase: 'error', error: e.reason })
        return
      }
      throw e
    }
  }

  private answerText(q: Question): string {
    const { lang } = this.o
    if (q.kind === 'mcq') return q.choices[q.answer].text[lang]
    if (q.kind === 'number') return num(q.answer, lang)
    return q.display[lang]
  }

  /** "Option one: Gravity. Option two: Magnetism. …" so the child can answer with a number. */
  private choiceList(q: Question): string {
    if (q.kind !== 'mcq') return ''
    return q.choices.map((c, i) => AGENT.option(this.o.lang, i, c.text[this.o.lang])).join(' ')
  }

  private questionSpeech(q: Question, i: number): string {
    const { lang } = this.o
    const lead = i === this.total - 1 && this.total > 1 ? AGENT.last[lang] + ' ' : ''
    const opts = q.kind === 'mcq' && !q.listed ? ' ' + this.choiceList(q) : ''
    return lead + q.prompt[lang] + opts
  }

  private async ask(i: number, gen: number) {
    const q = this.o.questions[i]
    const { lang } = this.o
    this.set({ index: i, question: q, heard: '', interim: '', picked: null, verdict: null, phase: 'speaking', caption: '' })
    const t0 = performance.now()
    await this.say(this.questionSpeech(q, i), gen, false)
    let silent = 0
    let unclear = 0
    for (;;) {
      const input = await this.listenOrTap(q, gen)
      let ev: Evaluation
      if (input.kind === 'none') {
        silent++
        if (silent >= 3) {
          this.record(q, 'skipped', null, '', t0)
          await this.say(AGENT.moveOn[lang], gen)
          return
        }
        this.set({ phase: 'speaking' })
        await this.say(AGENT.noHear[lang][silent - 1], gen)
        continue
      }
      if (input.kind === 'tap') {
        const said = q.kind === 'mcq' ? q.choices[input.index].text[lang] : ''
        ev = { type: 'answer', correct: input.index === (q as { answer: number }).answer, picked: input.index, said }
      } else if (input.kind === 'cmd') {
        ev = { type: 'command', command: input.cmd, said: '' }
      } else {
        const heard = input.kind === 'speech' ? input.heard.alternatives : [input.text]
        ev = evaluate(q, heard, lang)
        this.set({ heard: ev.said, interim: '' })
      }

      if (ev.type === 'command') {
        if (ev.command === 'repeat') {
          this.set({ phase: 'speaking', heard: '' })
          await this.say(this.questionSpeech(q, i), gen, false)
          continue
        }
        this.record(q, 'skipped', null, ev.said, t0)
        await this.feedback(q, 'skipped', null, gen)
        return
      }
      if (ev.type === 'unclear') {
        unclear++
        if (unclear >= 2) {
          this.record(q, 'wrong', null, ev.said, t0)
          await this.feedback(q, 'wrong', null, gen)
          return
        }
        this.set({ phase: 'speaking' })
        const again = q.kind === 'mcq' ? AGENT.chooseOne(lang, this.choiceList(q)) : q.kind === 'number' ? AGENT.sayNumber[lang] : AGENT.sayAgain[lang]
        await this.say(again, gen)
        continue
      }
      const verdict: Verdict = ev.correct ? 'correct' : 'wrong'
      this.record(q, verdict, ev.picked, ev.said, t0)
      await this.feedback(q, verdict, ev.picked, gen)
      return
    }
  }

  private record(q: Question, verdict: Verdict, picked: number | null, heard: string, t0: number) {
    const results = [...this.state.results]
    results[this.state.index] = { question: q, verdict, picked, heard, ms: Math.round(performance.now() - t0) }
    this.set({ results })
  }

  private async feedback(q: Question, verdict: Verdict, picked: number | null, gen: number) {
    const { lang, mode } = this.o
    this.set({ verdict, picked, phase: 'feedback' })
    let text: string
    if (mode === 'practice') {
      if (verdict === 'correct') {
        sfx.correct()
        buzz(30)
      } else {
        sfx.wrong()
        buzz([40, 60, 40])
      }
      // Every answer, right or wrong, ends with why the right answer is right.
      const explain = q.explain ? ` ${AGENT.why[lang]} ${q.explain[lang]}` : ''
      const answer = this.answerText(q)
      const said = q.kind === 'mcq' && picked !== null && picked !== q.answer ? q.choices[picked].text[lang] : ''
      text =
        verdict === 'correct'
          ? AGENT.right(lang, AGENT.praise(lang), answer) + explain
          : verdict === 'wrong'
            ? (said ? AGENT.wrongPicked(lang, said, answer) : AGENT.wrong(lang, answer)) + explain
            : AGENT.skipped(lang, answer) + explain
    } else {
      text = AGENT.neutral(lang)
    }
    await this.say(text, gen)
    await sleep(mode === 'practice' ? 700 : 250)
    this.check(gen)
  }

  private listenOrTap(q: Question, gen: number): Promise<Input> {
    this.check(gen)
    if (this.queued) {
      const x = this.queued
      this.queued = null
      return Promise.resolve(x)
    }
    this.set({ phase: 'listening', interim: '', caption: '' })
    sfx.listen()
    return new Promise<Input>((resolve, reject) => {
      this.pending = (inp) => {
        this.pending = null
        this.listener.abort()
        resolve(inp)
      }
      if (this.state.tapMode) return
      // A short gap so the chime isn't heard as the answer.
      setTimeout(() => {
        if (gen !== this.gen || !this.pending) return
        this.listener
          .listen(this.o.lang, {
            onInterim: (t) => this.set({ interim: t }),
            onSound: () => (this.soundAt = performance.now()),
            isComplete: (t) => {
              const ev = evaluate(q, [t], this.o.lang)
              return ev.type === 'answer' && (q.kind !== 'number' || ev.correct)
            },
          })
          .then((h) => {
            const p = this.pending
            if (!p) return
            this.pending = null
            resolve(h ? { kind: 'speech', heard: h } : { kind: 'none' })
          })
          .catch((err) => {
            if (!this.pending) return
            this.pending = null
            reject(err)
          })
      }, 280)
    }).then((x) => {
      this.check(gen)
      return x
    })
  }

  private async finish(gen: number) {
    const { lang, subject, grade } = this.o
    const correct = this.state.results.filter((r) => r.verdict === 'correct').length
    this.meter.stop()
    sfx.done()
    this.set({ phase: 'done', caption: '' })
    saveBest(subject, grade, correct)
    await this.say(AGENT.summary(lang, num(correct, lang), num(this.total, lang), praiseLevel(correct, this.total)), gen)
  }
}

/** A short vibration on phones that support it (Android); silently nothing elsewhere. */
function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}

// ---- best scores (one viewer's browser only) ---------------------------------

const KEY = 'bolo.best.v1'

export function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

function saveBest(subject: SubjectId, grade: Grade, score: number) {
  try {
    const all = loadBest()
    const k = `${subject}-${grade}`
    if ((all[k] ?? -1) < score) {
      all[k] = score
      localStorage.setItem(KEY, JSON.stringify(all))
    }
  } catch {
    /* storage unavailable: fine */
  }
}
