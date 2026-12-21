import { STAGES, type AcharyaShare, type AnswerRow, type Stage, type TalkRow } from '../lib/telemetry'

/**
 * Everything the admin panel shows, worked out from the talk rows (public.talks).
 * Plain functions, so they are tested (tests/admin.test.ts) and the screens only draw.
 */

export interface Row extends TalkRow {
  username: string | null
  updated_at: string
}

/** A talk still "in progress" with no news for this long has been left. */
export const STALE_MS = 15 * 60 * 1000

/** Sarvam's published pay-as-you-go prices (sarvam.ai/api-pricing, 11 Dec 2026), in rupees. */
export const PRICE = {
  ttsPer1kChars: 3.0, // Bulbul v3
  sttPerMinute: 0.49, // speech to text
  chatInPerM: 10, // Sarvam 105B, per million tokens in
  chatOutPerM: 25, // … and out
}
/** Our prompts are about this long; the price of one worded line follows. */
export const CHAT_TOKENS = { in: 700, out: 80 }
export const chatCallCost = (CHAT_TOKENS.in * PRICE.chatInPerM + CHAT_TOKENS.out * PRICE.chatOutPerM) / 1e6

/**
 * The questions of a talk. `answered` in the table counts every question the child got
 * through, skips and time-ups too; "answered" here means the child gave an answer.
 */
export const answeredOf = (r: Pick<TalkRow, 'correct' | 'helped' | 'wrong'>) => r.correct + r.helped + r.wrong
export const rightOf = (r: Pick<TalkRow, 'correct' | 'helped'>) => r.correct + r.helped
/** Questions the child never got to (the talk or test ended first). */
export const notReachedOf = (r: Pick<TalkRow, 'questions' | 'answered'>) => Math.max(0, r.questions - r.answered)
/** A test (all subjects, timed), not a talk on one subject. */
export const isTest = (r: Pick<TalkRow, 'subject'>) => r.subject === 'test'

/** What a talk is now: a stale "in progress" counts as left. */
export function statusOf(r: Row, now = Date.now()): TalkRow['status'] {
  if (r.status === 'in_progress' && now - Date.parse(r.updated_at) > STALE_MS) return 'left'
  return r.status
}

/** Since 21 Dec 2026, Hindi and Bengali answers are read twice by Sarvam (api/stt.ts: `codemix` and `transcribe`), so listening costs twice as much. */
export const STT_TWICE_FROM = '2026-12-21T12:00:00Z'
export const sttReadings = (r: { lang?: string; started_at?: string }) => (r.lang && r.lang !== 'en' && (r.started_at ?? '') >= STT_TWICE_FROM ? 2 : 1)

/** Estimated Sarvam cost of one talk, in rupees (0 when the browser's own voice was used). */
export function costOf(r: Pick<TalkRow, 'voice' | 'acharya_chars' | 'listen_ms' | 'chat_asked'> & { lang?: string; started_at?: string }) {
  if (r.voice !== 'sarvam') return { tts: 0, stt: 0, chat: 0, total: 0 }
  const tts = (r.acharya_chars / 1000) * PRICE.ttsPer1kChars
  const stt = (r.listen_ms / 60000) * PRICE.sttPerMinute * sttReadings(r)
  const chat = r.chat_asked * chatCallCost
  return { tts, stt, chat, total: tts + stt + chat }
}

/** The Acharyas, in the order the panel lists them. */
export const ACHARYA_IDS = ['mahacharya', 'tapan', 'dev', 'meera', 'ananya'] as const
export type AcharyaKey = (typeof ACHARYA_IDS)[number]

/** One Acharya's share of a talk's cost (their voice, the listening while they were on screen, their worded lines). */
export function shareCost(voice: TalkRow['voice'], a: AcharyaShare, readings = 1) {
  if (voice !== 'sarvam') return { tts: 0, stt: 0, chat: 0, total: 0 }
  const tts = (a.chars / 1000) * PRICE.ttsPer1kChars
  const stt = (a.listen_ms / 60000) * PRICE.sttPerMinute * readings
  const chat = a.chat_asked * chatCallCost
  return { tts, stt, chat, total: tts + stt + chat }
}

