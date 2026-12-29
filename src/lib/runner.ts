import type { Lang, Paper, Question, QuestionResult, SubjectId, Grade, Verdict } from '../content/types'
import { GRADES } from '../content/types'
import { evaluate, detectCommand, type Command, type Evaluation } from '../voice/match'
import { finalNumber } from '../voice/numbers'
import { matchGrade, matchSubject, SUBJECT_ORDER } from '../voice/choose'
import { Listener, ListenFailure, type Heard, type ListenError, type ListenOptions } from '../voice/listener'
import { sleep, splitSentences } from '../voice/speaker'
import { answerHints, gradeHints, subjectHints } from '../voice/hints'
import { MicMeter } from '../voice/meter'
import { sfx } from '../voice/sfx'
import type { Chat, TalkRequest } from '../voice/talk'
import { AGENT, SUBJECT_TEXT, num } from './i18n'
import { recall, remember, toComeBack, type TalkRecord } from './record'
import { ACHARYA, teacherOf, type AcharyaId } from '../content/acharyas'
import { WONDERS } from '../content/wonders'
import { SCHOOL, emptyProfile, fullProfile, saidOf, understandLocal, type Field, type Profile, type Understood } from './about'
import { friendFor, placeFacts, placeWords, type PlaceAnswer } from './places'

/**
 * The quiz as a conversation. What is asked, whether an answer is right, when to give
 * a clue and when to move on are all decided here, deterministically, against the
 * answer key. Every question carries its Acharya's own lines (content/types.ts,
 * QuestionTalk): how they ask it, what they say to a right answer, a clue, a follow-up.
 * Sarvam's chat model (voice/talk.ts) may reword a line so it picks up what the child
 * actually said; the written line is said whenever the model is missing, fails or is slow.
 *
 * Each question: the Acharya asks it, never reading the choices out. Right: they answer
 * the child's words, ask one follow-up, listen, and only then give the fact. Wrong,
 * "I don't know" or something else: a clue that narrows it, and one more try; a second
 * miss: the answer and why, then the same follow-up. At the end there is no score: a
 * closing turn (one thing the child got right, one thing to come back to, "shall we talk
 * more?") and a record of what the child said, kept in this browser for next time.
 *
 * The test (`o.test`) is the other way round: Mahacharya Ji asks the class, then a paper
 * of all five subjects mixed, each question asked by its own subject's Acharya. No clue,
 * no follow-up, no "right" or "wrong" until the end; the child's clock runs only while it
 * is their turn to answer. At the end, Mahacharya Ji says how many were right and the
 * evaluation is on screen (screens/Evaluation.tsx).
 */

export type Phase = 'ready' | 'intro' | 'speaking' | 'thinking' | 'listening' | 'feedback' | 'paused' | 'done' | 'error'
export type Mode = 'practice' | 'test'
/** What Mahacharya is asking the child to pick before the quiz starts. */
export type Step = 'grade' | 'subject' | 'about'

/** One line of the conversation on screen. */
export interface Turn {
  by: 'acharya' | 'child'
  text: string
  /** Bumps on every new line, for animation keys. */
  n: number
}

export interface RunnerState {
  phase: Phase
  index: number
  question: Question | null
  /** Live words while the child is speaking. */
  interim: string
  /** What the Acharya understood the child to say. */
  heard: string
  picked: number | null
  verdict: Verdict | null
  /** The current question's answer is decided (the talk about it may go on). */
  settled: boolean
  /** A clue has been given for this question: the remaining choices may be shown. */
  clued: boolean
  /** Choices already tried and wrong, before the second try. */
  tried: number[]
  /** How the Acharya looks right now: pleased, or kind after a miss. */
  mood: 'happy' | 'kind' | null
  /** What the Acharya is saying right now. */
  caption: string
  /** The last few lines of the conversation, both sides, oldest first. */
  turns: Turn[]
  /** The Acharya's closing turn, once said. */
  closing: string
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
  /** The last talk on this subject and class, if this browser has one (for the record). */
  last: TalkRecord | null
  /** Questions carried over from last time, asked first. */
  carried: string[]
  /** The test only: its paper number, the child's clock, and whether the time ran out. */
  paper: number | null
  clock: TestClock | null
  outOfTime: boolean
}

/** The child's clock in a test. It runs only while it is their turn to answer. */
export interface TestClock {
  /** Answering time left, ms, for the whole test and for this question, as of `since` (or now, when stopped). */
  total: number
  question: number
  /** performance.now() when it started running; null while it is stopped (an Acharya is talking). */
  since: number | null
}

/** The test's settings (content/session.ts TEST). */
export interface TestOptions {
  /** The paper for a class (may load the questions first). */
  paper: (grade: Grade) => Paper | Promise<Paper>
  /** Answering time for one question and for the whole test, ms. */
  questionMs: number
  totalMs: number
}

type Input =
  | { kind: 'speech'; heard: Heard }
  | { kind: 'none' }
  | { kind: 'tap'; index: number }
  | { kind: 'text'; text: string }
  | { kind: 'cmd'; cmd: Command }
  /** The child's time ran out (a test). */
  | { kind: 'timeout' }

class Cancelled extends Error {}

/** The parts of a line, as the voice says them. */
const piecesOf = (raw: string) => raw.split('\n').flatMap(splitSentences)

/** What speaks: the browser's own voice (voice/speaker.ts) or Sarvam (voice/cloud.ts). */
export interface VoiceOut {
  /**
   * `who` picks the Acharya's own voice where the voice service has one. `keep` says
   * whether a sentence may be kept and reused for other children (not this child's own).
   * `pieces`: the parts of the line, each fetched by itself.
   */
  speak(text: string, lang: Lang, who?: AcharyaId, keep?: (sentence: string) => boolean, pieces?: string[]): Promise<void>
  /** Fetch a line that probably comes next, so it starts at once. */
  warm?(pieces: string[], lang: Lang, who?: AcharyaId, keep?: (sentence: string) => boolean): void
  cancel(): void
  unlock(): void
  hasVoice(lang: Lang): boolean
  onSpeaking(fn: (speaking: boolean) => void): () => void
  onWord: (() => void) | null
  /** Loudness of the voice right now, 0..1, when it is known. */
  level?(): number
  /** How much of the current line has been said, 0..1. */
  progress?(): number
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
  /** Already known ("tell me more", "another subject"): Mahacharya doesn't ask for it. */
  grade?: Grade
  subject?: SubjectId
  /** "Tell me more": the same Acharya carries straight on. */
  more?: boolean
  /** Makes the questions once the class and subject are known (questions to come back to first). May load them first. Not used in a test. */
  build?: (subject: SubjectId, grade: Grade) => Question[] | Promise<Question[]>
  /** A timed test of all subjects mixed, instead of a talk on one subject. */
  test?: TestOptions
  /** The opening: a story and the child's details by voice (lib/about.ts). Without it, Mahacharya Ji goes straight to the class. */
  about?: AboutOptions
  /** Rewords some of the Acharya's lines (Sarvam's chat model). Without it, every line is the written one. */
  chat?: Chat
  /** Keeps the record for next time (default: this browser's localStorage). */
  keep?: boolean
  /** Random numbers in [0, 1) for the opening's wording (tests pass their own). */
  rng?: () => number
  /** Away for less than this: straight on, without "let's carry on". */
  carryAfterMs?: number
  /** A talk cut short by a reload (`snapshot()`): it opens paused at the same place, and the big button goes on. */
  from?: SavedTalk
}

/** The opening, in order. Each step is done once; a pause, an error or a reload goes on with the step it was at. */
const OPENING = ['story', 'name', 'age', 'place', 'friend', 'school', 'siblings', 'home', 'mother', 'father', 'likes', 'dream', 'summary'] as const
/** The same for a child who comes back (Mahacharya Ji, 25 Dec 2026: not straight to the class): welcomed by name, a new story, a few new questions. */
const AGAIN = ['welcome', 'story', 'asks'] as const
type OpeningStep = (typeof OPENING)[number] | (typeof AGAIN)[number]
/** Drafts kept before 25 Dec 2026 have the step's number in this list. */
const OLD_STEPS: OpeningStep[] = ['story', 'name', 'age', 'place', 'friend', 'siblings', 'home', 'mother', 'father', 'likes', 'summary']
/** New questions for a child who comes back, each visit (and their school's name, if it isn't known). */
const ASKS = 3

/** How far the opening got: the next step, the next sentence of the story, and what the child has said so far. */
export interface OpeningDraft {
  step: OpeningStep | number
  storyAt: number
  /** Which story (AGENT.stories). */
  story?: number
  /** The opening of a child who has been here before. */
  again?: boolean
  /** What is still to be asked in it. */
  asks?: string[] | null
  /** The child's town in this talk's language, once it is known to be real. */
  town: string | null
  /** The question about the classmate from there, so it stays the same child after a pause. */
  friend: string | null
  profile: Profile
}

/** A talk as it was when the page went away: everything needed to go on from the same question. */
export interface SavedTalk {
  v: 1
  at: number
  lang: Lang
  test: boolean
  more: boolean
  state: Pick<RunnerState, 'index' | 'turns' | 'results' | 'grade' | 'subject' | 'who' | 'last' | 'carried' | 'paper' | 'clock' | 'tapMode' | 'question'>
  /** It was the child's turn on the test's clock. */
  onClock: boolean
  questions: Question[]
  greeted: boolean
  opened: boolean
  briefed: boolean
  met: boolean
  opening: OpeningDraft | null
  profile: Profile | null
  notes: string[]
  warmWords: string[]
  modelSaid: string[]
  lifeAsked: number[]
  clockFor: number
  stats: TalkStats
  /** The made-up classmate has been asked about. */
  friendDone?: boolean
}

