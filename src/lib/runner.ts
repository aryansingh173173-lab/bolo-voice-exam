import type { Lang, Question, QuestionResult, SubjectId, Grade, Verdict } from '../content/types'
import { GRADES } from '../content/types'
import { evaluate, detectCommand, type Command, type Evaluation } from '../voice/match'
import { matchGrade, matchSubject, SUBJECT_ORDER } from '../voice/choose'
import { Listener, ListenFailure, type Heard, type ListenError, type ListenOptions } from '../voice/listener'
import { sleep } from '../voice/speaker'
import { answerHints, gradeHints, subjectHints } from '../voice/hints'
import { MicMeter } from '../voice/meter'
import { sfx } from '../voice/sfx'
import { AGENT, SUBJECT_TEXT, num, praiseLevel } from './i18n'
import { ACHARYA, teacherOf, type AcharyaId } from '../content/acharyas'

/**
 * The exam state machine. The questions and the marking are deterministic
 * (decided here, never improvised by a model); the voice layer only reads
 * questions aloud and turns the child's speech into text.
 */

export type Phase = 'ready' | 'intro' | 'speaking' | 'listening' | 'feedback' | 'paused' | 'done' | 'error'
export type Mode = 'practice' | 'test'
/** What Mahacharya is asking the child to pick before the quiz starts. */
export type Step = 'grade' | 'subject'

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
  /** Set while Mahacharya is asking for the class or the subject. */
  step: Step | null
  grade: Grade | null
  subject: SubjectId | null
  /**
   * The Acharya on screen and talking: Mahacharya Ji while the class and subject are
   * chosen, then the subject's Acharya (he keeps General knowledge himself).
   */
  who: AcharyaId
}

type Input =
  | { kind: 'speech'; heard: Heard }
  | { kind: 'none' }
  | { kind: 'tap'; index: number }
  | { kind: 'text'; text: string }
  | { kind: 'cmd'; cmd: Command }

class Cancelled extends Error {}

/** What speaks: the browser's own voice (voice/speaker.ts) or Sarvam (voice/cloud.ts). */
export interface VoiceOut {
  /** `who` picks the Acharya's own voice where the voice service has one. */
  speak(text: string, lang: Lang, who?: AcharyaId): Promise<void>
  cancel(): void
  unlock(): void
  hasVoice(lang: Lang): boolean
  onSpeaking(fn: (speaking: boolean) => void): () => void
  onWord: (() => void) | null
  /** Loudness of the voice right now, 0..1, when it is known. */
  level?(): number
}

/** What listens: the browser's speech recognition or Sarvam. */
export interface VoiceIn {
  listen(lang: Lang, opts?: ListenOptions): Promise<Heard | null>
  finish(): void
  abort(): void
  /** The child's loudness right now, 0..1, when it is known. */
  level?(): number
}

export interface RunnerOptions {
  lang: Lang
  mode: Mode
  speaker: VoiceOut
  /** Defaults to the browser's speech recognition. */
  listener?: VoiceIn
  tapMode: boolean
  /** Already known ("play again"): Mahacharya doesn't ask for it. */
  grade?: Grade
  subject?: SubjectId
  /** Makes the questions once the class and subject are known. */
  build: (subject: SubjectId, grade: Grade) => Question[]
}

