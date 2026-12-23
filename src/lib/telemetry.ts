import type { ExamRunner, RunnerState } from './runner'
import { authReady, rest, accessToken } from './auth'

/**
 * One row per talk in Supabase (`public.talks`, see supabase/admin.sql) for the admin
 * panel: where the child got to, how long, how many turns, voice or tap, and how the
 * voice did. Numbers only: never the child's words, never audio. Written as the
 * signed-in child (row-level security keeps each row to its owner; admins read all).
 */

/** Where in the talk the child is: the drop-off funnel's steps, in order. */
export const STAGES = ['hello', 'class', 'subject', 'warmup', 'q1', 'q2', 'q3', 'q4', 'q5', 'closing', 'done'] as const
export type Stage = (typeof STAGES)[number]

/**
 * A test (subject `test`) has no subject step or warm-up: its brief counts as the warm-up,
 * and its questions as the funnel's five steps in fifths (Q1 = the first fifth of the paper).
 */
export function stageOf(s: RunnerState, total = 5): Stage {
  if (s.phase === 'done') return s.closing ? 'done' : 'closing'
  if (s.step === 'grade') return 'class'
  if (s.step === 'subject') return 'subject'
  if (s.question && s.paper !== null) return `q${Math.min(5, Math.max(1, Math.ceil(((s.index + 1) / Math.max(1, total)) * 5)))}` as Stage
  if (s.question) return `q${Math.min(5, s.index + 1)}` as Stage
  if (s.paper !== null) return 'warmup'
  if (s.grade !== null && s.subject !== null) return 'warmup'
  if (s.grade !== null) return 'subject'
  return 'hello'
}

/** The furthest of two stages (a talk never goes back). */
const further = (a: Stage, b: Stage): Stage => (STAGES.indexOf(b) > STAGES.indexOf(a) ? b : a)

export interface TalkRow {
  id: string
  started_at: string
  ended_at: string | null
  status: 'in_progress' | 'finished' | 'left'
  stage: Stage
  lang: string
  grade: number | null
  subject: string | null
  acharya: string
  more: boolean
  voice: 'sarvam' | 'browser'
  input: 'voice' | 'tap'
  device: 'phone' | 'desktop'
  questions: number
  answered: number
  correct: number
  helped: number
  wrong: number
  skipped: number
  duration_ms: number
  acharya_lines: number
  acharya_chars: number
  child_turns: number
  voice_turns: number
  tap_turns: number
  silences: number
  unclear: number
  repeats: number
  listen_ms: number
  child_words: number
  chat_asked: number
  chat_used: number
  answer_ms_total: number
  /** A test's paper number (null for a talk). Missing on rows saved before 16 Dec 2026. */
  paper?: number | null
  /** Test questions whose time ran out (counted in `skipped` too). */
  timed_out?: number
  /** Each Acharya's share of the talk: lines, characters, listening and chat (for cost per Acharya). Missing on older rows. */
  by_acharya?: Record<string, AcharyaShare> | null
  /** Every question's result, in order (missing on rows saved before 18 Dec 2026). */
  answers?: AnswerRow[] | null
}

/**
 * One question of a talk or test, as stored in `talks.answers`: numbers and ids only, never
 * the child's words. `i` its place (0 = first), `q` the question's id, `s` its subject,
 * `v` the verdict, `ms` the answering time (a test: the child's clock; a talk: asking to
 * answer), `t` 1 when a test question's time ran out.
 */
export interface AnswerRow {
  i: number
  q: string
  s: string
  v: 'correct' | 'helped' | 'wrong' | 'skipped'
  ms: number
  t: 0 | 1
}

/** One Acharya's part of one talk, as stored in `talks.by_acharya`. */
export interface AcharyaShare {
  lines: number
  chars: number
  listen_ms: number
  chat_asked: number
  chat_used: number
}

export const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => ((Math.random() * 16) | (c === 'x' ? 0 : 8)).toString(16))