export interface AcharyaCost {
  id: AcharyaKey
  /** Talks they spoke in. */
  talks: number
  lines: number
  chars: number
  listenMs: number
  chatAsked: number
  tts: number
  stt: number
  chat: number
  total: number
  /** Their share of the cost of the talks that were split. */
  share: number
}

/**
 * Voice cost per Acharya, most first. Talks saved before 16 Dec 2026 have no split (only
 * whole-talk totals): they are counted apart in `unsplit`, never guessed.
 */
export function acharyaCosts(rows: Row[]): { list: AcharyaCost[]; unsplit: { talks: number; total: number } } {
  const m = new Map<AcharyaKey, AcharyaCost>(ACHARYA_IDS.map((id) => [id, { id, talks: 0, lines: 0, chars: 0, listenMs: 0, chatAsked: 0, tts: 0, stt: 0, chat: 0, total: 0, share: 0 }]))
  const unsplit = { talks: 0, total: 0 }
  for (const r of rows) {
    if (!r.by_acharya) {
      unsplit.talks++
      unsplit.total += costOf(r).total
      continue
    }
    for (const [id, a] of Object.entries(r.by_acharya)) {
      const c = m.get(id as AcharyaKey)
      if (!c || !a) continue
      const k = shareCost(r.voice, a, sttReadings(r))
      c.talks++
      c.lines += a.lines
      c.chars += a.chars
      c.listenMs += a.listen_ms
      c.chatAsked += a.chat_asked
      c.tts += k.tts
      c.stt += k.stt
      c.chat += k.chat
      c.total += k.total
    }
  }
  const list = [...m.values()]
  const all = sum(list.map((c) => c.total))
  for (const c of list) c.share = ratio(c.total, all)
  list.sort((a, b) => b.total - a.total || b.chars - a.chars)
  return { list, unsplit }
}

// ---- the ranking (Mahacharya Ji: "providing a ranking… first or second"; time and correctness) ----

/** The subjects of a test, in the order the ranking shows them. */
export const TEST_SUBJECTS = ['maths', 'physics', 'chemistry', 'biology', 'gk'] as const

export interface RankEntry {
  /** 1 = first; children with the same right answers and the same time share a rank. */
  rank: number
  username: string
  /** The child's best finished test (most right answers, then the least answering time). */
  best: Row
  right: number
  questions: number
  answerMs: number
  /** Finished tests this child has taken in this class. */
  tests: number
  /** Right answers per subject in the best test (only when its answers were saved). */
  bySubject: Record<string, { right: number; of: number }> | null
}

/** Best first: more right answers, then less answering time, then the earlier test. */
const better = (a: Row, b: Row) => b.correct - a.correct || a.answer_ms_total - b.answer_ms_total || a.started_at.localeCompare(b.started_at)

/**
 * The ranking for one class: each child's best finished test, best first. Ranked on right
 * answers; a tie is broken by the child's answering time (the clock that runs only on their
 * turn). Tests left part-way are not ranked (`notFinished` counts them).
 */
export function ranking(rows: Row[], grade: number, now = Date.now()): { list: RankEntry[]; notFinished: number } {
  const tests = rows.filter((r) => isTest(r) && r.grade === grade)
  const done = tests.filter((r) => statusOf(r, now) === 'finished')
  const byChild = new Map<string, Row[]>()
  for (const r of done) {
    const k = r.username ?? '(unknown)'
    byChild.set(k, [...(byChild.get(k) ?? []), r])
  }
  const list: RankEntry[] = [...byChild.entries()].map(([username, rs]) => {
    const best = [...rs].sort(better)[0]
    return {
      rank: 0,
      username,
      best,
      right: best.correct,
      questions: best.questions,
      answerMs: best.answer_ms_total,
      tests: rs.length,
      bySubject: best.answers?.length ? subjectsOf(best.answers) : null,
    }
  })
  list.sort((a, b) => better(a.best, b.best))
  list.forEach((e, i) => {
    const prev = list[i - 1]
    e.rank = prev && prev.right === e.right && prev.answerMs === e.answerMs ? prev.rank : i + 1
  })
  return { list, notFinished: tests.filter((r) => statusOf(r, now) === 'left').length }
}

