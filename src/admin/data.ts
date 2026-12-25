import { SCHOOL } from '../lib/about'
import { rest } from '../lib/auth'
import type { Place } from '../content/places'
import { STAGES, type AcharyaShare, type AnswerRow } from '../lib/telemetry'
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
  /** Mahacharya Ji's part (hello, class, subject), and the rest for whoever asked the questions. */
  const split = (chars: number, listen: number, chat: number, lines: number, who: string[], test: boolean) => {
    const out: Record<string, AcharyaShare> = {}
    const head = !who.length ? 1 : test ? 0.22 : 0.14 // his share: the greeting, the class and subject, a test's brief and end
    const parts = who.length
    const add = (id: string, f: number) => {
      const a = (out[id] ??= { lines: 0, chars: 0, listen_ms: 0, chat_asked: 0, chat_used: 0 })
      a.lines += Math.round(lines * f)
      a.chars += Math.round(chars * f)
      a.listen_ms += Math.round(listen * f)
      a.chat_asked += Math.round(chat * f)
      a.chat_used += Math.round(chat * f * 0.85)
    }
    add('mahacharya', head)
    for (const id of who) add(id, (1 - head) / parts)
    return out
  }
  for (let i = 0; i < 140; i++) {
    const start = now - Math.floor(rnd() * 30 * 86400000)
    // Some are tests (all five subjects, 15 questions); older ones have no per-Acharya split.
    if (rnd() < 0.18) {
      const finished = rnd() < 0.75
      const reached = finished ? 15 : 1 + Math.floor(rnd() * 13)
      const correct = Math.round(reached * (0.35 + rnd() * 0.55))
      const timedOut = Math.round(rnd() * 2)
      const skipped = Math.min(reached - correct, timedOut + (rnd() < 0.4 ? 1 : 0))
      const chars = 900 + reached * 160
      const dur = (2 + reached * 0.45) * 60000
      const grade = 2 + Math.floor(rnd() * 5)
      const paper = 1 + Math.floor(rnd() * 20)
      // Its answers: three questions per subject (real bank ids; maths ids as a paper makes them), results to match the counts.
      const ids: [string, string][] = []
      for (const s of ['maths', 'physics', 'chemistry', 'biology', 'gk']) {
        const pool = [1, 2, 3, 4, 5, 6].sort(() => rnd() - 0.5).slice(0, 3)
        pool.forEach((k, j) => ids.push([s === 'maths' ? `maths-${grade}-p${paper}-${j + 1}` : `${s}-${grade}-${k}`, s]))
      }
      ids.sort(() => rnd() - 0.5)
      const wrong = reached - correct - skipped
      const verdicts = [...Array(correct).fill('correct'), ...Array(Math.max(0, wrong)).fill('wrong'), ...Array(skipped).fill('skipped')].sort(() => rnd() - 0.5)
      let ups = timedOut
      const answers: AnswerRow[] = verdicts.slice(0, reached).map((v, i) => {
        const up = v === 'skipped' && ups > 0 ? (ups--, 1) : 0
        return { i, q: ids[i][0], s: ids[i][1], v, ms: up ? 40000 : Math.round(2500 + rnd() * 16000), t: up as 0 | 1 }
      })
      const listen = answers.reduce((a, x) => a + x.ms, 0)
      rows.push({
        id: `sample-t${i}`,
        username: `user${String(1 + Math.floor(rnd() * 9)).padStart(2, '0')}`,
        started_at: new Date(start).toISOString(),
        updated_at: new Date(start + dur).toISOString(),
        ended_at: new Date(start + dur).toISOString(),
        status: finished ? 'finished' : 'left',
        stage: finished ? 'done' : (`q${Math.min(5, Math.max(1, Math.ceil((reached / 15) * 5)))}` as Row['stage']),
        lang: pick(['en', 'en', 'hi', 'hi', 'bn']),
        grade,
        subject: 'test',
        acharya: 'mahacharya',
        more: false,
        voice: 'sarvam',
        input: 'voice',
        device: rnd() < 0.7 ? 'phone' : 'desktop',
        questions: 15,
        answered: reached,
        correct,
        helped: 0,
        wrong,
        skipped,
        duration_ms: Math.round(dur),
        acharya_lines: 4 + reached * 2,
        acharya_chars: chars,
        child_turns: reached + 1,
        voice_turns: reached + 1,
        tap_turns: 0,
        silences: Math.round(rnd() * 3),
        unclear: Math.round(rnd() * 2),
        repeats: Math.round(rnd() * 2),
        listen_ms: listen,
        child_words: reached * 2,
        chat_asked: 0,
        chat_used: 0,
        answer_ms_total: listen,
        paper,
        timed_out: answers.filter((a) => a.t).length,
        answers,
        by_acharya: split(chars, listen, 0, 4 + reached * 2, ['tapan', 'dev', 'meera', 'ananya', 'mahacharya'], true),
      })
      continue
    }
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
      paper: null,
      timed_out: 0,
      // Talks from before 16 Dec 2026 have no split.
      by_acharya:
        now - start > 20 * 86400000
          ? null
          : split((4 + answered * 4) * 95, tap ? 0 : turns * 6500, answered * 2 + 2, 4 + answered * 4, STAGES.indexOf(stage) >= 3 ? [teacher[subject]] : [], false),
    })
  }
  return rows.sort((a, b) => b.started_at.localeCompare(a.started_at))
}