/** The row for a runner as it is now. */
export function rowOf(r: ExamRunner, base: { id: string; startedAt: number; stage: Stage; voice: TalkRow['voice']; more: boolean; device: TalkRow['device'] }, status: TalkRow['status']): TalkRow {
  const s = r.getState()
  const st = r.getStats()
  const results = s.results.filter(Boolean)
  const count = (v: string) => results.filter((x) => x.verdict === v).length
  return {
    id: base.id,
    started_at: new Date(base.startedAt).toISOString(),
    ended_at: status === 'in_progress' ? null : new Date().toISOString(),
    status,
    stage: base.stage,
    lang: r.lang,
    grade: s.grade,
    subject: r.testing ? 'test' : s.subject,
    acharya: s.who,
    more: base.more,
    voice: base.voice,
    input: s.tapMode ? 'tap' : 'voice',
    device: base.device,
    questions: r.total,
    answered: results.length,
    correct: count('correct'),
    helped: count('helped'),
    wrong: count('wrong'),
    skipped: count('skipped'),
    duration_ms: Date.now() - base.startedAt,
    acharya_lines: st.acharyaLines,
    acharya_chars: st.acharyaChars,
    child_turns: st.voiceTurns + st.tapTurns,
    voice_turns: st.voiceTurns,
    tap_turns: st.tapTurns,
    silences: st.silences,
    unclear: st.unclear,
    repeats: st.repeats,
    listen_ms: st.listenMs,
    child_words: st.childWords,
    chat_asked: st.chatAsked,
    chat_used: st.chatUsed,
    // A test counts the child's own answering time; a talk, the whole of each question.
    answer_ms_total: results.reduce((a, x) => a + (x.answerMs ?? x.ms ?? 0), 0),
    paper: s.paper,
    timed_out: results.filter((x) => x.timedOut).length,
    answers: s.results
      .map((x, i): AnswerRow | null =>
        x ? { i, q: x.question.id, s: x.question.subject ?? s.subject ?? '', v: x.verdict, ms: Math.round(x.answerMs ?? x.ms ?? 0), t: x.timedOut ? 1 : 0 } : null,
      )
      .filter((x): x is AnswerRow => x !== null),
    by_acharya: Object.fromEntries(
      Object.entries(st.by).map(([who, v]) => [who, { lines: v!.lines, chars: v!.chars, listen_ms: v!.listenMs, chat_asked: v!.chatAsked, chat_used: v!.chatUsed }]),
    ),
  }
}

/** Columns added since 16 Dec 2026 (supabase/admin.sql): any this project's table doesn't have yet are left out. */
const NEWER = ['paper', 'timed_out', 'by_acharya', 'answers'] as const
const missing = new Set<string>()
const forTable = (row: TalkRow) => {
  if (!missing.size) return row
  const copy: Record<string, unknown> = { ...row }
  for (const k of missing) delete copy[k]
  return copy
}

/**
 * Follow one talk and keep its row up to date: at each new step or answer (at most every
 * few seconds), when it ends, and when the child leaves. Returns `stop`, which saves the
 * last state ("left" unless the talk finished).
 */
export function track(r: ExamRunner, o: { voice: TalkRow['voice']; more: boolean; id?: string; startedAt?: number }): () => void {
  if (!authReady()) return () => {}
  const base = {
    // A talk taken up again after a reload keeps its row.
    id: o.id ?? uuid(),
    startedAt: o.startedAt ?? Date.now(),
    stage: 'hello' as Stage,
    voice: o.voice,
    more: o.more,
    device: (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'phone' : 'desktop') as TalkRow['device'],
  }
  let token: string | null = null
  void accessToken().then((t) => (token = t))
  let sentKey = ''
  let sentAt = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let done = false
  let stopped = false

  const send = (status: TalkRow['status'], keepalive = false) => {
    const row = rowOf(r, base, status)
    const post = (t: string | null) =>
      rest('talks?on_conflict=id', {
        method: 'POST',
        token: t ?? undefined,
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(forTable(row)),
        keepalive,
      })
    const go = async (t: string | null) => {
      try {
        // The table lacks a newer column: save without it (PostgREST names one per reply), and remember.
        for (let tries = 0; tries <= NEWER.length; tries++) {
          const res = await post(t)
          if (res.status !== 400) return
          // "Could not find the 'answers' column of 'talks' in the schema cache"
          const why = await res.text().catch(() => '')
          const col = NEWER.find((k) => !missing.has(k) && why.includes(`'${k}'`))
          if (!col) return
          missing.add(col)
        }
      } catch {
        /* offline: the next change sends it again */
      }
    }
    // On leaving the page there is no time to refresh a token: use the one we have.
    if (keepalive) void go(token)
    else void accessToken().then((t) => go((token = t)))
    sentAt = Date.now()
  }

  const onChange = () => {
    if (stopped) return
    const s = r.getState()
    base.stage = further(base.stage, stageOf(s, r.total))
    if (s.phase === 'done' && s.closing && !done) {
      done = true
      base.stage = 'done'
      send('finished')
      return
    }
    if (done) return
    const key = `${base.stage}|${s.results.filter(Boolean).length}|${s.grade}|${s.subject}|${s.tapMode}`
    if (key === sentKey) return
    sentKey = key
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => send('in_progress'), Math.max(0, 3000 - (Date.now() - sentAt)))
  }
  const unsub = r.subscribe(onChange)
  const onHide = () => !done && send('left', true)
  window.addEventListener('pagehide', onHide)

  return () => {
    if (stopped) return
    stopped = true
    unsub()
    window.removeEventListener('pagehide', onHide)
    if (timer) clearTimeout(timer)
    if (!done) send('left', true)
  }
}