export class ExamRunner {
  private state: RunnerState
  private subs = new Set<() => void>()
  private listener: VoiceIn
  private meter = new MicMeter()
  private gen = 0
  private greeted = false
  private briefed = false
  private questions: Question[] = []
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
      step: null, grade: o.grade ?? null, subject: o.subject ?? null,
      who: o.subject ? teacherOf(o.subject).id : 'mahacharya',
    }
    // "Play again" or "Another subject": the child has already been greeted.
    this.greeted = o.grade !== undefined
    this.listener = o.listener ?? new Listener()
    this.unsubSpeaker = o.speaker.onSpeaking((v) => (this.speaking = v))
    o.speaker.onWord = () => (this.wordAt = performance.now())
  }

  /** Number of questions (0 until the class and subject are chosen). */
  get total() {
    return this.questions.length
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

  /** 0..1 loudness for the glow: the Acharya's voice while speaking, the child's while listening. */
  level(now: number): number {
    const p = this.state.phase
    if (this.speaking && this.o.speaker.level) return 0.3 + Math.min(0.7, this.o.speaker.level() * 1.2)
    if (this.speaking) {
      const word = Math.exp(-(now - this.wordAt) / 180)
      return 0.38 + 0.22 * Math.abs(Math.sin(now / 95) * Math.sin(now / 37)) + 0.3 * word
    }
    if (p === 'listening') {
      const mic = this.listener.level ? this.listener.level() : this.meter.level()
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
    if (!this.state.tapMode && !this.listener.level) void this.meter.start()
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

  /**
   * The one big button. While Mahacharya talks it cuts him short and opens the mic;
   * while listening it ends the child's turn (or turns the mic off if nothing was said);
   * when paused it opens the mic again.
   */
  talk() {
    if (this.dead) return
    const p = this.state.phase
    if (p === 'paused') return this.resume()
    if (p === 'error') return this.state.error === 'unsupported' ? this.useTaps() : this.resume()
    if (p === 'listening') {
      if (this.state.interim) this.listener.finish()
      else this.pause()
      return
    }
    if (p === 'intro' || p === 'speaking' || p === 'feedback') this.o.speaker.cancel()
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
    await this.o.speaker.speak(text, this.o.lang, this.state.who)
    this.check(gen)
  }

  /** Whether the Acharya talking is a woman (for Hindi verb forms). */
  private get fem() {
    return ACHARYA[this.state.who].female
  }

  private async loop(from: number) {
    const gen = ++this.gen
    const { lang, mode } = this.o
    try {
      if (!this.greeted) {
        this.set({ phase: 'intro' })
        await this.say(AGENT.hello[lang], gen)
        this.greeted = true
      }
      if (this.state.grade === null) await this.choose('grade', gen)
      if (this.state.subject === null) await this.choose('subject', gen)
      const grade = this.state.grade!
      const subject = this.state.subject!
      if (!this.questions.length) this.questions = this.o.build(subject, grade)
      if (!this.briefed) {
        // Mahacharya Ji has handed over: the subject's Acharya steps in and says hello.
        const teacher = teacherOf(subject)
        const fresh = this.state.who !== teacher.id
        this.set({ phase: 'intro', step: null, who: teacher.id })
        if (fresh) {
          await sleep(700) // the photo turns over to the new Acharya
          this.check(gen)
        }
        const known = this.o.grade !== undefined && this.o.subject !== undefined
        const lead = known
          ? AGENT.ready(lang, SUBJECT_TEXT[subject][lang].name, num(grade, lang)) + ' '
          : fresh
            ? AGENT.iAm(lang, teacher.name[lang]) + ' '
            : ''
        await this.say(lead + AGENT.brief(lang, num(this.total, lang), mode === 'test', teacher.female), gen)
        this.briefed = true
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

  /**
   * Ask for the class or the subject and wait until one is said or tapped.
   * Never gives up on its own: after three silences it pauses and waits for the big button.
   */
  private async choose(step: Step, gen: number) {
    const { lang } = this.o
    const names = SUBJECT_ORDER.map((id) => SUBJECT_TEXT[id][lang].name)
    const prompt = step === 'grade' ? AGENT.askGrade[lang] : AGENT.askSubject(lang, names)
    this.set({ step, question: null, phase: 'speaking', heard: '', interim: '', picked: null, verdict: null, caption: '' })
    await this.say(prompt, gen)
    let silent = 0
    for (;;) {
      const input = await this.listenOrTap(
        (t) => (step === 'grade' ? matchGrade([t]).grade !== null : matchSubject([t]).subject !== null),
        gen,
        step === 'grade' ? gradeHints(lang) : subjectHints(lang),
      )
      let picked: number | null = null
      let retry = step === 'grade' ? AGENT.sayGrade[lang] : AGENT.saySubject[lang]
      if (input.kind === 'tap') picked = input.index
      else if (input.kind === 'speech' || input.kind === 'text') {
        const heard = input.kind === 'speech' ? input.heard.alternatives : [input.text]
        if (step === 'grade') {
          const m = matchGrade(heard)
          this.set({ heard: m.said, interim: '' })
          if (m.grade !== null) picked = GRADES.indexOf(m.grade)
          else if (m.outOfRange) retry = AGENT.gradeRange[lang]
        } else {
          const m = matchSubject(heard)
          this.set({ heard: m.said, interim: '' })
          if (m.subject !== null) picked = SUBJECT_ORDER.indexOf(m.subject)
        }
        if (picked === null && detectCommand(heard[0] ?? '') === 'repeat') retry = prompt
      } else if (input.kind === 'cmd' && input.cmd === 'repeat') {
        retry = prompt
      } else if (input.kind === 'none') {
        silent++
        if (silent >= 3) {
          this.set({ phase: 'speaking' })
          await this.say(AGENT.wait[lang], gen)
          this.gen++ // ends this run; the big button starts a new one at the same step
          this.set({ phase: 'paused', caption: '' })
          throw new Cancelled()
        }
        retry = AGENT.noHearChoice[lang]
      }
      if (picked !== null) {
        this.set({ picked, phase: 'feedback' })
        sfx.correct()
        if (step === 'grade') {
          const grade = GRADES[picked]
          this.set({ grade })
          await this.say(AGENT.gradeOk(lang, num(grade, lang)), gen)
        } else {
          const subject = SUBJECT_ORDER[picked]
          const teacher = teacherOf(subject)
          const own = teacher.id === 'mahacharya'
          this.set({ subject })
          const pass = own ? '' : ' ' + AGENT.handover(lang, teacher.name[lang], names[picked], teacher.female)
          await this.say(AGENT.subjectOk(lang, names[picked], own) + pass, gen)
        }
        this.set({ step: null, picked: null, heard: '' })
        return
      }
      this.set({ phase: 'speaking' })
      await this.say(retry, gen)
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
    const q = this.questions[i]
    const { lang } = this.o
    this.set({ index: i, question: q, heard: '', interim: '', picked: null, verdict: null, phase: 'speaking', caption: '' })
    const t0 = performance.now()
    await this.say(this.questionSpeech(q, i), gen, false)
    let silent = 0
    let unclear = 0
    for (;;) {
      const input = await this.listenOrTap(
        (t) => {
          const ev = evaluate(q, [t], lang)
          return ev.type === 'answer' && (q.kind !== 'number' || ev.correct)
        },
        gen,
        answerHints(q, lang),
      )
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
        const again = q.kind === 'mcq' ? AGENT.chooseOne(lang, this.choiceList(q)) : q.kind === 'number' ? AGENT.sayNumber[lang] : AGENT.sayAgain(lang, this.fem)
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
      text = AGENT.neutral(lang, this.fem)
    }
    await this.say(text, gen)
    await sleep(mode === 'practice' ? 700 : 250)
    this.check(gen)
  }

  private listenOrTap(isComplete: (said: string) => boolean, gen: number, hints: string[] = []): Promise<Input> {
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
            isComplete,
            hints,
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
    const { lang } = this.o
    const grade = this.state.grade!
    const subject = this.state.subject!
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