/** Right answers per subject, from a test's saved answers. */
export function subjectsOf(answers: AnswerRow[]) {
  const out: Record<string, { right: number; of: number }> = {}
  for (const a of answers) {
    const x = (out[a.s] ??= { right: 0, of: 0 })
    x.of++
    if (a.v === 'correct' || a.v === 'helped') x.right++
  }
  return out
}

/** How each paper of a class went: are some papers harder than others? */
export function paperStats(rows: Row[], grade: number, now = Date.now()) {
  const m = new Map<number, Row[]>()
  for (const r of rows) {
    if (!isTest(r) || r.grade !== grade || !r.paper || statusOf(r, now) !== 'finished') continue
    m.set(r.paper, [...(m.get(r.paper) ?? []), r])
  }
  return [...m.entries()]
    .map(([paper, rs]) => ({
      paper,
      tests: rs.length,
      avgRight: sum(rs.map((r) => r.correct)) / rs.length,
      questions: rs[0].questions,
      avgAnswerMs: sum(rs.map((r) => r.answer_ms_total)) / rs.length,
    }))
    .sort((a, b) => a.avgRight - b.avgRight || a.paper - b.paper)
}

export interface QuestionStat {
  /** The question's id (a bank question is the same id in every paper; a maths one, per paper). */
  q: string
  subject: string
  /** Times it was answered, skipped or ran out, and times it was right. */
  asked: number
  right: number
  share: number
  /** Average answering time when answered, ms (null: never answered). */
  avgMs: number | null
}

/** Every question asked in this class's finished tests, the most often missed first. */
export function questionStats(rows: Row[], grade: number, now = Date.now()): QuestionStat[] {
  const m = new Map<string, { subject: string; asked: number; right: number; ms: number[] }>()
  for (const r of rows) {
    if (!isTest(r) || r.grade !== grade || statusOf(r, now) !== 'finished' || !r.answers) continue
    for (const a of r.answers) {
      const x = m.get(a.q) ?? { subject: a.s, asked: 0, right: 0, ms: [] }
      x.asked++
      if (a.v === 'correct' || a.v === 'helped') x.right++
      if (a.v === 'correct' || a.v === 'wrong') x.ms.push(a.ms)
      m.set(a.q, x)
    }
  }
  return [...m.entries()]
    .map(([q, x]) => ({ q, subject: x.subject, asked: x.asked, right: x.right, share: ratio(x.right, x.asked), avgMs: x.ms.length ? sum(x.ms) / x.ms.length : null }))
    .sort((a, b) => a.share - b.share || b.asked - a.asked || a.q.localeCompare(b.q))
}

/** The ranking as CSV. */
export function rankingCsv(list: RankEntry[], grade: number): string {
  const head = ['rank', 'username', 'class', 'right', 'questions', 'answering_seconds', 'tests', 'paper', 'taken_at', ...TEST_SUBJECTS.map((s) => `${s}_right`)]
  const safe = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)
  const lines = list.map((e) =>
    [
      e.rank, safe(e.username), grade, e.right, e.questions, (e.answerMs / 1000).toFixed(1), e.tests, e.best.paper ?? '', e.best.started_at,
      ...TEST_SUBJECTS.map((s) => (e.bySubject ? `${e.bySubject[s]?.right ?? 0}/${e.bySubject[s]?.of ?? 0}` : '')),
    ].join(','),
  )
  return [head.join(','), ...lines].join('\n')
}