/** What the opening needs (App passes it; tests pass their own). */
export interface AboutOptions {
  /** What this login already told Mahacharya Ji; null: ask. */
  known: Profile | null
  /** Keep the details (this browser and Supabase). */
  save: (p: Profile) => void
  /** An opening this child began and left (the X, a reload): it goes on from there. */
  draft?: OpeningDraft | null
  /** The story for this visit (lib/visits.ts), and what to do once it is told. */
  story?: number
  heard?: (story: number) => void
  /** They were here a moment ago: a welcome only, no second story and no more questions. */
  same?: boolean
  /** The place in what the child said, once it is known to be real (lib/places.ts findPlace). */
  place: (said: string, lang: Lang) => Promise<PlaceAnswer>
  /** Words to expect when the child says where they live (place names). */
  placeHints?: (lang: Lang) => Promise<string[]>
  /** Reads an answer with Sarvam's chat model (api/about.ts); null: use the rules (lib/about.ts `understandLocal`). */
  understand?: (ask: { lang: Lang; field: Field; asked: string; said: string; known: Profile }) => Promise<Understood | null>
}

/**
 * What happened in a talk, in numbers only (no words): for the admin panel
 * (lib/telemetry.ts). Kept apart from the state, so counting never re-renders anything.
 */
export interface TalkStats {
  /** Lines the Acharya said, and their characters (what Sarvam's voice bills). */
  acharyaLines: number
  acharyaChars: number
  /** Times the child answered: by voice, or by touching / typing. */
  voiceTurns: number
  tapTurns: number
  /** Words the child said by voice. */
  childWords: number
  /** Listening turns where nothing was heard. */
  silences: number
  /** Answers heard but not understood. */
  unclear: number
  /** "Say it again" (spoken or the button). */
  repeats: number
  /** Time spent listening to the child, ms. */
  listenMs: number
  /** Lines asked of the chat model, and how many it worded (the rest were the written line). */
  chatAsked: number
  chatUsed: number
  /**
   * The same, per Acharya (who was speaking, or on screen while the child answered), so the
   * admin panel can say which Acharya's voice costs what. Only those who took part.
   */
  by: Partial<Record<AcharyaId, AcharyaStats>>
}

/** One Acharya's share of a talk (TalkStats.by). */
export interface AcharyaStats {
  lines: number
  chars: number
  listenMs: number
  chatAsked: number
  chatUsed: number
}

/** Things the child said, for the goodbye: at most this many, this long. */
const NOTES = 4
const NOTE_LEN = 120
const TURNS = 4

export class ExamRunner {
  private state: RunnerState
  private subs = new Set<() => void>()
  private listener: VoiceIn
  private meter = new MicMeter()
  private gen = 0
  private greeted = false
  /** The opening (story, details, summary) is done, or not wanted ("Tell me more", "Another subject", no `about`). */
  private opened = false
  /** What the child told Mahacharya Ji in the opening (for the record of this talk). */
  private profile: Profile | null = null
  private briefed = false
  /** The subject's Acharya has said hello and asked their warm-up question (only the question is repeated after a pause). */
  private met = false
  /** Where the opening is: the next step, which story and its next sentence, the child's town. */
  private openAt = 0
  private story = 0
  private storyAt = 0
  /** A child who has been here before, and the questions still to ask them this time. */
  private again = false
  private asks: string[] | null = null
  private town: string | null = null
  private friend: string | null = null
  /** The story is being told: an interruption notes how far it got. */
  private telling = false
  /** The line being said when the talk was cut short: its parts, and how many the child had heard in full. */
  private cut: { parts: string[]; heard: number } | null = null
  private line: string[] = []
  /** Wordings picked at random, kept for the talk: asked again, a question sounds the same (and is already fetched). */
  private picks = new Map<string, string>()
  private friendDone = false
  /** What to say about the last answer, in front of the next question; not after a pause. */
  private ack = ''
  /** When the child looked away (another tab or app), and whether their clock was running. */
  private gone: { at: number; onClock: boolean } | null = null
  /** Going on after being away: say so before the question. */
  private carry = false
  private backAt = -Infinity
  /** The tap that starts or restores a talk has unlocked the sound. */
  private unlocked = false
  private questions: Question[] = []
  private queued: Input | null = null
  private pending: ((i: Input) => void) | null = null
  private speaking = false
  private wordAt = 0
  private soundAt = -Infinity
  private turnN = 0
  private unsubSpeaker: () => void
  /** Set once the child leaves the quiz: nothing may speak or listen after this. */
  private dead = false
  /** Requests to the chat model still out; cancelled when the child stops or leaves. */
  private asking = new Set<AbortController>()
  /** What the child told the Acharya in their own words (warm-up and follow-ups). */
  private notes: string[] = []
  private warmWords: string[] = []
  private stats: TalkStats = { acharyaLines: 0, acharyaChars: 0, voiceTurns: 0, tapTurns: 0, childWords: 0, silences: 0, unclear: 0, repeats: 0, listenMs: 0, chatAsked: 0, chatUsed: 0, by: {} }
  /** The test question whose time is on the clock (asking it again after a microphone error keeps its time). */
  private clockFor = -1

  constructor(private o: RunnerOptions) {
    this.state = {
      phase: 'ready', index: 0, question: null, interim: '', heard: '', picked: null, verdict: null,
      settled: false, clued: false, tried: [], mood: null,
      caption: '', turns: [], closing: '', results: [], error: null, tapMode: o.tapMode,
      step: null, grade: o.grade ?? null, subject: o.subject ?? null,
      who: o.subject ? teacherOf(o.subject).id : 'mahacharya',
      last: null, carried: [],
      paper: null, clock: null, outOfTime: false,
    }
    // "Tell me more" or "Another subject": the child has already been greeted.
    this.greeted = o.grade !== undefined
    this.opened = o.grade !== undefined || !o.about
    this.again = !!o.about?.known?.name
    this.story = o.about?.story ?? 0
    const d = o.about?.draft
    // A first opening left after its details were saved is done: `known` has them now.
    if (d && !this.opened && !!d.again === this.again) {
      this.takeUp(d)
      this.profile = fullProfile(d.profile)
    }
    if (o.from) this.restore(o.from)
    this.listener = o.listener ?? new Listener()
    this.unsubSpeaker = o.speaker.onSpeaking((v) => (this.speaking = v))
    o.speaker.onWord = () => (this.wordAt = performance.now())
  }

  /** Go on with an opening from where it was left. */
  private takeUp(d: OpeningDraft) {
    // One kept before the second kind existed: only a child without a profile had steps to go on with.
    this.again = d.again ?? (!!this.o.about?.known?.name && !d.step)
    const step = typeof d.step === 'number' ? OLD_STEPS[d.step] : d.step
    this.openAt = Math.max(0, this.steps.indexOf(step))
    this.story = d.story ?? 0
    this.storyAt = d.storyAt
    this.asks = d.asks ?? null
    this.town = d.town
    this.friend = d.friend ?? null
    this.profile ??= d.profile ? fullProfile(d.profile) : null
  }

  /** The steps of this child's opening. */
  private get steps(): readonly OpeningStep[] {
    return this.again ? AGAIN : OPENING
  }

  /** The language of this talk. */
  get lang() {
    return this.o.lang
  }

  /** Number of questions (0 until the class and subject are chosen). */
  get total() {
    return this.questions.length
  }

  /** The questions, in order (a test's paper, for the evaluation). */
  get paperQuestions(): Question[] {
    return this.questions
  }

  /** What the child told Mahacharya Ji in the opening (or last time), if anything. */
  get aboutChild(): Profile | null {
    return this.profile
  }

  /** A timed test of all subjects (not a talk on one). */
  get testing() {
    return !!this.o.test
  }

  /** The test's full answering times, ms (for the clock on screen). */
  get times(): { total: number; question: number } | null {
    return this.o.test ? { total: this.o.test.totalMs, question: this.o.test.questionMs } : null
  }

  subscribe = (fn: () => void) => {
    this.subs.add(fn)
    return () => {
      this.subs.delete(fn)
    }
  }

  getState = () => this.state

  /** The talk so far in numbers (a copy). */
  getStats = (): TalkStats => ({
    ...this.stats,
    by: Object.fromEntries(Object.entries(this.stats.by).map(([k, v]) => [k, { ...v }])) as TalkStats['by'],
  })

  /** This Acharya's numbers in this talk (made on first use). */
  private mine(who: AcharyaId): AcharyaStats {
    return (this.stats.by[who] ??= { lines: 0, chars: 0, listenMs: 0, chatAsked: 0, chatUsed: 0 })
  }

  private set(patch: Partial<RunnerState>) {
    this.state = { ...this.state, ...patch }
    this.subs.forEach((fn) => fn())
  }