/** What each child told Mahacharya Ji in the opening (public.profiles; admins read all). */
export interface ChildInfo {
  username: string
  name: string | null
  age: number | null
  place: string | null
  brothers: number | null
  sisters: number | null
  siblings: number | null
  home: string | null
  mother?: string | null
  father?: string | null
  likes?: string | null
  /** Kept among `more` in the table (lib/about.ts `SCHOOL`). */
  school?: string | null
  more?: { k: string; said: string }[]
  updated_at: string
}

export async function loadProfiles(): Promise<ChildInfo[]> {
  const r = await rest('profiles?select=*&order=updated_at.desc')
  return r.ok ? ((await r.json()) as ChildInfo[]).map(withSchool) : []
}

/** The school's name out of the notes, into its own column; '' (doesn't go to one) stays. */
export function withSchool(c: ChildInfo): ChildInfo {
  const more = Array.isArray(c.more) ? c.more : []
  return { ...c, school: more.find((m) => m.k === SCHOOL)?.said ?? null, more: more.filter((m) => m.k !== SCHOOL) }
}

/** Places learned since content/places.ts (public.places), newest first. */
export interface LearnedRow extends Place {
  checked: boolean
  created_at: string
}
export async function loadLearned(): Promise<LearnedRow[]> {
  const r = await rest('places?select=id,name,state,alt,facts,checked,created_at&order=created_at.desc')
  return r.ok ? ((await r.json()) as LearnedRow[]) : []
}

/** Mark a learned place looked over, or remove it (admins only, by row-level security). */
export async function checkPlace(id: string): Promise<boolean> {
  const r = await rest(`places?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ checked: true }) })
  return r.ok
}
export async function removePlace(id: string): Promise<boolean> {
  const r = await rest(`places?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  return r.ok
}

/** Sample details and learned places for #/admin-demo. */
export function sampleProfiles(): ChildInfo[] {
  const at = new Date().toISOString()
  return [
    { username: 'user01', name: 'Riya', age: 9, place: 'Patna', brothers: 1, sisters: 1, siblings: 2, home: 'mummy, papa and dadi', mother: 'Sunita', father: 'Rajesh', likes: 'drawing and cricket', school: 'Sunrise Public School', more: [{ k: 'animals', said: 'a cow and a mango tree' }, { k: 'food', said: 'khichdi' }], updated_at: at },
    { username: 'user02', name: 'Aman', age: 10, place: 'Nawada', brothers: 0, sisters: 2, siblings: 2, home: 'my parents and my uncle', updated_at: at },
    { username: 'user04', name: 'Sourav', age: 8, place: 'Howrah', brothers: 0, sisters: 0, siblings: 0, home: 'baba, ma and thakuma', updated_at: at },
  ]
}
export function sampleLearned(): LearnedRow[] {
  return [
    {
      id: 'warisaliganj', checked: false, created_at: new Date().toISOString(),
      name: { en: 'Warisaliganj', hi: 'वारिसलीगंज', bn: 'ওয়ারিসলিগঞ্জ' }, state: { en: 'Bihar', hi: 'बिहार', bn: 'বিহার' }, alt: [], facts: [],
    },
  ]
}