export type Range = 7 | 30 | 0 // days; 0 = all time
export function inRange(rows: Row[], range: Range, now = Date.now()): Row[] {
  if (!range) return rows
  const from = now - range * 86400000
  return rows.filter((r) => Date.parse(r.started_at) >= from)
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const ratio = (a: number, b: number) => (b > 0 ? a / b : 0)

/** The day of a time in India, as YYYY-MM-DD. */
export const dayIST = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3600000).toISOString().slice(0, 10)

export interface Overview {
  children: number
  talks: number
  finished: number
  left: number
  live: number
  completion: number
  dropRate: number
  minutes: number
  avgMinutes: number
  avgFinishedMinutes: number
  minutesPerChild: number
  voiceTurns: number
  childTurns: number
  acharyaLines: number
  avgTurns: number
  avgVoiceTurns: number
  /** Questions the child gave an answer to (not skips or time-ups). */
  answered: number
  correct: number
  helped: number
  wrong: number
  skipped: number
  cost: number
}

export function overview(rows: Row[], now = Date.now()): Overview {
  const st = rows.map((r) => statusOf(r, now))
  const finished = st.filter((s) => s === 'finished').length
  const left = st.filter((s) => s === 'left').length
  const live = st.filter((s) => s === 'in_progress').length
  const ms = sum(rows.map((r) => r.duration_ms))
  const fin = rows.filter((_, i) => st[i] === 'finished')
  const children = new Set(rows.map((r) => r.username ?? r.id)).size
  return {
    children,
    talks: rows.length,
    finished,
    left,
    live,
    completion: ratio(finished, finished + left),
    dropRate: ratio(left, finished + left),
    minutes: ms / 60000,
    avgMinutes: ratio(ms, rows.length) / 60000,
    avgFinishedMinutes: ratio(sum(fin.map((r) => r.duration_ms)), fin.length) / 60000,
    minutesPerChild: ratio(ms, children) / 60000,
    voiceTurns: sum(rows.map((r) => r.voice_turns)),
    childTurns: sum(rows.map((r) => r.child_turns)),
    acharyaLines: sum(rows.map((r) => r.acharya_lines)),
    avgTurns: ratio(sum(rows.map((r) => r.child_turns + r.acharya_lines)), rows.length),
    avgVoiceTurns: ratio(sum(rows.map((r) => r.voice_turns)), rows.length),
    answered: sum(rows.map(answeredOf)),
    correct: sum(rows.map((r) => r.correct)),
    helped: sum(rows.map((r) => r.helped)),
    wrong: sum(rows.map((r) => r.wrong)),
    skipped: sum(rows.map((r) => r.skipped)),
    cost: sum(rows.map((r) => costOf(r).total)),
  }
}

export interface FunnelStep {
  stage: Stage
  reached: number
  /** Talks that were left at this step. */
  leftHere: number
  /** Share of all talks that reached this step. */
  share: number
}

/** How many talks reached each step, and where the ones that were left stopped. */
export function funnel(rows: Row[], now = Date.now()): FunnelStep[] {
  const fresh = rows.filter((r) => !r.more) // "Tell me more" talks skip the start
  const idx = fresh.map((r) => (statusOf(r, now) === 'finished' ? STAGES.length - 1 : STAGES.indexOf(r.stage)))
  return STAGES.map((stage, i) => {
    const reached = idx.filter((x) => x >= i).length
    const leftHere = fresh.filter((r, k) => idx[k] === i && statusOf(r, now) === 'left').length
    return { stage, reached, leftHere, share: ratio(reached, fresh.length) }
  })
}

export interface Day {
  day: string
  finished: number
  notFinished: number
  cost: number
  minutes: number
}