  /** Add a line to the conversation on screen. */
  private turn(by: Turn['by'], text: string) {
    const t = text.trim()
    if (!t) return
    this.set({ turns: [...this.state.turns, { by, text: t, n: ++this.turnN }].slice(-TURNS) })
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

  /** How much of the Acharya's latest line has been said, 0..1: the scroll writes it in step. All of it once they stop. */
  said(): number {
    return this.speaking ? (this.o.speaker.progress?.() ?? 1) : 1
  }

  get isSpeaking() {
    return this.speaking
  }

  // ---- controls -----------------------------------------------------------

  /** Call from the Start tap: unlocks audio, then runs the quiz. */
  start() {
    if (this.dead) return
    this.unlock()
    void this.loop(0)
  }

  private unlock() {
    if (this.unlocked) return
    this.unlocked = true
    this.o.speaker.unlock()
    if (!this.state.tapMode && !this.listener.level) void this.meter.start()
  }

  pause() {
    if (this.state.phase === 'done' || this.state.phase === 'paused') return
    this.interrupt()
    this.set({ phase: 'paused' })
  }

  resume() {
    if (this.dead || (this.state.phase !== 'paused' && this.state.phase !== 'error')) return
    this.gone = null
    this.unlock()
    this.set({ error: null })
    void this.loop(this.state.index)
  }

  /**
   * The child is looking at something else (another tab, another app): stop talking and
   * listening at once. Aryan, 23 Dec 2026: the talk went on by itself while he was in another
   * window, took the silence for answers, and began again from the story.
   */
  away() {
    const p = this.state.phase
    if (this.dead || this.gone || p === 'ready' || p === 'paused' || p === 'error') return
    // The talk is over: only the goodbye is cut short.
    if (p === 'done') return this.o.speaker.cancel()
    const onClock = this.state.clock?.since != null
    this.interrupt()
    this.set({ phase: 'paused' })
    this.gone = { at: performance.now(), onClock }
  }

  /** They are back: go on with the same question. In a test, time away on the child's own turn still counts (at most that question's time). */
  back() {
    const g = this.gone
    if (!g || this.dead) return
    this.gone = null
    if (this.state.phase !== 'paused') return
    const ms = performance.now() - g.at
    if (g.onClock) this.spend(ms)
    // A glance elsewhere needs no words about it.
    this.carry = ms >= (this.o.carryAfterMs ?? 15_000)
    this.backAt = performance.now()
    this.resume()
  }

  private spend(ms: number) {
    const c = this.state.clock
    if (!c) return
    const used = Math.min(Math.max(0, ms), c.question)
    this.set({ clock: { total: Math.max(0, c.total - used), question: c.question - used, since: null } })
  }

  /** The talk as it is now, to go on after a reload; null when there is nothing to go on with. */
  snapshot(): SavedTalk | null {
    const s = this.state
    if (this.dead || s.phase === 'ready' || s.phase === 'done') return null
    const c = s.clock
    const used = c?.since != null ? performance.now() - c.since : 0
    return {
      v: 1, at: Date.now(), lang: this.o.lang, test: this.testing, more: !!this.o.more,
      state: {
        index: s.index, turns: s.turns, results: s.results, grade: s.grade, subject: s.subject, who: s.who, last: s.last, carried: s.carried,
        paper: s.paper, tapMode: s.tapMode, question: s.question,
        clock: c && { total: Math.max(0, c.total - used), question: Math.max(0, c.question - used), since: null },
      },
      onClock: c?.since != null || !!this.gone?.onClock,
      questions: this.questions, greeted: this.greeted, opened: this.opened, briefed: this.briefed, met: this.met,
      opening: this.opened
        ? null
        : { step: this.steps[Math.min(this.openAt, this.steps.length - 1)], storyAt: this.telling ? this.storyNow() : this.storyAt, story: this.story, again: this.again, asks: this.asks, town: this.town, friend: this.friend, profile: this.profile ?? fullProfile(this.o.about?.known ?? emptyProfile(this.o.lang)) },
      profile: this.profile, notes: this.notes, warmWords: this.warmWords, modelSaid: [...this.modelSaid], lifeAsked: [...this.lifeAsked],
      clockFor: this.clockFor, stats: this.getStats(), friendDone: this.friendDone,
    }
  }

  private restore(f: SavedTalk) {
    this.state = { ...this.state, ...f.state, phase: 'paused' }
    this.turnN = Math.max(0, ...f.state.turns.map((t) => t.n))
    this.questions = f.questions
    this.greeted = f.greeted
    this.opened = f.opened
    this.briefed = f.briefed
    this.met = f.met
    this.profile = f.profile && fullProfile(f.profile)
    if (f.opening) this.takeUp(f.opening)
    this.notes = f.notes
    this.warmWords = f.warmWords
    this.modelSaid = new Set(f.modelSaid)
    this.lifeAsked = new Set(f.lifeAsked)
    this.clockFor = f.clockFor
    this.stats = f.stats
    // Reloading doesn't stop a test's clock on the child's turn.
    if (f.onClock) this.spend(Date.now() - f.at)
    this.carry = true
    this.friendDone = !!f.friendDone
  }

  useTaps() {
    if (this.dead) return
    this.gone = null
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
   * The one big button. While the Acharya talks it cuts them short and opens the mic;
   * while listening it ends the child's turn (or turns the mic off if nothing was said);
   * when paused it opens the mic again.
   */
  talk() {
    // The tap that brought the child back to this window isn't "I'm done": they'd miss the question.
    if (this.dead || performance.now() - this.backAt < 700) return
    const p = this.state.phase
    if (p === 'paused') return this.gone ? this.back() : this.resume()
    if (p === 'error') return this.state.error === 'unsupported' ? this.useTaps() : this.resume()
    if (p === 'listening') {
      // In a test the clock can't be stopped: the button only ends the child's turn.
      if (this.state.interim || (this.o.test && !this.state.step)) this.listener.finish()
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
    this.ack = ''
    if (this.line.length) this.cut = { parts: this.line, heard: this.heardOf(this.line) }
    if (this.telling) this.storyAt = this.storyNow()
    this.telling = false
    this.queued = null
    const p = this.pending
    this.pending = null
    p?.({ kind: 'none' })
    this.o.speaker.cancel()
    this.listener.abort()
    this.asking.forEach((c) => c.abort())
    this.asking.clear()
  }

  // ---- flow ---------------------------------------------------------------

  private check(gen: number) {
    if (gen !== this.gen || this.dead) throw new Cancelled()
  }

  /** How many of a line's parts the child has heard to the end. */
  private heardOf(parts: string[]): number {
    let at = this.said() * parts.reduce((n, x) => n + x.length, 0)
    let i = 0
    while (i < parts.length && at >= parts[i].length * 0.95) at -= parts[i++].length
    return i
  }

  /** A line after an interruption, without what the child already heard of it; its last part (the question) always. */
  private rest(parts: string[]): string[] {
    const cut = this.cut
    if (!cut) return parts
    const heard = new Set(cut.parts.slice(0, cut.heard))
    let i = 0
    while (i < parts.length - 1 && heard.has(parts[i])) i++
    return parts.slice(i)
  }

  /**
   * Say a line; it also goes into the conversation on screen. A "\n" in it parts things that
   * belong to different moments (a word about the last answer, then the next question): each
   * is fetched by itself, so the question can be ready before the answer is in.
   */
  private async say(raw: string, gen: number, bridge = false) {
    this.check(gen)
    if (!raw) return
    const parts = this.rest(piecesOf(raw))
    // "Let's carry on" comes before the line that was cut.
    if (!bridge) this.cut = null
    const text = parts.join(' ')
    this.line = bridge ? [] : parts
    this.set({ caption: text })
    this.turn('acharya', text)
    this.stats.acharyaLines++
    this.stats.acharyaChars += text.length
    const me = this.mine(this.state.who)
    me.lines++
    me.chars += text.length
    await this.o.speaker.speak(text, this.o.lang, this.state.who, this.keepable, parts)
    this.check(gen)
  }

  /** Fetch what is likely to be said next, while the child is listening or talking. */
  private prep(raw: string, who: AcharyaId = this.state.who) {
    if (raw) this.o.speaker.warm?.(piecesOf(raw), this.o.lang, who, this.keepable)
  }

  /** Sentences of the chat model's lines to this child (see `keepable`). */
  private modelSaid = new Set<string>()

  /**
   * Whether a sentence may be kept and reused for every child (api/tts.ts buys each one
   * from Sarvam once). Not if it is this child's own: it has their name in it, or the
   * chat model wrote it for them. Everything scripted (the story, the questions, the
   * town facts, the clues) is the same for every child, so it is kept.
   */
  readonly keepable = (sentence: string): boolean => {
    for (const s of this.modelSaid) if (sentence.includes(s)) return false
    const name = this.profile?.name?.trim()
    if (!name) return true
    const words = new Set(sentence.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u))
    return !name.toLowerCase().split(/\s+/).some((w) => w && words.has(w))
  }

  /** Whether the Acharya talking is a woman (for Hindi verb forms). */
  private get fem() {
    return ACHARYA[this.state.who].female
  }

  /** Whether the Acharya asks follow-up questions: only when they can hear the answer. */
  private get chatty() {
    return this.o.mode === 'practice' && !this.state.tapMode
  }

  /**
   * Start asking the chat model for a line. Resolves to `fallback` (the written line) when
   * there is no model, it fails, or it is slow (voice/talk.ts gives up after a few seconds).
   */
  private worded(req: Omit<TalkRequest, 'lang' | 'who' | 'grade' | 'subject'>, fallback: string): Promise<string> {
    const { chat, mode, lang } = this.o
    const { grade, subject, who } = this.state
    if (!chat || mode !== 'practice' || grade === null || subject === null) return Promise.resolve(fallback)
    const ctl = new AbortController()
    this.asking.add(ctl)
    this.stats.chatAsked++
    const me = this.mine(who)
    me.chatAsked++
    return chat({ ...req, lang, who, grade, subject }, ctl.signal)
      .then((line) => {
        if (line) {
          this.stats.chatUsed++
          me.chatUsed++
          for (const s of line.split(/(?<=[.!?।])\s+/)) if (s.trim()) this.modelSaid.add(s.trim())
          // Its voice is made while the Acharya is still saying the words before it.
          if (!ctl.signal.aborted) this.prep(line, who)
        }
        return line || fallback
      })
      .catch(() => fallback)
      .finally(() => this.asking.delete(ctl))
  }

  /** Wait for a worded line, showing "thinking" if it isn't there yet. */
  private async await<T>(line: Promise<T>, gen: number): Promise<T> {
    let ready = false
    void line.then(() => (ready = true))
    await Promise.resolve()
    if (!ready) this.set({ phase: 'thinking' })
    const text = await line
    this.check(gen)
    return text
  }

  private note(said: string) {
    const s = said.trim().slice(0, NOTE_LEN)
    if (s) this.notes = [...this.notes, s].slice(-NOTES)
  }

  private async loop(from: number) {
    const gen = ++this.gen
    const { lang } = this.o
    try {
      if (!this.greeted) {
        this.set({ phase: 'intro' })
        await this.say((this.o.test ? AGENT.testHello : AGENT.hello)[lang], gen, true)
        this.greeted = true
        // An opening begun and left: on from there, not from the story again.
        if (!this.opened && (this.openAt || this.storyAt)) {
          await this.say(this.carryLine(), gen, true)
        }
      } else if (this.carry) {
        this.set({ phase: 'intro' })
        await this.say(AGENT.carryOn(lang), gen, true)
      }
      this.carry = false
      if (!this.opened) {
        await this.opening(gen)
        this.opened = true
      }
      if (this.state.grade === null) await this.choose('grade', gen)
      if (this.o.test) return await this.runTest(gen)
      if (this.state.subject === null) await this.choose('subject', gen)
      const grade = this.state.grade!
      const subject = this.state.subject!
      if (!this.questions.length) {
        const slot = this.o.keep === false ? null : recall(subject, grade)
        const built = await this.o.build!(subject, grade)
        this.check(gen)
        this.questions = built
        const back = new Set((slot?.last.comeBack ?? []).map((q) => q.prompt.en))
        this.set({ last: slot?.last ?? null, carried: this.questions.filter((q) => back.has(q.prompt.en)).map((q) => q.id) })
      }
      if (!this.briefed) await this.meet(gen)
      for (let i = from; i < this.total; i++) {
        if (this.state.results.length > i) continue
        // One life question in a talk, before the 4th question.
        if (i === 3) await this.askLife(i, subject, gen)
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

  /** The topic of a question in this talk's language ("the biggest ocean"), or its answer. */
  private topicOf(q: Question): string {
    return q.talk?.topic[this.o.lang] ?? this.answerText(q)
  }

  /**
   * Mahacharya Ji has handed over: the subject's Acharya steps in. The first time, they
   * ask the child one small thing about themselves and answer it. Another day, they pick
   * up what they said they would come back to. "Tell me more": they simply carry on.
   */
  private async meet(gen: number) {
    const { lang, mode } = this.o
    const subject = this.state.subject!
    const teacher = teacherOf(subject)
    const fresh = this.state.who !== teacher.id
    this.set({ phase: 'intro', step: null, who: teacher.id, picked: null, mood: null })
    if (fresh) {
      await sleep(450) // the scene turns to the new Acharya's world
      this.check(gen)
    }
    // Something to wonder at, first (Aryan, 20 Dec 2026: "when someone picks a subject, they can tell an interesting fact").
    const wonders = WONDERS[subject]
    const wonder = wonders?.length ? this.pick('wonder', () => wonders[Math.floor(Math.random() * wonders.length)][lang]) + '\n' : ''
    const hello = this.met ? '' : (fresh || this.cut ? AGENT.iAm(lang, teacher.name[lang]) + '\n' : '') + wonder
    const brief = AGENT.brief(lang, num(this.total, lang), mode === 'test', teacher.female)
    const first = this.questions.find((q) => this.state.carried.includes(q.id))
    if (this.o.more) {
      await this.say(AGENT.keepGoing(lang, first ? this.topicOf(first) : ''), gen)
    } else if (first) {
      await this.say(hello + AGENT.welcomeBack(lang, this.topicOf(first)), gen)
    } else if (!this.chatty || this.warmWords.length) {
      // No microphone, or they had answered already when the talk was cut short.
      await this.say(hello + brief, gen)
    } else {
      // A line about the child before any question: what they like, in the Acharya's own world.
      const asked = teacher.warmUp[lang]
      await this.say(hello + asked, gen)
      this.met = true
      this.prep(brief)
      if (this.questions[0]) this.prep(this.questionSpeech(this.questions[0], 0))
      const said = await this.hearFree(gen)
      if (said) {
        this.note(said)
        this.warmWords.push(said)
        const line = await this.await(this.worded({ kind: 'open', asked, said }, AGENT.openOk[lang]), gen)
        this.set({ phase: 'intro' })
        await this.say(line + '\n' + brief, gen)
      } else {
        this.set({ phase: 'intro' })
        await this.say(brief, gen)
      }
    }
    this.briefed = true
  }

  /**
   * The opening (Mahacharya Ji, 20 Dec 2026: before the class or subject, "start the game":
   * a story, then the child's name, age, home, brothers and sisters and who lives with
   * them, and a summary of what was noted). One of our own places gets one or two facts, any
   * other real one is only said back (lib/places.ts). Then a made-up child "from your town" (for
   * now) and "Do you know them?". Silence never stops it: a question goes unanswered and the next
   * one comes. The details are asked once per login; a child he has met before is welcomed by
   * name, hears a new story and is asked a few new things (his call of 25 Dec 2026: "which
   * class?" came too soon), unless they were here a moment ago.
   */
  private async opening(gen: number) {
    const a = this.o.about
    if (!a) return
    this.set({ phase: 'intro', step: 'about', question: null })
    // Filled in as the child answers; `keepable` needs the name as soon as it is said back.
    const p = (this.profile ??= this.again ? fullProfile(a.known!) : emptyProfile(this.o.lang))
    const steps = this.steps
    while (this.openAt < steps.length) {
      this.prepAfter(steps[this.openAt])
      await this.openingStep(steps[this.openAt], p, gen)
      this.openAt++
    }
    this.set({ phase: 'intro', step: null })
  }

  /** The story from here on, in the pieces the voice says (so nothing is bought again after a pause). */
  private storyLeft(): string[] {
    const all = AGENT.stories[this.o.lang]
    return splitSentences(all[this.story % all.length]).slice(this.storyAt)
  }

  /** The piece of the story being said right now: where it goes on after an interruption (the next one once this is nearly over). */
  private storyNow(): number {
    const left = this.storyLeft()
    let at = this.said() * left.reduce((n, x) => n + x.length, 0)
    let i = 0
    while (i < left.length && at > left[i].length * 0.8) at -= left[i++].length
    return this.storyAt + i
  }

  /** "Let's carry on", by name once he knows it. */
  private carryLine(): string {
    const line = AGENT.carryOn(this.o.lang, this.profile?.name ?? null)
    if (this.profile?.name) this.ownLines(line)
    return line
  }

  /** The words about the last answer, once, in front of the next question. */
  private led(question: string): string {
    const a = this.ack
    this.ack = ''
    return a ? a + '\n' + question : question
  }

  private async openingStep(step: OpeningStep, p: Profile, gen: number) {
    const a = this.o.about!
    const { lang } = this.o
    switch (step) {
      case 'welcome': {
        // "Last time you told me…": one or two things they said, chosen at random.
        const line = this.pick('welcome', () => AGENT.welcomeKnown(lang, p.name!, this.remembered(p)))
        this.ownLines(line)
        await this.say(line, gen)
        if (a.same) this.openAt = this.steps.length
        return
      }
      case 'story': {
        for (;;) {
          const text = this.storyLeft().join(' ')
          if (!text) break
          // "Speaking", so the skip and "say it again" buttons work on it too.
          this.set({ phase: 'speaking' })
          this.telling = true
          await this.say(text, gen)
          this.telling = false
          const cmd = this.queued?.kind === 'cmd' ? this.queued.cmd : null
          this.queued = null
          if (cmd !== 'repeat') break
          this.storyAt = 0
        }
        a.heard?.(this.story)
        return
      }
      case 'asks':
        return this.askMore(p, gen)
      case 'school':
        return this.askSchool(p, gen)
      case 'dream': {
        // The summary comes next and is long and new: have it made while they answer this.
        const sum = AGENT.summary(lang, { ...p, place: this.town })
        this.ownLines(sum)
        this.prep(sum)
        return this.askVisit('dream', p, gen)
      }
      case 'name': {
        Object.assign(p, await this.askDetail('name', this.way('askName'), p, gen))
        this.ack = p.name ? AGENT.nameOk(lang, p.name) : AGENT.metYou[lang]
        return
      }
      case 'age': {
        Object.assign(p, await this.askDetail('age', this.led(this.way('askAge')), p, gen))
        if (p.age !== null) this.ack = AGENT.ageOk(lang, num(p.age, lang))
        return
      }
      case 'place':
        return this.askTown(p, gen)
      case 'friend': {
        // A child from the same place, made up for now; any class from 2 to 6. Only from a real place.
        if (!this.town || this.friendDone) return
        if (!this.friend) {
          const f = friendFor(p.name)
          const grade = num(GRADES[Math.floor(Math.random() * GRADES.length)], lang)
          this.friend = AGENT.friend(lang, f.name[lang], f.female, grade, this.town)
        }
        const asked = this.friend
        this.set({ phase: 'speaking' })
        await this.say(asked, gen)
        const reply = await this.hearFree(gen, asked)
        this.friendDone = true
        if (reply) {
          this.set({ phase: 'speaking' })
          await this.say(/\b(?:yes|yeah|yep|haan|ha|han|ji)\b|हाँ|हां|जी|जानता|जानती|पहचान|হ্যাঁ|চিনি|জানি/i.test(reply) && !/\b(?:no|nahi|nahin)\b|नहीं|না/i.test(reply) ? AGENT.friendYes[lang] : AGENT.friendNo[lang], gen)
        }
        return
      }
      case 'siblings': {
        const said = await this.askDetail('siblings', this.led(this.way('askSiblings')), p, gen)
        Object.assign(p, said)
        const n = p.siblings ?? (p.brothers ?? 0) + (p.sisters ?? 0)
        if (said) this.ack = (n ? AGENT.siblingsOk : AGENT.siblingsNone)[lang]
        return
      }
      case 'home':
      case 'mother':
      case 'father':
      case 'likes': {
        const key = ({ home: 'askHome', mother: 'askMother', father: 'askFather', likes: 'askLikes' } as const)[step]
        const said = await this.askDetail(step, this.led(this.way(key)), p, gen)
        Object.assign(p, said)
        // A word for the answer, in front of the next question (the parents together, after the father).
        if (step === 'likes' && p.likes) this.ack = AGENT.likesOk[lang]
        else if (step === 'home' && said) this.ack = AGENT.homeOk[lang]
        else if (step === 'father' && (p.mother || p.father)) this.ack = AGENT.parentsOk[lang]
        return
      }
      case 'summary': {
        a.save(p)
        this.set({ phase: 'intro', step: null })
        // The summary is this child's own (their details): never kept for other children.
        const said = AGENT.summary(lang, { ...p, place: this.town })
        this.ownLines(said)
        await this.say(this.led(said), gen)
      }
    }
  }

  /**
   * Where the child lives. A name that isn't a real place is asked about once more, and then
   * left: nothing is said about it, and no one "lives there" (Aryan, 23 Dec 2026). The child's
   * words stay in the profile without a `placeId`, for the admins to see.
   */
  private async askTown(p: Profile, gen: number) {
    const a = this.o.about!
    const { lang } = this.o
    // Found already (the talk was cut short while its facts were being told).
    if (this.town) return
    const hints = a.placeHints ? await a.placeHints(lang).catch(() => []) : []
    this.check(gen)
    let q = this.led(this.way('askPlace'))
    for (let tries = 0; tries < 2; tries++) {
      const said = (await this.askDetail('place', q, p, gen, hints))?.place ?? ''
      if (!said) return
      p.place = said.slice(0, 60)
      p.placeId = null
      const found = await this.await(a.place(said, lang).catch(() => null), gen)
      this.set({ phase: 'speaking' })
      if (found?.place) {
        this.town = found.place.name[lang]
        p.place = found.place.name.en
        p.placeId = found.place.id
        const facts = placeFacts(found.place, lang, 2).join(' ')
        return this.say(facts ? AGENT.placeKnown(lang, this.town, facts) : AGENT.placeReal(lang, this.town), gen)
      }
      if (!found) return this.say(AGENT.placeUnsure[lang], gen)
      if (tries) return this.say(AGENT.placeGiveUp[lang], gen)
      q = AGENT.placeNotFound(lang, placeWords(said))
      this.ownLines(q)
    }
  }

  /** The name of their school; a child who doesn't go to one isn't asked again. */
  private async askSchool(p: Profile, gen: number) {
    const { lang } = this.o
    const said = await this.askDetail('school', this.led(this.way('askSchool')), p, gen)
    if (said?.school === undefined) return
    p.school = said.school
    if (!p.school) return void (this.ack = AGENT.schoolNone[lang])
    this.ack = AGENT.schoolOk(lang, p.school)
    this.ownLines(this.ack)
  }

  /** One of the things Mahacharya Ji asks about a child's life (AGENT.visit), and his word for the answer. */
  private async askVisit(k: string, p: Profile, gen: number) {
    const { lang } = this.o
    const q = AGENT.visit.find((x) => x.k === k)
    if (!q) return
    this.prep(q.ok[lang])
    const next = AGENT.visit.find((x) => x.k === this.asks?.[1])
    this.prep(next ? next[lang] : this.asks ? AGENT.visitDone[lang] : '')
    const heard = await this.askAbout(this.led(q[lang]), gen)
    const cmd = heard && detectCommand(heard)
    const said = cmd === 'dontknow' || cmd === 'skip' ? null : saidOf(heard, 120)
    if (said) p.more = [...p.more.filter((m) => m.k !== k), { k, said }]
    this.ack = said ? q.ok[lang] : heard ? AGENT.visitPass[lang] : ''
  }

  /** A child who is back: their school, if he doesn't know it, and a few things they haven't told him yet (then the ones told longest ago). */
  private async askMore(p: Profile, gen: number) {
    // Without a microphone each one would have to be typed: not before they can start.
    if (this.state.tapMode) return
    const { lang } = this.o
    if (!this.asks) {
      const told = p.more.map((m) => m.k)
      const all = AGENT.visit.map((q) => q.k)
      const fresh = all.filter((k) => !told.includes(k))
      const rng = this.o.rng ?? Math.random
      const picked: string[] = []
      while (picked.length < ASKS && fresh.length) picked.push(fresh.splice(Math.floor(rng() * fresh.length) % fresh.length, 1)[0])
      for (const k of told) if (picked.length < ASKS && all.includes(k)) picked.push(k)
      this.asks = [...(p.school === null ? [SCHOOL] : []), ...picked]
      this.ack = AGENT.visitLead[lang]
    }
    while (this.asks.length) {
      if (this.asks[0] === SCHOOL) await this.askSchool(p, gen)
      else await this.askVisit(this.asks[0], p, gen)
      this.asks = this.asks.slice(1)
      this.o.about!.save({ ...p })
    }
    this.set({ phase: 'intro', step: null })
    await this.say(this.led(AGENT.visitDone[lang]), gen)
  }

  /** One of the ways to ask an opening question (`AGENT[key]` and `AGENT[key + 'Ways']`), at random. */
  private way(key: 'askName' | 'askAge' | 'askPlace' | 'askSchool' | 'askSiblings' | 'askHome' | 'askMother' | 'askFather' | 'askLikes'): string {
    const { lang } = this.o
    const all = [AGENT[key][lang], ...AGENT[`${key}Ways`][lang]]
    return this.pick(key, () => all[Math.min(all.length - 1, Math.floor((this.o.rng ?? Math.random)() * all.length))])
  }

  /** Something chosen at random, the same one for the rest of the talk. */
  private pick(key: string, choose: () => string): string {
    const had = this.picks.get(key)
    if (had) return had
    const x = choose()
    this.picks.set(key, x)
    return x
  }

  /** While one opening question is being answered: the next one, and what may be said about this answer. */
  private prepAfter(step: OpeningStep) {
    const { lang } = this.o
    const say: Partial<Record<OpeningStep, string[]>> = {
      name: [this.way('askAge')], age: [this.way('askPlace')],
      place: [this.way('askSchool')], friend: [AGENT.friendYes[lang], AGENT.friendNo[lang], this.way('askSchool')],
      school: [this.way('askSiblings')], siblings: [AGENT.siblingsOk[lang], AGENT.siblingsNone[lang], this.way('askHome')],
      home: [AGENT.homeOk[lang], this.way('askMother')], mother: [this.way('askFather')],
      father: [AGENT.parentsOk[lang], this.way('askLikes')], likes: [AGENT.likesOk[lang], AGENT.visit.find((x) => x.k === 'dream')?.[lang] ?? ''],
      dream: [AGENT.visit.find((x) => x.k === 'dream')?.ok[lang] ?? ''],
      summary: [AGENT.askGrade[lang]], story: this.again ? [] : [this.way('askName')],
    }
    say[step]?.forEach((x) => this.prep(x))
  }

  /** One or two things a child told Mahacharya Ji last time, for "Last time you told me…". */
  private remembered(p: Profile): Partial<Profile> {
    const can: Partial<Profile>[] = []
    // Only a place that was found: never "you live in" somewhere that isn't there.
    if (p.place && p.placeId) can.push({ place: p.place })
    if (p.brothers !== null && p.sisters !== null) can.push({ brothers: p.brothers, sisters: p.sisters })
    else if (p.siblings !== null) can.push({ siblings: p.siblings })
    if (p.school) can.push({ school: p.school })
    if (p.likes) can.push({ likes: p.likes })
    if (p.age !== null) can.push({ age: p.age })
    const rng = this.o.rng ?? Math.random
    const out: Partial<Profile> = {}
    for (let i = 0; i < 2 && can.length; i++) Object.assign(out, can.splice(Math.floor(rng() * can.length) % can.length, 1)[0])
    return out
  }

  /**
   * One question of the opening, understood (Mahacharya Ji, 21 Dec 2026: "it goes by a fixed
   * logic and doesn't use the language's intelligence"): the answer is read by the chat model
   * when there is one, by the rules otherwise. A correction of something said before ("I said
   * two brothers, but I also have a sister") is taken in and said back, then the question is
   * asked again; an answer that doesn't answer the question is asked again once, kindly.
   * Silence, "I don't know" or skip: the next question.
   */
  private async askDetail(field: Field, question: string, p: Profile, gen: number, hints: string[] = []): Promise<Partial<Profile> | null> {
    const { lang } = this.o
    const bare = {
      name: AGENT.askName, age: AGENT.askAge, place: AGENT.askPlace, school: AGENT.askSchool, siblings: AGENT.askSiblings,
      home: AGENT.askHome, mother: AGENT.askMother, father: AGENT.askFather, likes: AGENT.askLikes,
    }[field][lang]
    let q = question
    for (let tries = 0; tries < 2; tries++) {
      const said = await this.askAbout(q, gen, hints)
      if (!said) return null
      const cmd = detectCommand(said)
      if (cmd === 'dontknow' || cmd === 'skip') return null
      const u = await this.understand(field, q, said, p, gen)
      // "No, I live in Gaya": the new place is looked up too, and dropped if it isn't there.
      if (u.fix.place) {
        const found = await this.await(this.o.about!.place(u.fix.place, lang).catch(() => null), gen)
        if (found?.place) {
          this.town = found.place.name[lang]
          Object.assign(p, { place: found.place.name.en, placeId: found.place.id })
          u.fix.place = this.town
        } else delete u.fix.place
      }
      const fixed = Object.keys(u.fix).length > 0
      if (fixed) {
        Object.assign(p, { ...u.fix, place: p.place })
        const line = AGENT.noted(lang, u.fix)
        this.ownLines(line)
        if (!u.answer) {
          q = line + '\n' + bare
          continue
        }
        this.set({ phase: 'speaking' })
        await this.say(line, gen)
      }
      if (u.answer) return u.answer
      if (tries === 0) q = AGENT.notCaught[lang] + '\n' + bare
    }
    return null
  }

  /** What an answer says: the chat model's reading, checked, or the rules' when it has none. */
  private async understand(field: Field, asked: string, said: string, p: Profile, gen: number): Promise<Understood> {
    const local = understandLocal(field, said, p)
    const a = this.o.about
    // "I don't go to school" is an answer: never "I didn't catch that".
    if (!a?.understand || local.answer?.school === '') return local
    // A plain, short answer ("nine", "Riya", "two brothers") needs no second reading.
    const n = said.trim().split(/\s+/).length
    const plain = field === 'age' || field === 'siblings' ? n <= 5 : (field === 'name' || field === 'mother' || field === 'father') && n <= 2
    if (plain && local.answer && !Object.keys(local.fix).length) return local
    this.set({ phase: 'thinking' })
    const remote = await this.await(a.understand({ lang: this.o.lang, field, asked, said, known: p }).catch(() => null), gen)
    if (!remote) return local
    // Names, ages and counts: the rules are strict enough to fill in what the model missed.
    // Free words (the town, who's at home, what they like): the model decides ("I don't know" is no town).
    const strict = field === 'name' || field === 'age' || field === 'siblings' || field === 'mother' || field === 'father'
    const fix = { ...local.fix, ...remote.fix }
    const answer = remote.answer ?? (strict && !Object.keys(fix).length ? local.answer : null)
    return { answer, fix }
  }

  /** Sentences only this child should hear (their details): never kept (`keepable`). */
  private ownLines(line: string) {
    for (const s of line.split(/(?<=[.!?।])\s+/)) if (s.trim()) this.modelSaid.add(s.trim())
  }

  /** Life questions already asked in this talk or test (by question index), so a resume doesn't ask again. */
  private lifeAsked = new Set<number>()

  /**
   * A life question before question `i` (Mahacharya Ji, 20 Dec 2026: "as part of the testing
   * process also we will keep gathering more information"): the coming question's Acharya asks
   * about the child's own life, from their own world. Not marked and not timed (the test's
   * clock runs only in `timed()`). Only when the child can answer by voice, and only questions
   * this child hasn't answered before. The answer is kept in the profile (`more`).
   */
  private async askLife(i: number, subject: SubjectId, gen: number) {
    const a = this.o.about
    if (!a || this.state.tapMode || this.lifeAsked.has(i)) return
    this.lifeAsked.add(i)
    const { lang } = this.o
    const p = fullProfile(this.profile ?? a.known ?? emptyProfile(lang))
    const done = new Set(p.more.map((m) => m.k))
    const q = AGENT.life[subject]?.find((x) => !done.has(x.k))
    if (!q) return
    const who = teacherOf(subject).id
    const turnOver = who !== this.state.who
    this.set({ who, subject, question: null, heard: '', interim: '', picked: null, verdict: null, settled: false, clued: false, tried: [], mood: null, phase: 'speaking' })
    if (turnOver) {
      await sleep(450)
      this.check(gen)
    }
    const said = saidOf(await this.askAbout(AGENT.lifeLead[lang] + '\n' + q[lang], gen), 120)
    this.set({ step: null })
    if (said) {
      p.more = [...p.more.filter((m) => m.k !== q.k), { k: q.k, said }]
      this.profile = p
      a.save(p)
    }
    this.set({ phase: 'speaking' })
    await this.say(AGENT.lifeThanks[lang], gen)
  }

  /** One question of the opening: asked, listened to (once more after silence), and what the child said, or ''. */
  private async askAbout(question: string, gen: number, hints: string[] = []): Promise<string> {
    this.set({ phase: 'speaking', step: 'about' })
    await this.say(question, gen)
    for (let tries = 0; tries < 2; tries++) {
      const input = await this.listenOrTap(() => false, gen, hints, true)
      if (input.kind === 'speech') {
        const said = input.heard.alternatives[0]?.trim() ?? ''
        this.childSaid(said)
        return said
      }
      if (input.kind === 'text') {
        this.childSaid(input.text)
        return input.text.trim()
      }
      if (input.kind === 'cmd' && input.cmd === 'skip') return ''
      // Silence or "say it again": ask once more, then go on.
      if (tries === 0) {
        this.set({ phase: 'speaking' })
        await this.say(input.kind === 'none' ? AGENT.noHear[this.o.lang][0] + '\n' + question : question, gen)
      }
    }
    return ''
  }

  /**
   * Ask for the class or the subject and wait until one is said or tapped. The buttons
   * are on screen; they are never read out. Never gives up on its own: after three
   * silences it pauses and waits for the big button.
   */
  private async choose(step: Step, gen: number) {
    const { lang } = this.o
    const names = SUBJECT_ORDER.map((id) => SUBJECT_TEXT[id][lang].name)
    const prompt = step === 'grade' ? AGENT.askGrade[lang] : AGENT.askSubject[lang]
    this.set({ step, question: null, phase: 'speaking', heard: '', interim: '', picked: null, verdict: null, settled: false, clued: false, tried: [], mood: null })
    if (step === 'grade' && !this.o.test) this.prep(AGENT.askSubject[lang])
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
      if (input.kind === 'tap') {
        picked = input.index
        this.turn('child', step === 'grade' ? num(GRADES[picked], lang) : names[picked])
      } else if (input.kind === 'speech' || input.kind === 'text') {
        const heard = input.kind === 'speech' ? input.heard.alternatives : [input.text]
        if (step === 'grade') {
          const m = matchGrade(heard)
          this.childSaid(m.said)
          if (m.grade !== null) picked = GRADES.indexOf(m.grade)
          else if (m.outOfRange) retry = AGENT.gradeRange[lang]
        } else {
          const m = matchSubject(heard)
          this.childSaid(m.said)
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
          this.set({ phase: 'paused' })
          throw new Cancelled()
        }
        retry = AGENT.noHearChoice[lang]
      }
      if (picked !== null) {
        this.set({ picked, phase: 'feedback', mood: 'happy' })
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
        this.set({ step: null, picked: null, heard: '', mood: null })
        return
      }
      this.set({ phase: 'speaking' })
      await this.say(retry, gen)
    }
  }

  /** What the child said goes on screen, in their own words. */
  private childSaid(text: string) {
    this.set({ heard: text, interim: '' })
    this.turn('child', text)
  }

  private answerText(q: Question): string {
    const { lang } = this.o
    if (q.kind === 'mcq') return q.choices[q.answer].text[lang]
    if (q.kind === 'number') return num(q.answer, lang)
    return q.display[lang]
  }

  /** The question as the Acharya asks it: their own words, never the choices read out. */
  private questionSpeech(q: Question, i: number): string {
    const { lang } = this.o
    const last = i === this.total - 1 && this.total > 1 ? AGENT.last[lang] + '\n' : ''
    // A dream scene, in some test papers (content/dreams.ts).
    const dream = q.lead ? q.lead[lang] + '\n' : ''
    return last + dream + (q.talk?.ask?.[lang] ?? q.prompt[lang])
  }

  /** What the child said, in words the Acharya can repeat: the choice they picked, or their own words. */
  private saidText(q: Question, ev: Evaluation): string {
    if (ev.type === 'answer' && q.kind === 'mcq' && ev.picked !== null) return q.choices[ev.picked].text[this.o.lang]
    if (ev.type === 'command') return ''
    if (q.kind === 'number') {
      const n = finalNumber(ev.said)
      return n === null ? ev.said : num(n, this.o.lang)
    }
    return ev.said
  }

  /** The facts the chat model may use for this question. */
  private facts(q: Question) {
    const { lang } = this.o
    return { question: q.talk?.ask?.[lang] ?? q.prompt[lang], answer: this.answerText(q), explain: q.explain?.[lang] ?? '' }
  }

  private async ask(i: number, gen: number) {
    const q = this.questions[i]
    const { lang, mode } = this.o
    this.queued = null
    this.set({ index: i, question: q, heard: '', interim: '', picked: null, verdict: null, settled: false, clued: false, tried: [], mood: null, phase: 'speaking' })
    const t0 = performance.now()
    if (this.questions[i + 1]) this.prep(this.questionSpeech(this.questions[i + 1], i + 1))
    await this.say(this.questionSpeech(q, i), gen)
    let silent = 0
    let unclear = 0
    let missed = false // the first try missed and a clue was given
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
      if (input.kind === 'none' || input.kind === 'timeout') {
        silent++
        if (silent >= 3) {
          this.record(q, 'skipped', null, '', t0)
          this.set({ settled: true, verdict: 'skipped', phase: 'feedback' })
          await this.say(AGENT.moveOn[lang], gen)
          return
        }
        this.set({ phase: 'speaking' })
        await this.say(AGENT.noHear[lang][silent - 1], gen)
        continue
      }
      if (input.kind === 'tap') {
        const said = q.kind === 'mcq' ? q.choices[input.index].text[lang] : ''
        this.turn('child', said)
        ev = { type: 'answer', correct: input.index === (q as { answer: number }).answer, picked: input.index, said }
      } else if (input.kind === 'cmd') {
        ev = { type: 'command', command: input.cmd, said: '' }
      } else {
        const heard = input.kind === 'speech' ? input.heard.alternatives : [input.text]
        ev = evaluate(q, heard, lang)
        this.childSaid(ev.said)
      }

      if (ev.type === 'unclear') this.stats.unclear++
      if (ev.type === 'command' && ev.command === 'repeat') {
        if (input.kind !== 'cmd') this.stats.repeats++ // the button was counted in tally()
        this.set({ phase: 'speaking', heard: '' })
        await this.say(this.questionSpeech(q, i), gen)
        continue
      }
      if (ev.type === 'command' && ev.command === 'skip') {
        this.record(q, 'skipped', null, '', t0)
        await this.settle(q, 'skipped', null, '', gen)
        return
      }
      // Not understood on the second try: one more chance to say it, then it counts as a miss.
      if (ev.type === 'unclear' && missed && ++unclear < 2) {
        this.set({ phase: 'speaking' })
        await this.say(q.kind === 'number' ? AGENT.sayNumber[lang] : AGENT.sayAgain(lang, this.fem), gen)
        continue
      }
      const picked = ev.type === 'answer' ? ev.picked : null
      if (ev.type === 'answer' && ev.correct) {
        const verdict: Verdict = missed ? 'helped' : 'correct'
        this.record(q, verdict, picked, ev.said, t0)
        await this.settle(q, verdict, picked, this.saidText(q, ev), gen)
        return
      }
      // A miss: a wrong answer, "I don't know", or something else entirely ("my uncle lives in Goa").
      const dontKnow = ev.type === 'command' && ev.command === 'dontknow'
      if (!missed && mode === 'practice') {
        missed = true
        unclear = 0
        silent = 0
        if (picked !== null) this.set({ tried: [...this.state.tried, picked] })
        await this.hint(q, picked, ev.type === 'answer' ? this.saidText(q, ev) : '', ev.type === 'unclear' ? ev.said : '', gen)
        continue
      }
      const verdict: Verdict = dontKnow ? 'skipped' : 'wrong'
      this.record(q, verdict, picked, ev.said, t0)
      await this.settle(q, verdict, picked, ev.type === 'unclear' ? '' : this.saidText(q, ev), gen)
      return
    }
  }

  /** When a question has no written clue: the right answer and one other, or "too big / too small". */
  private scriptedHint(q: Question, said: string): string {
    const { lang } = this.o
    if (q.kind === 'mcq') {
      const open = q.choices.map((_, i) => i).filter((i) => !this.state.tried.includes(i))
      if (open.length >= 2) {
        const other = open.filter((i) => i !== q.answer)[0]
        const pair = Math.random() < 0.5 ? [q.answer, other] : [other, q.answer]
        return AGENT.twoWay(lang, q.choices[pair[0]].text[lang], q.choices[pair[1]].text[lang])
      }
      return AGENT.tryAgain[lang]
    }
    if (q.kind === 'number') {
      const n = finalNumber(said)
      if (n !== null && n !== q.answer) return (n > q.answer ? AGENT.tooBig : AGENT.tooSmall)(lang, num(n, lang))
    }
    return AGENT.tryAgain[lang]
  }

  /**
   * First miss: answer what the child said (their answer, or whatever else they said), then
   * a clue that narrows the question, and listen again. The remaining choices appear.
   */
  private async hint(q: Question, picked: number | null, said: string, other: string, gen: number) {
    const { lang } = this.o
    this.set({ phase: 'feedback', mood: 'kind', picked })
    sfx.wrong()
    buzz([40, 60, 40])
    const first = said ? AGENT.notThis(lang, said) : AGENT.letMeHelp(lang, this.fem)
    const open = q.kind === 'mcq' ? q.choices.filter((_, i) => !this.state.tried.includes(i)).map((c) => c.text[lang]) : []
    let written = q.talk?.clue[lang] ?? this.scriptedHint(q, said)
    // For a sum, "41 is a bit too big" answers the child's own number; the written clue follows.
    if (q.kind === 'number' && q.talk && said) written = this.scriptedHint(q, said).split(/(?<=\.|।)\s/)[0] + ' ' + written
    const clue = this.worded({ kind: 'hint', ...this.facts(q), choices: open, said: said || other, already: first, suggest: written }, written)
    await this.say(first, gen)
    const line = await this.await(clue, gen)
    this.set({ phase: 'speaking', mood: null, picked: null, clued: true })
    await this.say(line, gen)
  }

  /**
   * The answer is decided. Say so at once (written, so it is instant and exact), then
   * answer the child: a right answer gets the Acharya's reply and one follow-up, and the
   * fact only after the child has answered that; a miss gets the answer and why, then
   * the follow-up. Without a microphone there is no follow-up, and the fact comes at once.
   */
  private async settle(q: Question, verdict: Verdict, picked: number | null, said: string, gen: number) {
    const { lang, mode } = this.o
    const good = verdict === 'correct' || verdict === 'helped'
    this.set({ verdict, picked, settled: true, phase: 'feedback', mood: good ? 'happy' : 'kind' })
    if (good) {
      sfx.correct()
      buzz(30)
    } else {
      sfx.wrong()
      buzz([40, 60, 40])
    }
    if (mode !== 'practice') {
      await this.say(AGENT.neutral(lang, this.fem), gen)
      await sleep(250)
      this.check(gen)
      return
    }

    const answer = this.answerText(q)
    const why = q.explain ? `${AGENT.why[lang]} ${q.explain[lang]}` : ''
    const follow = this.chatty
    const maths = this.state.subject === 'maths'
    const wrongSaid = !good && said && q.kind === 'mcq' && picked !== null && picked !== q.answer ? said : ''
    const first = good
      ? AGENT.praise(lang)
      : verdict === 'skipped'
        ? AGENT.skipped(lang, answer)
        : wrongSaid
          ? AGENT.wrongPicked(lang, wrongSaid, answer)
          : AGENT.wrong(lang, answer)
    const followUp = follow ? (q.talk?.follow[lang] ?? AGENT.followUp(lang, good, maths)) : ''
    const reply = q.talk?.right[lang] ?? AGENT.isRight(lang, answer)
    const written = good ? [reply, followUp || why] : [why, followUp]
    const fallback = written.filter(Boolean).join(' ')
    const next = this.worded(
      good
        ? { kind: 'right', ...this.facts(q), said: said || answer, already: first, follow, suggest: reply, next: followUp }
        : { kind: 'reveal', ...this.facts(q), said, already: first, follow, next: followUp },
      fallback,
    )
    await this.say(first, gen)
    const line = await this.await(next, gen)
    this.set({ phase: 'feedback' })
    await this.say(line, gen)

    // The follow-up: only if a question was actually asked, and the child can answer by voice.
    if (follow && /[?？]\s*$/.test(line)) {
      this.set({ mood: null })
      const answerBack = await this.hearFree(gen, line)
      this.keepFollow(line, answerBack)
      if (answerBack) {
        this.note(answerBack)
        // Right answers haven't had their "why" yet; wrong ones have.
        const plain = AGENT.replyOk(lang) + (good && why ? ' ' + why : '')
        const back = await this.await(this.worded({ kind: 'reply', ...this.facts(q), asked: line, said: answerBack }, plain), gen)
        this.set({ phase: 'feedback' })
        await this.say(back, gen)
      } else if (good && why) {
        this.set({ phase: 'feedback' })
        await this.say(why, gen)
      }
    }
    await sleep(250)
    this.check(gen)
  }

  /** The follow-up and the child's answer to it, in the record. */
  private keepFollow(follow: string, reply: string) {
    const results = [...this.state.results]
    const r = results[this.state.index]
    if (!r) return
    results[this.state.index] = { ...r, follow, reply: reply || undefined }
    this.set({ results })
  }

  /**
   * Listen once to whatever the child wants to say (the warm-up, a follow-up). Silence
   * or the skip button: nothing. "Repeat": the Acharya says their question once more.
   */
  private async hearFree(gen: number, again?: string): Promise<string> {
    for (let tries = 0; tries < 2; tries++) {
      const input = await this.listenOrTap(() => false, gen, [], true)
      if (input.kind === 'speech') {
        const said = input.heard.alternatives[0]?.trim() ?? ''
        this.childSaid(said)
        return said
      }
      if (input.kind === 'text') {
        this.childSaid(input.text)
        return input.text.trim()
      }
      if (input.kind === 'cmd' && input.cmd === 'repeat' && again && tries === 0) {
        this.set({ phase: 'speaking' })
        await this.say(again, gen)
        continue
      }
      return ''
    }
    return ''
  }

  private record(q: Question, verdict: Verdict, picked: number | null, heard: string, t0: number, timedOut = false) {
    const results = [...this.state.results]
    // The child's own words; a touched choice is its text.
    const said = heard || (q.kind === 'mcq' && picked !== null ? q.choices[picked].text[this.o.lang] : '')
    const r: QuestionResult = { question: q, verdict, picked, heard: said, ms: Math.round(performance.now() - t0) }
    // A test also keeps how long the child took to answer (their clock), and whether it ran out.
    const { clock } = this.state
    if (this.o.test && clock) {
      r.answerMs = Math.round(this.o.test.questionMs - clock.question)
      if (timedOut) r.timedOut = true
    }
    results[this.state.index] = r
    this.set({ results })
  }

  /** Count one turn of the child's (or the silence where one should have been). */
  private tally(x: Input) {
    if (x.kind === 'speech') {
      this.stats.voiceTurns++
      this.stats.childWords += (x.heard.alternatives[0] ?? '').trim().split(/\s+/).filter(Boolean).length
    } else if (x.kind === 'tap' || x.kind === 'text') this.stats.tapTurns++
    else if (x.kind === 'none' || x.kind === 'timeout') this.stats.silences++
    else if (x.cmd === 'repeat') this.stats.repeats++
  }

  /** `open`: an answer in the child's own words (their details, a follow-up), so a longer pause is allowed before the turn ends. */
  private listenOrTap(isComplete: (said: string) => boolean, gen: number, hints: string[] = [], open = false): Promise<Input> {
    this.check(gen)
    if (this.queued) {
      const x = this.queued
      this.queued = null
      this.tally(x)
      return Promise.resolve(x)
    }
    const from = performance.now()
    const heardBy = !this.state.tapMode
    const onStage = this.state.who
    // The Acharya's last line stays on screen while the child answers it.
    this.set({ phase: 'listening', interim: '' })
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
            ...(open ? { silenceMs: 2200, open } : {}),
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
      if (heardBy) {
        const ms = Math.round(performance.now() - from)
        this.stats.listenMs += ms
        this.mine(onStage).listenMs += ms
      }
      this.tally(x)
      this.check(gen)
      return x
    })
  }

  /**
   * The end is a closing turn from the Acharya, not a score: one thing the child got
   * right, one thing to come back to, and "shall we talk some more?". The record of the
   * talk is kept in this browser, so next time the Acharya starts from there.
   */
  private async finish(gen: number) {
    const { lang } = this.o
    const grade = this.state.grade!
    const subject = this.state.subject!
    const results = this.state.results.filter(Boolean)
    this.meter.stop()
    sfx.done()
    this.set({ phase: 'done', mood: null })

    const comeBack = toComeBack(results)
    const knew = results.find((r) => r.verdict === 'correct' && !this.state.carried.includes(r.question.id)) ?? results.find((r) => r.verdict === 'correct')
    const cameRight = results.find((r) => this.state.carried.includes(r.question.id) && (r.verdict === 'correct' || r.verdict === 'helped'))
    const back = comeBack[0]
    const parts = [
      cameRight ? AGENT.cameRight(lang, this.topicOf(cameRight.question)) : '',
      knew && knew !== cameRight ? AGENT.knewIt(lang, this.topicOf(knew.question)) : !cameRight ? AGENT.keptTrying[lang] : '',
      back ? AGENT.backTo(lang, this.topicOf(back)) : AGENT.harder(lang, this.fem),
      AGENT.talkMore[lang],
    ]
    const written = parts.filter(Boolean).join(' ')
    const words = [...this.notes, ...results.filter((r) => r.verdict === 'correct' || r.verdict === 'helped').map((r) => r.heard)].filter(Boolean)
    const close = await this.await(
      this.worded(
        {
          kind: 'close',
          notes: words.slice(-NOTES),
          knew: knew ? this.topicOf(knew.question) : '',
          back: back ? this.topicOf(back) : '',
          progress: cameRight ? this.topicOf(cameRight.question) : '',
          suggest: written,
        },
        written,
      ),
      gen,
    )
    this.set({ closing: close, phase: 'done' })
    if (this.o.keep !== false) {
      remember(subject, grade, {
        at: Date.now(),
        lang,
        who: this.state.who,
        words: this.warmWords,
        comeBack,
        items: results.map((r) => ({ id: r.question.id, topic: this.topicOf(r.question), verdict: r.verdict, said: r.heard, follow: r.follow, reply: r.reply })),
      })
    }
    await this.say(close, gen)
  }

  // ---- the test -------------------------------------------------------------

  /**
   * The test, once the class is known: the paper, Mahacharya Ji's brief, each question
   * asked by its own subject's Acharya, and the end. The test ends early when the child's
   * whole answering time is used up; the questions not reached stay unanswered.
   */
  private async runTest(gen: number) {
    const { lang } = this.o
    const test = this.o.test!
    if (!this.questions.length) {
      const paper = await test.paper(this.state.grade!)
      this.check(gen)
      this.questions = paper.questions
      this.set({ paper: paper.no, clock: { total: test.totalMs, question: test.questionMs, since: null } })
    }
    if (!this.briefed) {
      this.set({ phase: 'intro', step: null, who: 'mahacharya' })
      await this.say(AGENT.testBrief(lang, num(this.total, lang)), gen)
      this.briefed = true
    }
    for (let i = 0; i < this.total; i++) {
      if (this.state.results[i]) continue
      if (this.state.clock!.total <= 0) break
      // Two life questions in a test, after the 5th and the 10th question (off the clock).
      if (i === 5 || i === 10) await this.askLife(i, this.questions[i].subject ?? 'gk', gen)
      await this.askTest(i, gen)
    }
    await this.finishTest(gen)
  }

  /**
   * One test question: asked by its subject's Acharya, then the child answers on their
   * clock. No clue and no verdict: the answer is noted and the next question comes.
   * "Say it again" once if the answer wasn't understood (that is not a clue); the
   * question again on "repeat"; skip and "I don't know" move on.
   */
  private async askTest(i: number, gen: number) {
    const q = this.questions[i]
    const { lang } = this.o
    const who = teacherOf(q.subject ?? 'gk').id
    this.queued = null
    if (this.clockFor !== i) {
      this.clockFor = i
      this.set({ clock: { ...this.state.clock!, question: this.o.test!.questionMs, since: null } })
    }
    const turnOver = who !== this.state.who
    this.set({ index: i, question: q, subject: q.subject ?? null, who, heard: '', interim: '', picked: null, verdict: null, settled: false, clued: false, tried: [], mood: null, phase: 'speaking' })
    if (turnOver) {
      await sleep(450) // the scene turns to this question's Acharya
      this.check(gen)
    }
    const t0 = performance.now()
    const after = this.questions[i + 1]
    if (after) this.prep(this.questionSpeech(after, i + 1), teacherOf(after.subject ?? 'gk').id)
    await this.say(this.questionSpeech(q, i), gen)
    let unclear = 0
    let nudged = false
    for (;;) {
      const input = await this.timed(() =>
        this.listenOrTap(
          (t) => {
            const ev = evaluate(q, [t], lang)
            return ev.type === 'answer' && (q.kind !== 'number' || ev.correct)
          },
          gen,
          answerHints(q, lang),
        ),
      )
      if (input.kind === 'timeout') {
        this.record(q, 'skipped', null, '', t0, true)
        this.set({ settled: true, phase: 'feedback' })
        // When the whole test's time is up, Mahacharya Ji says so at the end.
        if (this.state.clock!.total > 0) await this.say(AGENT.timeUpQ[lang], gen)
        return
      }
      if (input.kind === 'none') {
        if (!nudged) {
          nudged = true
          this.set({ phase: 'speaking' })
          await this.say(AGENT.noHear[lang][0], gen)
        }
        continue
      }
      let ev: Evaluation
      if (input.kind === 'tap') {
        const said = q.kind === 'mcq' ? q.choices[input.index].text[lang] : ''
        this.turn('child', said)
        ev = { type: 'answer', correct: input.index === (q as { answer: number }).answer, picked: input.index, said }
      } else if (input.kind === 'cmd') {
        ev = { type: 'command', command: input.cmd, said: '' }
      } else {
        const heard = input.kind === 'speech' ? input.heard.alternatives : [input.text]
        ev = evaluate(q, heard, lang)
        this.childSaid(ev.said)
      }
      if (ev.type === 'unclear') this.stats.unclear++
      if (ev.type === 'command' && ev.command === 'repeat') {
        if (input.kind !== 'cmd') this.stats.repeats++ // the button was counted in tally()
        this.set({ phase: 'speaking', heard: '' })
        await this.say(this.questionSpeech(q, i), gen)
        continue
      }
      if (ev.type === 'unclear' && unclear++ < 1) {
        this.set({ phase: 'speaking' })
        await this.say(q.kind === 'number' ? AGENT.sayNumber[lang] : AGENT.sayAgain(lang, this.fem), gen)
        continue
      }
      const picked = ev.type === 'answer' ? ev.picked : null
      const skipped = ev.type === 'command' // skip or "I don't know"
      const verdict: Verdict = ev.type === 'answer' && ev.correct ? 'correct' : skipped ? 'skipped' : 'wrong'
      this.record(q, verdict, picked, ev.said, t0)
      // Noted, never marked: no sound or face that says right or wrong.
      this.set({ picked, settled: true, phase: 'feedback', mood: null })
      sfx.noted()
      await this.say(skipped ? AGENT.moveOn[lang] : AGENT.neutral(lang, this.fem), gen)
      await sleep(250)
      this.check(gen)
      return
    }
  }

  /**
   * Listen on the child's clock: it runs from the chime until the answer is in, and the
   * turn ends when this question's time or the whole test's runs out. If the child is
   * mid-word at that moment, what they have said so far is taken.
   */
  private async timed(listen: () => Promise<Input>): Promise<Input> {
    const c = this.state.clock!
    const left = Math.min(c.total, c.question)
    if (left <= 0) return { kind: 'timeout' }
    const since = performance.now()
    const turn = listen() // the child's turn starts here (the phase is now "listening")
    this.set({ clock: { ...c, since } })
    let late: ReturnType<typeof setTimeout> | undefined
    let out = false
    const timer = setTimeout(() => {
      out = true
      const talking = this.state.interim || performance.now() - this.soundAt < 900
      if (!talking) return this.pending?.({ kind: 'timeout' })
      this.listener.finish()
      late = setTimeout(() => this.pending?.({ kind: 'timeout' }), 2500)
    }, left)
    try {
      return await turn
    } finally {
      clearTimeout(timer)
      clearTimeout(late)
      const used = performance.now() - since
      const now = this.state.clock!
      const clock = { total: Math.max(0, now.total - used), question: Math.max(0, now.question - used), since: null }
      // Ran out: whichever time it was is used up exactly (timers can fire a hair early).
      if (out) {
        if (now.total <= now.question) clock.total = 0
        clock.question = 0
      }
      this.set({ clock })
    }
  }

  /** The end of a test: Mahacharya Ji says how many were right; the evaluation is on screen. */
  private async finishTest(gen: number) {
    const { lang } = this.o
    const right = this.state.results.filter((r) => r?.verdict === 'correct').length
    const outOfTime = this.state.clock!.total <= 0
    this.meter.stop()
    sfx.done()
    const close = AGENT.testOver(lang, num(right, lang), num(this.total, lang), outOfTime)
    this.set({ phase: 'done', mood: null, who: 'mahacharya', question: null, outOfTime, closing: close })
    await this.say(close, gen)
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
