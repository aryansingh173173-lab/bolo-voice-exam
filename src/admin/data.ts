import { rest } from '../lib/auth'
import { STAGES } from '../lib/telemetry'
import type { Row } from './metrics'

/** All talks an admin can see (row-level security: admins see everyone's), newest first. */
export async function loadTalks(): Promise<Row[]> {
  const r = await rest('talks?select=*&order=started_at.desc&limit=10000')
  if (!r.ok) throw new Error(`talks ${r.status}`)
  return (await r.json()) as Row[]
}

/** Every login's username (to spot children who never started a talk). */
export async function loadAccounts(): Promise<string[]> {
  const r = await rest('usernames?select=username&order=username')
  if (!r.ok) return []
  return ((await r.json()) as { username: string }[]).map((x) => x.username)
}

/**
 * Made-up talks for looking at the panel without real data (only in `npm run dev`,
 * at #/admin-demo). The screen says "Sample data" in big letters.
 */
export function sampleTalks(now = Date.now()): Row[] {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]
  const subjects = ['gk', 'maths', 'physics', 'chemistry', 'biology'] as const
  const teacher = { gk: 'mahacharya', maths: 'tapan', physics: 'dev', chemistry: 'meera', biology: 'ananya' } as const
  const rows: Row[] = []
  for (let i = 0; i < 140; i++) {
    const start = now - Math.floor(rnd() * 30 * 86400000)
    const subject = pick(subjects)
    const finished = rnd() < 0.68
    const stage = finished ? 'done' : pick(STAGES.slice(0, 9))
    const qi = Math.max(0, STAGES.indexOf(stage) - 3)
    const answered = finished ? 5 : Math.min(5, Math.max(0, qi - 1))
    const correct = Math.round(answered * (0.4 + rnd() * 0.5))
    const helped = Math.min(answered - correct, Math.round(rnd() * 2))
    const skipped = Math.min(answered - correct - helped, rnd() < 0.3 ? 1 : 0)
    const tap = rnd() < 0.15
    const turns = 3 + answered * 3
    const voiceTurns = tap ? 0 : turns
    const sarvam = rnd() < 0.85
    const dur = (finished ? 6 : 1 + qi) * 60000 * (0.7 + rnd() * 0.8)
    rows.push({
      id: `sample-${i}`,
      username: `user${String(1 + Math.floor(rnd() * 9)).padStart(2, '0')}`,
      started_at: new Date(start).toISOString(),
      updated_at: new Date(start + dur).toISOString(),
      ended_at: new Date(start + dur).toISOString(),
      status: finished ? 'finished' : 'left',
      stage,
      lang: pick(['en', 'en', 'hi', 'hi', 'bn']),
      grade: 2 + Math.floor(rnd() * 5),
      subject: STAGES.indexOf(stage) >= 3 ? subject : null,
      acharya: teacher[subject],
      more: rnd() < 0.1,
      voice: sarvam ? 'sarvam' : 'browser',
      input: tap ? 'tap' : 'voice',
      device: rnd() < 0.7 ? 'phone' : 'desktop',
      questions: 5,
      answered,
      correct,
      helped,
      wrong: answered - correct - helped - skipped,
      skipped,
      duration_ms: Math.round(dur),
      acharya_lines: 4 + answered * 4,
      acharya_chars: (4 + answered * 4) * Math.round(70 + rnd() * 50),
      child_turns: turns,
      voice_turns: voiceTurns,
      tap_turns: turns - voiceTurns,
      silences: Math.round(rnd() * 3),
      unclear: tap ? 0 : Math.round(rnd() * 3),
      repeats: Math.round(rnd() * 2),
      listen_ms: tap ? 0 : Math.round(turns * (4000 + rnd() * 5000)),
      child_words: voiceTurns * Math.round(2 + rnd() * 4),
      chat_asked: answered * 2 + 2,
      chat_used: Math.round((answered * 2 + 2) * (0.7 + rnd() * 0.3)),
      answer_ms_total: answered * Math.round(9000 + rnd() * 14000),
    })
  }
  return rows.sort((a, b) => b.started_at.localeCompare(a.started_at))
}