/** Talks per day (India time), oldest first, with empty days filled in. */
export function perDay(rows: Row[], range: Range, now = Date.now()): Day[] {
  const map = new Map<string, Day>()
  const days = range || Math.max(7, Math.min(90, Math.ceil((now - Math.min(now, ...rows.map((r) => Date.parse(r.started_at)))) / 86400000) + 1))
  for (let i = days - 1; i >= 0; i--) {
    const d = dayIST(new Date(now - i * 86400000).toISOString())
    map.set(d, { day: d, finished: 0, notFinished: 0, cost: 0, minutes: 0 })
  }
  for (const r of rows) {
    const d = map.get(dayIST(r.started_at))
    if (!d) continue
    if (statusOf(r, now) === 'finished') d.finished++
    else d.notFinished++
    d.cost += costOf(r).total
    d.minutes += r.duration_ms / 60000
  }
  return [...map.values()]
}

export interface Voice {
  voiceShare: number // of the child's turns, by voice
  sarvamShare: number // of talks, with Sarvam's voice
  wordsPerTurn: number
  unclearRate: number // of voice answers, not understood
  silenceRate: number // of listening turns, nothing heard
  repeatsPerTalk: number
  secondsPerAnswer: number
  listenMinutes: number
  modelShare: number // of lines asked of the chat model, worded by it
  phoneShare: number
  cost: { tts: number; stt: number; chat: number; total: number; perTalk: number; perFinished: number; max: number }
}

export function voice(rows: Row[], now = Date.now()): Voice {
  const v = sum(rows.map((r) => r.voice_turns))
  const costs = rows.map((r) => costOf(r))
  const sarvam = rows.filter((r) => r.voice === 'sarvam')
  const finished = rows.filter((r) => statusOf(r, now) === 'finished').length
  const total = sum(costs.map((c) => c.total))
  return {
    voiceShare: ratio(v, sum(rows.map((r) => r.child_turns))),
    sarvamShare: ratio(sarvam.length, rows.length),
    wordsPerTurn: ratio(sum(rows.map((r) => r.child_words)), v),
    unclearRate: ratio(sum(rows.map((r) => r.unclear)), v),
    silenceRate: ratio(sum(rows.map((r) => r.silences)), v + sum(rows.map((r) => r.silences))),
    repeatsPerTalk: ratio(sum(rows.map((r) => r.repeats)), rows.length),
    secondsPerAnswer: ratio(sum(rows.map((r) => r.answer_ms_total)), sum(rows.map((r) => r.answered))) / 1000,
    listenMinutes: sum(rows.map((r) => r.listen_ms)) / 60000,
    modelShare: ratio(sum(rows.map((r) => r.chat_used)), sum(rows.map((r) => r.chat_asked))),
    phoneShare: ratio(rows.filter((r) => r.device === 'phone').length, rows.length),
    cost: {
      tts: sum(costs.map((c) => c.tts)),
      stt: sum(costs.map((c) => c.stt)),
      chat: sum(costs.map((c) => c.chat)),
      total,
      perTalk: ratio(total, sarvam.length),
      perFinished: ratio(total, finished),
      max: Math.max(0, ...costs.map((c) => c.total)),
    },
  }
}

export interface Group {
  key: string
  talks: number
  finished: number
  completion: number
  avgMinutes: number
  rightFirst: number // share of answers right on the first try
}

/** Talks grouped by one field (subject, class, language…), biggest first. */
export function groupBy(rows: Row[], field: (r: Row) => string | number | null, now = Date.now()): Group[] {
  const m = new Map<string, Row[]>()
  for (const r of rows) {
    const k = String(field(r) ?? '—')
    m.set(k, [...(m.get(k) ?? []), r])
  }
  return [...m.entries()]
    .map(([key, rs]) => {
      const st = rs.map((r) => statusOf(r, now))
      const finished = st.filter((s) => s === 'finished').length
      const ended = finished + st.filter((s) => s === 'left').length
      return {
        key,
        talks: rs.length,
        finished,
        completion: ratio(finished, ended),
        avgMinutes: ratio(sum(rs.map((r) => r.duration_ms)), rs.length) / 60000,
        rightFirst: ratio(sum(rs.map((r) => r.correct)), sum(rs.map((r) => r.answered))),
      }
    })
    .sort((a, b) => b.talks - a.talks)
}

export interface Child {
  username: string
  talks: number
  finished: number
  minutes: number
  voiceTurns: number
  rightFirst: number
  lastAt: string
  subjects: number
}

/** One line per child (username), most recently active first. Accounts with no talks are added at the end. */
export function children(rows: Row[], accounts: string[] = [], now = Date.now()): Child[] {
  const m = new Map<string, Row[]>()
  for (const r of rows) {
    const k = r.username ?? '(unknown)'
    m.set(k, [...(m.get(k) ?? []), r])
  }
  const out: Child[] = [...m.entries()].map(([username, rs]) => ({
    username,
    talks: rs.length,
    finished: rs.filter((r) => statusOf(r, now) === 'finished').length,
    minutes: sum(rs.map((r) => r.duration_ms)) / 60000,
    voiceTurns: sum(rs.map((r) => r.voice_turns)),
    rightFirst: ratio(sum(rs.map((r) => r.correct)), sum(rs.map((r) => r.answered))),
    lastAt: rs.map((r) => r.updated_at).sort().at(-1) ?? '',
    subjects: new Set(rs.map((r) => r.subject).filter(Boolean)).size,
  }))
  out.sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  for (const a of accounts) if (!m.has(a)) out.push({ username: a, talks: 0, finished: 0, minutes: 0, voiceTurns: 0, rightFirst: 0, lastAt: '', subjects: 0 })
  return out
}

/** Things an admin should look at. */
export function attention(rows: Row[], accounts: string[] = [], now = Date.now()) {
  const today = dayIST(new Date(now).toISOString())
  const used = new Set(rows.map((r) => r.username))
  return {
    leftToday: rows.filter((r) => dayIST(r.started_at) === today && statusOf(r, now) === 'left').length,
    leftAtStart: rows.filter((r) => statusOf(r, now) === 'left' && STAGES.indexOf(r.stage) <= STAGES.indexOf('subject')).length,
    hardToHear: rows.filter((r) => r.voice_turns >= 4 && r.unclear / r.voice_turns > 0.3).length,
    browserVoice: rows.filter((r) => r.voice === 'browser').length,
    neverTalked: accounts.filter((a) => !used.has(a)).length,
  }
}

/** The talks as CSV (numbers only, as stored). */
export function toCsv(rows: Row[], now = Date.now()): string {
  const cols = ['started_at', 'username', 'status', 'stage', 'lang', 'grade', 'subject', 'paper', 'acharya', 'voice', 'input', 'device', 'duration_ms', 'questions', 'answered', 'correct', 'helped', 'wrong', 'skipped', 'timed_out', 'not_reached', 'voice_turns', 'tap_turns', 'acharya_lines', 'silences', 'unclear', 'repeats', 'listen_ms', 'child_words', 'chat_asked', 'chat_used', 'cost_inr'] as const
  const perAcharya = ACHARYA_IDS.map((id) => `cost_${id}_inr`)
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const value = (r: Row, c: (typeof cols)[number]) =>
    c === 'status' ? statusOf(r, now)
    : c === 'cost_inr' ? costOf(r).total.toFixed(2)
    : c === 'answered' ? answeredOf(r) // answers given (skips and time-ups not counted)
    : c === 'not_reached' ? notReachedOf(r)
    : r[c as keyof Row]
  const lines = rows.map((r) =>
    [
      ...cols.map((c) => value(r, c)),
      // Blank when the talk was saved before the split was recorded.
      ...ACHARYA_IDS.map((id) => (r.by_acharya ? (r.by_acharya[id] ? shareCost(r.voice, r.by_acharya[id], sttReadings(r)).total.toFixed(2) : '0.00') : '')),
    ]
      .map(cell)
      .join(','),
  )
  return [[...cols, ...perAcharya].join(','), ...lines].join('\n')
}
