import { useEffect, useMemo, useState, type KeyboardEvent as KeyEvent, type ReactNode } from 'react'
import { ACHARYA, faceOf, type AcharyaId } from '../content/acharyas'
import type { Stage } from '../lib/telemetry'
import { checkPlace, loadAccounts, loadLearned, loadProfiles, loadTalks, removePlace, sampleLearned, sampleProfiles, sampleTalks, type ChildInfo, type LearnedRow } from './data'
import {
  acharyaCosts, answeredOf, attention, children, costOf, funnel, groupBy, inRange, isTest, notReachedOf, overview, paperStats, perDay, questionStats, ranking, rankingCsv, rightOf, shareCost, statusOf, sttReadings, toCsv, voice,
  ACHARYA_IDS, PRICE, CHAT_TOKENS, TEST_SUBJECTS,
  type Day, type Range, type Row,
} from './metrics'
import { TEST } from '../content/session'
import type { Grade } from '../content/types'
import type { AnswerRow } from '../lib/telemetry'
import './admin.css'

/**
 * The admin panel (#/admin): who is using Mahacharya, how long they talk, how far they
 * get and where they stop, and how the voice is doing, in the style of the KRL admin.
 * Reads public.talks (numbers only; see lib/telemetry.ts). Admins only: public.admins.
 */

type Page = 'overview' | 'ranking' | 'talks' | 'children' | 'places' | 'voice' | 'dropoff'
const PAGES: { id: Page; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'ranking', label: 'Ranking' },
  { id: 'talks', label: 'Talks' },
  { id: 'children', label: 'Children' },
  { id: 'voice', label: 'Voice' },
  { id: 'dropoff', label: 'Drop-off' },
  { id: 'places', label: 'Places' },
]

// Chart colours, checked for colour-blind separation (dataviz validator): green, gold.
const C1 = '#1f7a48'
const C2 = '#c4851c'

const SUBJECT_SHORT: Record<string, string> = { maths: 'Maths', physics: 'Physics', chemistry: 'Chem', biology: 'Bio', gk: 'GK' }
const SUBJECT: Record<string, string> = { gk: 'General knowledge', maths: 'Maths', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology', test: 'Test (all subjects)' }
const LANG: Record<string, string> = { en: 'English', hi: 'Hindi', bn: 'Bengali' }
export const STAGE_LABEL: Record<Stage, string> = {
  hello: 'Greeting and details', class: 'Choosing class', subject: 'Choosing subject', warmup: 'Warm-up',
  q1: 'Question 1', q2: 'Question 2', q3: 'Question 3', q4: 'Question 4', q5: 'Question 5', closing: 'Closing', done: 'Finished',
}

/** Short step names for the status badge ("Left at Q2"). */
const STAGE_SHORT: Record<Stage, string> = { hello: 'greeting', class: 'class', subject: 'subject', warmup: 'warm-up', q1: 'Q1', q2: 'Q2', q3: 'Q3', q4: 'Q4', q5: 'Q5', closing: 'closing', done: 'end' }

const n = (x: number) => Math.round(x).toLocaleString('en-IN')
const pct = (x: number) => `${Math.round(x * 100)}%`
const one = (x: number) => (Math.round(x * 10) / 10).toLocaleString('en-IN')
/** Minutes, or hours once it is long. */
const dur = (min: number) => (min >= 120 ? `${one(min / 60)} h` : `${one(min)} min`)
const rs = (x: number) => `₹${x < 100 ? x.toFixed(2) : n(x)}`
const when = (iso: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'
const acharyaName = (id: string) => ACHARYA[id as AcharyaId]?.name.en ?? id
/** A test shows as "Test · Paper 7"; a talk, as its subject. */
const whatOf = (r: Row) => (isTest(r) ? (r.paper ? `Test · Paper ${r.paper}` : 'Test (all subjects)') : (SUBJECT[r.subject ?? ''] ?? '—'))
/** "Left at Q2" for a talk; "Left after 4/15" for a test (its questions aren't the funnel's five). */
const leftAt = (r: Row) => (isTest(r) && r.questions ? `Left after ${r.answered}/${r.questions}` : `Left at ${STAGE_SHORT[r.stage]}`)
/** 3:07 (minutes and seconds). */
const mmss = (ms: number) => {
  const sec = Math.round(ms / 1000)
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}

export default function Admin({ demo, onExit }: { demo: boolean; onExit: () => void }) {
  const [page, setPage] = useState<Page>('overview')
  const [range, setRange] = useState<Range>(30)
  const [rows, setRows] = useState<Row[] | null>(demo ? sampleTalks() : null)
  const [accounts, setAccounts] = useState<string[]>(demo ? Array.from({ length: 10 }, (_, i) => `user${String(i + 1).padStart(2, '0')}`) : [])
  const [profiles, setProfiles] = useState<ChildInfo[]>(demo ? sampleProfiles() : [])
  const [error, setError] = useState<string | null>(null)
  const [loadedAt, setLoadedAt] = useState(Date.now())

  const load = async () => {
    if (demo) return
    setError(null)
    try {
      const [t, a, pr] = await Promise.all([loadTalks(), loadAccounts(), loadProfiles().catch(() => [] as ChildInfo[])])
      setProfiles(pr)
      setRows(t)
      setAccounts(a)
      setLoadedAt(Date.now())
    } catch {
      setError('Could not load the talks. Check the internet, or that this login is an admin.')
    }
  }
  useEffect(() => {
    void load()
    const id = setInterval(() => void load(), 60000) // keep "live now" current
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const now = loadedAt
  const shown = useMemo(() => inRange(rows ?? [], range, now), [rows, range, now])

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand">
          <img src={faceOf('mahacharya')} alt="" width={34} height={34} />
          <b>Mahacharya</b>
          <span className="adm-brand-tag">Admin</span>
        </div>
        <nav>
          {PAGES.map((p) => (
            <button key={p.id} className={page === p.id ? 'on' : ''} onClick={() => setPage(p.id)}>
              {p.label}
            </button>
          ))}
        </nav>
        <button className="adm-exit" onClick={onExit}>
          ← Back to the site
        </button>
      </aside>

      <main className="adm-main">
        <header className="adm-top">
          <h1>{PAGES.find((p) => p.id === page)!.label}</h1>
          <div className="adm-tools">
            {demo && <span className="adm-demo">Sample data</span>}
            <Seg value={range} onChange={setRange} options={[[7, '7 days'], [30, '30 days'], [0, 'All time']]} />
            {!demo && (
              <button className="adm-btn" onClick={() => void load()}>
                Refresh
              </button>
            )}
          </div>
        </header>
        {error && <p className="adm-error">{error}</p>}
        {!rows ? (
          <p className="adm-muted">Loading…</p>
        ) : (
          <>
            {page === 'overview' && <OverviewPage rows={shown} accounts={accounts} range={range} now={now} go={setPage} />}
            {page === 'ranking' && <RankingPage rows={shown} now={now} />}
            {page === 'talks' && <TalksPage rows={shown} now={now} />}
            {page === 'children' && <ChildrenPage rows={shown} accounts={accounts} profiles={profiles} now={now} />}
            {page === 'places' && <PlacesPage demo={demo} />}
            {page === 'voice' && <VoicePage rows={shown} range={range} now={now} />}
            {page === 'dropoff' && <DropPage rows={shown} now={now} />}
          </>
        )}
      </main>
    </div>
  )
}

// ---- pages ------------------------------------------------------------------------

function OverviewPage({ rows, accounts, range, now, go }: { rows: Row[]; accounts: string[]; range: Range; now: number; go: (p: Page) => void }) {
  const o = overview(rows, now)
  const v = voice(rows, now)
  const days = perDay(rows, range, now)
  const att = attention(rows, accounts, now)
  const steps = funnel(rows, now)
  return (
    <>
      <div className="adm-tiles">
        <Tile label="Children" value={n(o.children)} sub={`of ${n(accounts.length)} logins`} />
        <Tile label="Talks started" value={n(o.talks)} sub={o.live ? `${n(o.live)} live now` : 'none live now'} />
        <Tile label="Finished (submissions)" value={n(o.finished)} sub={`${pct(o.completion)} of talks that ended`} />
        <Tile label="Drop-off rate" value={pct(o.dropRate)} sub={`${n(o.left)} left part-way`} warn={o.dropRate > 0.4} />
        <Tile label="Engagement" value={dur(o.minutes)} sub={`${dur(o.minutesPerChild)} per child`} />
        <Tile label="Talk length" value={`${one(o.avgFinishedMinutes)} min`} sub={`finished talks · all: ${one(o.avgMinutes)} min`} />
      </div>

      <Panel title="Voice">
        <div className="adm-tiles in">
          <Tile label="Voice turns" value={n(o.voiceTurns)} sub={`${one(o.avgVoiceTurns)} per talk`} />
          <Tile label="Turns per talk" value={one(o.avgTurns)} sub="Acharya + child, both ways" />
          <Tile label="Answered by voice" value={pct(v.voiceShare)} sub="the rest by tapping" />
          <Tile label="Not understood" value={pct(v.unclearRate)} sub="of spoken answers" warn={v.unclearRate > 0.25} />
          <Tile label="Voice cost (estimate)" value={rs(v.cost.total)} sub={`${rs(v.cost.perFinished)} per finished talk`} />
        </div>
        <button className="adm-link" onClick={() => go('voice')}>
          All voice measures →
        </button>
      </Panel>

      <Panel title="Voice cost by Acharya" note="estimate, most first">
        <AcharyaBars rows={rows} />
        <button className="adm-link" onClick={() => go('voice')}>
          Each Acharya's lines, characters, listening and worded lines →
        </button>
      </Panel>

      <div className="adm-two">
        <Panel title="Talks per day" note="India time">
          <Columns days={days} series={[['finished', 'Finished', C1], ['notFinished', 'Not finished', C2]]} format={n} />
        </Panel>
        <div className="adm-col">
          <Panel title="How answers went">
            <Split
              parts={[
                ['Right first try', o.correct, C1],
                ['Right after a clue', o.helped, '#6fae84'],
                ['Missed', o.wrong, C2],
                ['Skipped', o.skipped, '#b9b2a2'],
              ]}
            />
          </Panel>
          <Panel title="Needs attention" accent>
            <Attn label="Talks left part-way today" value={att.leftToday} />
            <Attn label="Left before the questions began" value={att.leftAtStart} />
            <Attn label="Talks where the child was hard to hear" value={att.hardToHear} />
            <Attn label="Talks on the browser's voice (Sarvam down)" value={att.browserVoice} />
            <Attn label="Logins that never started a talk" value={att.neverTalked} />
          </Panel>
        </div>
      </div>

      <Panel title="Where talks end" note="share of talks that reached each step">
        <Funnel steps={steps} />
        <button className="adm-link" onClick={() => go('dropoff')}>
          Drop-off by subject, class and language →
        </button>
      </Panel>
    </>
  )
}

/**
 * The question texts of a class's papers, by question id, for the admin's tables (the
 * question banks are their own chunk, loaded only when this is shown).
 */
function useQuestionTexts(grade: number | null) {
  const [texts, setTexts] = useState<Map<string, string>>(new Map())
  useEffect(() => {
    if (!grade) return
    let live = true
    void import('../content/quiz').then((quiz) => {
      const out = new Map<string, string>()
      for (let no = 1; no <= TEST.papers; no++) for (const q of quiz.makePaper(grade as Grade, no).questions) out.set(q.id, q.prompt.en)
      if (live) setTexts(out)
    })
    return () => {
      live = false
    }
  }, [grade])
  return texts
}

/**
 * The ranking (Mahacharya Ji: "providing a ranking… first or second"; response time and
 * correctness the factors): per class, each child's best finished test, then how the papers
 * and the questions went.
 */
function RankingPage({ rows, now }: { rows: Row[]; now: number }) {
  const counts = new Map<number, number>()
  for (const r of rows) if (isTest(r) && r.grade) counts.set(r.grade, (counts.get(r.grade) ?? 0) + 1)
  const classes = [...counts.keys()].sort((a, b) => a - b)
  const busiest = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const [picked, setPicked] = useState<number | null>(null)
  const grade = picked !== null && counts.has(picked) ? picked : busiest
  const [open, setOpen] = useState<Row | null>(null)
  const texts = useQuestionTexts(grade)
  if (grade === null)
    return (
      <Panel title="Ranking">
        <p className="adm-muted">No tests in this period yet. Children appear here once they finish a test.</p>
      </Panel>
    )
  const { list, notFinished } = ranking(rows, grade, now)
  const papers = paperStats(rows, grade, now)
  const qs = questionStats(rows, grade, now).slice(0, 15)
  const avgRight = list.length ? list.reduce((a, e) => a + e.right, 0) / list.length : 0
  const top = list[0]
  const download = () => {
    const blob = new Blob([rankingCsv(list, grade)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mahacharya-ranking-class-${grade}-${new Date(now).toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <div className="adm-tiles">
        <Tile label="Children ranked" value={n(list.length)} sub={`class ${grade}`} />
        <Tile label="Finished tests" value={n(list.reduce((a, e) => a + e.tests, 0))} sub={notFinished ? `${n(notFinished)} left part-way, not ranked` : 'none left part-way'} />
        <Tile label="Top score" value={top ? `${n(top.right)}/${n(top.questions)}` : '—'} sub={top ? `${top.username}, ${mmss(top.answerMs)}` : undefined} />
        <Tile label="Average right" value={list.length ? one(avgRight) : '—'} sub={top ? `of ${n(top.questions)} questions` : undefined} />
      </div>
      <Panel
        title={`Class ${grade} ranking`}
        note="click a child for their test"
        actions={
          <>
            <Seg value={grade} onChange={(g) => setPicked(g)} options={classes.map((c) => [c, `Class ${c}`] as [number, string])} />
            <button className="adm-btn" onClick={download} disabled={!list.length}>
              Export CSV
            </button>
          </>
        }
      >
        <Table
          head={['Rank', 'Child', 'Right', 'Answering time', 'Per question', ...TEST_SUBJECTS.map((x) => SUBJECT_SHORT[x]), 'Tests', 'Paper', 'Taken (IST)']}
          rows={list.map((e) => [
            <b key="r">{e.rank}</b>,
            e.username,
            `${n(e.right)}/${n(e.questions)}`,
            mmss(e.answerMs),
            e.best.answered ? `${one(e.answerMs / e.best.answered / 1000)} s` : '—',
            ...TEST_SUBJECTS.map((x) => (e.bySubject?.[x] ? `${e.bySubject[x].right}/${e.bySubject[x].of}` : '—')),
            e.tests,
            e.best.paper ?? '—',
            when(e.best.started_at),
          ])}
          numeric={[0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}
          onRow={(i) => setOpen(list[i].best)}
        />
        <p className="adm-note">
          Ranked on right answers; a tie goes to the child who took less answering time (their clock runs only on their turn). Each child's best finished test counts. This rule is a first proposal: how
          much speed should weigh is still Mahacharya Ji's call. Subject columns show for tests saved from 18 Dec 2026.
        </p>
      </Panel>
      <div className="adm-two">
        <Panel title="Papers" note="hardest first">
          <Table
            head={['Paper', 'Tests', 'Average right', 'Average time']}
            rows={papers.map((p) => [p.paper, p.tests, `${one(p.avgRight)}/${n(p.questions)}`, mmss(p.avgAnswerMs)])}
            numeric={[0, 1, 2, 3]}
          />
          <p className="adm-note">The {n(TEST.papers)} papers of a class should be about as hard as each other. A paper well below the rest may need a question swapped.</p>
        </Panel>
        <Panel title="Most often missed" note="from saved answers">
          <Table
            head={['Question', 'Subject', 'Right', 'Time']}
            rows={qs.map((x) => [
              <span key="q" className="adm-q" title={x.q}>
                {texts.get(x.q) ?? x.q}
              </span>,
              SUBJECT_SHORT[x.subject] ?? x.subject,
              `${n(x.right)}/${n(x.asked)}`,
              x.avgMs !== null ? `${one(x.avgMs / 1000)} s` : '—',
            ])}
            numeric={[2, 3]}
          />
        </Panel>
      </div>
      {open && <TalkView r={open} now={now} onClose={() => setOpen(null)} />}
    </>
  )
}

function TalksPage({ rows, now }: { rows: Row[]; now: number }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Row | null>(null)
  const [status, setStatus] = useState<'all' | 'finished' | 'left' | 'in_progress'>('all')
  const list = rows.filter((r) => {
    const s = statusOf(r, now)
    if (status !== 'all' && s !== status) return false
    if (!q) return true
    const hay = `${r.username} ${whatOf(r)} ${LANG[r.lang] ?? ''} ${acharyaName(r.acharya)} class ${r.grade}`.toLowerCase()
    return hay.includes(q.toLowerCase())
  })
  const download = () => {
    const blob = new Blob([toCsv(list, now)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mahacharya-talks-${new Date(now).toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const o = overview(list, now)
  const shown = list.slice(0, 500)
  return (
    <>
    <div className="adm-tiles">
      <Tile label="Talks" value={n(o.talks)} sub={`${n(o.finished)} finished · ${n(o.left)} left`} />
      <Tile label="Questions answered" value={n(o.answered)} sub={`of ${n(sum(list.map((r) => r.questions)))} questions in these talks`} />
      <Tile label="Right" value={n(o.correct + o.helped)} sub={`${n(o.correct)} first try · ${n(o.helped)} after a clue`} />
      <Tile label="Wrong" value={n(o.wrong)} />
      <Tile label="Skipped" value={n(o.skipped)} sub={timeUps(list) ? `${n(timeUps(list))} of them time up` : 'or "I don\'t know"'} />
      <Tile label="Voice cost (estimate)" value={rs(o.cost)} />
    </div>
    <Panel
      title={`${n(list.length)} talks`}
      note="click a talk for its overview"
      actions={
        <>
          <input className="adm-search" placeholder="Search: child, subject, language…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Seg value={status} onChange={setStatus} options={[['all', 'All'], ['finished', 'Finished'], ['left', 'Left'], ['in_progress', 'Live']]} />
          <button className="adm-btn" onClick={download}>
            Export CSV
          </button>
        </>
      }
    >
      <Table
        head={['When (IST)', 'Child', 'What', 'Class', 'Language', 'Minutes', 'Voice turns', 'Answered', 'Right', 'Skipped', 'Status', 'Cost']}
        rows={shown.map((r) => {
          const s = statusOf(r, now)
          return [
            when(r.started_at),
            r.username ?? '—',
            whatOf(r),
            r.grade ?? '—',
            LANG[r.lang] ?? r.lang,
            one(r.duration_ms / 60000),
            r.voice_turns,
            `${answeredOf(r)}/${r.questions || 5}`,
            rightOf(r),
            r.skipped,
            <Badge key="s" status={s}>{s === 'finished' ? 'Finished' : s === 'left' ? leftAt(r) : 'Live now'}</Badge>,
            r.voice === 'sarvam' ? rs(costOf(r).total) : 'browser',
          ]
        })}
        numeric={[3, 5, 6, 7, 8, 9, 11]}
        onRow={(i) => setOpen(shown[i])}
      />
      {list.length > 500 && <p className="adm-muted">Showing the newest 500. Export CSV has all {n(list.length)}.</p>}
    </Panel>
    {open && <TalkView r={open} now={now} onClose={() => setOpen(null)} />}
    </>
  )
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const timeUps = (rows: Row[]) => sum(rows.map((r) => r.timed_out ?? 0))

/** One talk, opened from the Talks table: everything that was counted, and what it cost, per Acharya. */
function TalkView({ r, now, onClose }: { r: Row; now: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // The page behind stays still while the overview is open (phones scrolled it instead).
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = before
    }
  }, [onClose])
  const s = statusOf(r, now)
  const c = costOf(r)
  const test = isTest(r)
  const tu = r.timed_out ?? 0
  const split = r.by_acharya
    ? ACHARYA_IDS.filter((id) => r.by_acharya![id])
        .map((id) => ({ id, a: r.by_acharya![id], cost: shareCost(r.voice, r.by_acharya![id], sttReadings(r)) }))
        .sort((x, y) => y.cost.total - x.cost.total || y.a.chars - x.a.chars)
    : null
  return (
    <div className="adm-drawer-wrap" onClick={onClose}>
      <aside className="adm-drawer" role="dialog" aria-modal="true" aria-label="Talk overview" onClick={(e) => e.stopPropagation()}>
        <header className="adm-drawer-head">
          <div>
            <h2>
              {r.username ?? '—'} · {when(r.started_at)}
            </h2>
            <p className="adm-muted">
              {whatOf(r)} · {r.grade ? `Class ${r.grade}` : 'class not chosen'} · {LANG[r.lang] ?? r.lang} · {r.device} · {r.input === 'tap' ? 'tapped answers' : 'spoken answers'} ·{' '}
              {r.voice === 'sarvam' ? "Sarvam's voice" : "the browser's voice"}
            </p>
          </div>
          <Badge status={s}>{s === 'finished' ? 'Finished' : s === 'left' ? leftAt(r) : 'Live now'}</Badge>
          <button className="adm-btn" onClick={onClose} aria-label="Close">
            Close
          </button>
        </header>

        <h3>{test ? 'Score' : 'Questions'}</h3>
        <div className="adm-tiles in">
          {test && <Tile label="Score" value={`${n(r.correct)}/${n(r.questions)}`} sub={r.questions ? pct(r.correct / r.questions) : undefined} />}
          <Tile label="Answered" value={`${n(answeredOf(r))}/${n(r.questions)}`} sub="answers given" />
          <Tile label="Right" value={n(rightOf(r))} sub={test ? 'no clues in a test' : `${n(r.correct)} first try · ${n(r.helped)} after a clue`} />
          <Tile label="Wrong" value={n(r.wrong)} />
          <Tile label="Skipped" value={n(r.skipped)} sub={tu ? `${n(tu)} of them time up` : 'skip or "I don\'t know"'} />
          <Tile label="Not reached" value={n(notReachedOf(r))} sub={s === 'finished' ? undefined : 'the talk ended first'} />
        </div>

        {r.answers?.length ? (
          <>
            <h3>Answers</h3>
            <AnswerList r={r} />
          </>
        ) : null}

        <h3>Time</h3>
        <div className="adm-tiles in">
          <Tile label="Length" value={mmss(r.duration_ms)} sub="start to end" />
          <Tile label={test ? 'Answering time' : 'Time on questions'} value={mmss(r.answer_ms_total)} sub={test ? "the child's clock" : 'asking to answer'} />
          <Tile label="Per question" value={r.answered ? `${one(r.answer_ms_total / r.answered / 1000)} s` : '—'} />
          <Tile label="Listening" value={mmss(r.listen_ms)} sub="microphone open" />
        </div>

        <h3>Voice</h3>
        <div className="adm-tiles in">
          <Tile label="Voice turns" value={n(r.voice_turns)} sub={`${n(r.tap_turns)} tapped or typed`} />
          <Tile label="Words spoken" value={n(r.child_words)} sub={r.voice_turns ? `${one(r.child_words / r.voice_turns)} per turn` : undefined} />
          <Tile label="Nothing heard" value={n(r.silences)} />
          <Tile label="Not understood" value={n(r.unclear)} />
          <Tile label="'Say it again'" value={n(r.repeats)} />
          <Tile label="Acharya lines" value={n(r.acharya_lines)} sub={`${n(r.acharya_chars)} characters`} />
          <Tile label="Worded by the model" value={`${n(r.chat_used)}/${n(r.chat_asked)}`} sub="lines asked" />
        </div>

        <h3>Voice cost (estimate)</h3>
        <div className="adm-tiles in">
          <Tile label="Total" value={rs(c.total)} sub={r.voice === 'sarvam' ? undefined : "browser's voice: free"} />
          <Tile label="Speaking (TTS)" value={rs(c.tts)} />
          <Tile label="Listening (STT)" value={rs(c.stt)} />
          <Tile label="Worded lines (chat)" value={rs(c.chat)} />
        </div>
        {split ? (
          <Table
            head={['Acharya', 'Lines', 'Characters', 'Listening', 'Worded', 'Cost', 'Share']}
            rows={split.map(({ id, a, cost }) => [
              <span key="a" className="adm-who">
                <img src={faceOf(id)} alt="" width={22} height={22} />
                {acharyaName(id)}
              </span>,
              n(a.lines),
              n(a.chars),
              mmss(a.listen_ms),
              `${n(a.chat_used)}/${n(a.chat_asked)}`,
              rs(cost.total),
              c.total ? pct(cost.total / c.total) : '—',
            ])}
            numeric={[1, 2, 3, 4, 5, 6]}
          />
        ) : (
          <p className="adm-note">This talk was saved before each Acharya's share was recorded (16 Dec 2026), so its cost can't be split.</p>
        )}
      </aside>
    </div>
  )
}

/** Every question of one talk or test: subject, result, time (saved from 18 Dec 2026). */
function AnswerList({ r }: { r: Row }) {
  const texts = useQuestionTexts(r.grade)
  const result = (a: AnswerRow) => (a.t ? 'Time up' : a.v === 'correct' ? 'Right' : a.v === 'helped' ? 'Right after a clue' : a.v === 'wrong' ? 'Wrong' : 'Skipped')
  return (
    <Table
      head={['#', 'Question', 'Subject', 'Result', 'Time']}
      rows={r.answers!.map((a) => [
        a.i + 1,
        <span key="q" className="adm-q" title={a.q}>
          {texts.get(a.q) ?? '—'}
        </span>,
        SUBJECT_SHORT[a.s] ?? a.s,
        <span key="v" className={`adm-verdict ${a.v === 'correct' || a.v === 'helped' ? 'ok' : a.v === 'wrong' ? 'no' : ''}`}>
          {result(a)}
        </span>,
        `${one(a.ms / 1000)} s`,
      ])}
      numeric={[0, 4]}
    />
  )
}

/** Each Acharya's voice cost as ranked bars: who costs most and least. */
function AcharyaBars({ rows }: { rows: Row[] }) {
  const { list, unsplit } = acharyaCosts(rows)
  const max = Math.max(...list.map((c) => c.total), 0)
  const any = max > 0
  return (
    <div className="adm-abars">
      {list.map((c, i) => (
        <div key={c.id} className="row">
          <span className="who">
            <img src={faceOf(c.id)} alt="" width={26} height={26} />
            {acharyaName(c.id)}
            {any && i === 0 && <em className="tag most">most</em>}
            {any && i === list.length - 1 && <em className="tag least">least</em>}
          </span>
          <span className="track">
            <span className="fill" style={{ width: `${any ? (c.total / max) * 100 : 0}%`, background: C1 }} />
          </span>
          <b>{rs(c.total)}</b>
          <span className="adm-muted">{any ? pct(c.share) : '—'}</span>
        </div>
      ))}
      {unsplit.talks > 0 && (
        <p className="adm-note">
          {n(unsplit.talks)} older {unsplit.talks === 1 ? 'talk' : 'talks'} ({rs(unsplit.total)}) {unsplit.talks === 1 ? 'was' : 'were'} saved before each Acharya's share was recorded (16 Dec 2026) and {unsplit.talks === 1 ? 'is' : 'are'} not in these bars.
        </p>
      )}
    </div>
  )
}

/** The life questions' keys (i18n `AGENT.life` and `AGENT.visit`), named for the table. */
const LIFE_LABEL: Record<string, string> = { dream: 'Wants to be', friends: 'Best friend', shop: 'Shop', school: 'School', class: 'Favourite class', teacher: 'Favourite teacher', tale: 'Favourite story', festival: 'Festival', help: 'Helps with', proud: 'Proud of', learn: 'Wants to learn', travel: 'Would go to', song: 'Song', talkto: 'Talks most with', wonder: 'Wonders about', play: 'Plays', make: 'Made', food: 'Food', cook: 'Cooking', animals: 'Animals & plants', outside: 'On the way to school' }

function ChildrenPage({ rows, accounts, profiles, now }: { rows: Row[]; accounts: string[]; profiles: ChildInfo[]; now: number }) {
  const list = children(rows, accounts, now)
  const about = new Map(profiles.map((p) => [p.username, p]))
  const sibs = (p: ChildInfo) =>
    p.brothers !== null && p.sisters !== null ? (p.brothers + p.sisters === 0 ? 'none' : `${p.brothers} b · ${p.sisters} s`) : p.siblings !== null ? String(p.siblings) : '—'
  return (
    <>
      <Panel title={`${n(list.length)} children`} note="one login = one child">
        <Table
          head={['Login', 'Name', 'Age', 'Lives in', 'Talks', 'Finished', 'Minutes', 'Voice turns', 'Right first try', 'Last active']}
          rows={list.map((c) => {
            const p = about.get(c.username)
            return [c.username, p?.name ?? '—', p?.age ?? '—', p?.place ?? '—', c.talks, c.finished, one(c.minutes), c.voiceTurns, c.talks ? pct(c.rightFirst) : '—', c.lastAt ? when(c.lastAt) : 'never']
          })}
          numeric={[2, 4, 5, 6, 7, 8]}
        />
      </Panel>
      <Panel title="What children told Mahacharya Ji" note="the opening: their application, by voice">
        <Table
          head={['Login', 'Name', 'Age', 'Lives in', 'School', 'Brothers · sisters', 'At home', 'Mother', 'Father', 'Likes', 'Told the Acharyas since', 'Told on']}
          rows={profiles.map((p) => [
            p.username, p.name ?? '—', p.age ?? '—', p.place ?? '—', p.school === '' ? 'none' : (p.school ?? '—'), sibs(p),
            <span key="h" className="adm-q">{p.home ?? '—'}</span>,
            p.mother ?? '—', p.father ?? '—',
            <span key="l" className="adm-q">{p.likes ?? '—'}</span>,
            <span key="m" className="adm-q">{p.more?.length ? p.more.map((m) => `${LIFE_LABEL[m.k] ?? m.k}: ${m.said}`).join(' · ') : '—'}</span>,
            when(p.updated_at),
          ])}
          numeric={[2]}
        />
        <p className="adm-note">Personal details of children: keep this to admins, and get parents' consent before a public launch (DPDP Act).</p>
      </Panel>
    </>
  )
}

/** Places Mahacharya Ji learned from children (not in content/places.ts): look them over, keep or remove. */
function PlacesPage({ demo }: { demo: boolean }) {
  const [list, setList] = useState<LearnedRow[] | null>(demo ? sampleLearned() : null)
  const [known, setKnown] = useState<number | null>(null)
  useEffect(() => {
    void import('../content/places').then((m) => setKnown(m.PLACES.length))
    if (!demo) void loadLearned().then(setList)
  }, [demo])
  const act = async (id: string, what: 'check' | 'remove') => {
    if (demo) return setList((l) => (what === 'remove' ? l!.filter((x) => x.id !== id) : l!.map((x) => (x.id === id ? { ...x, checked: true } : x))))
    const ok = what === 'remove' ? await removePlace(id) : await checkPlace(id)
    if (ok) setList((l) => (what === 'remove' ? l!.filter((x) => x.id !== id) : l!.map((x) => (x.id === id ? { ...x, checked: true } : x))))
  }
  return (
    <Panel title={list ? `${n(list.length)} ${list.length === 1 ? 'place' : 'places'} learned` : 'Places learned'} note={known !== null ? `besides the ${n(known)} places he already knows` : undefined}>
      {!list ? (
        <p className="adm-muted">Loading…</p>
      ) : (
        <Table
          head={['Place', 'State', 'Learned', '']}
          rows={list.map((p) => [
            <span key="n">
              <b>{p.name.en}</b> · {p.name.hi} · {p.name.bn}
            </span>,
            p.state?.en ?? '—',
            when(p.created_at),
            <span key="a" className="adm-place-acts">
              {p.checked ? <em>looked over</em> : <button className="adm-btn" onClick={() => void act(p.id, 'check')}>Looks right</button>}
              <button className="adm-btn" onClick={() => void act(p.id, 'remove')}>Remove</button>
            </span>,
          ])}
        />
      )}
      <p className="adm-note">
        Real towns children named that aren't among Mahacharya Ji's own. Only their names are kept, so he understands the next child from there at once; he tells facts about his own places only. Remove a town whose
        name looks wrong (he will learn it again the next time a child names it).
      </p>
    </Panel>
  )
}

function VoicePage({ rows, range, now }: { rows: Row[]; range: Range; now: number }) {
  const v = voice(rows, now)
  const days = perDay(rows, range, now)
  return (
    <>
      <div className="adm-tiles">
        <Tile label="Voice cost (estimate)" value={rs(v.cost.total)} sub={`${rs(v.cost.perTalk)} per talk on Sarvam`} />
        <Tile label="Most expensive talk" value={rs(v.cost.max)} />
        <Tile label="Cost per finished talk" value={rs(v.cost.perFinished)} />
        <Tile label="Listening time" value={dur(v.listenMinutes)} sub="microphone open" />
        <Tile label="Time per question" value={`${one(v.secondsPerAnswer)} s`} sub="asking to answer" />
      </div>
      <Panel title="How the child is heard">
        <div className="adm-tiles in">
          <Tile label="Answered by voice" value={pct(v.voiceShare)} sub="the rest tapped or typed" />
          <Tile label="Words per answer" value={one(v.wordsPerTurn)} sub="spoken answers" />
          <Tile label="Not understood" value={pct(v.unclearRate)} sub="of spoken answers" warn={v.unclearRate > 0.25} />
          <Tile label="Nothing heard" value={pct(v.silenceRate)} sub="of listening turns" warn={v.silenceRate > 0.25} />
          <Tile label="'Say it again'" value={one(v.repeatsPerTalk)} sub="per talk" />
        </div>
      </Panel>
      <Panel title="How the Acharya speaks">
        <div className="adm-tiles in">
          <Tile label="Sarvam voice" value={pct(v.sarvamShare)} sub="of talks; the rest on the browser's voice" />
          <Tile label="Lines worded by the model" value={pct(v.modelShare)} sub="the rest were the written line" />
          <Tile label="On a phone" value={pct(v.phoneShare)} sub="of talks" />
        </div>
      </Panel>
      <div className="adm-two">
        <Panel title="Voice cost per day" note="estimate, ₹">
          <Columns days={days} series={[['cost', 'Cost', C1]]} format={(x) => rs(x)} axis={(x) => `₹${n(x)}`} />
        </Panel>
        <Panel title="Where the cost goes">
          <Split
            parts={[
              ['Acharya speaking (TTS)', v.cost.tts, C1],
              ['Listening (STT)', v.cost.stt, C2],
              ['Worded lines (chat)', v.cost.chat, '#6a5bc4'],
            ]}
            format={rs}
          />
          <p className="adm-note">
            Estimates at Sarvam's pay-as-you-go prices: speech ₹{PRICE.ttsPer1kChars} per 1,000 characters, listening ₹{PRICE.sttPerMinute} per minute, chat ₹{PRICE.chatInPerM} / ₹{PRICE.chatOutPerM} per
            million tokens in / out (about {CHAT_TOKENS.in} + {CHAT_TOKENS.out} per line). Repeated lines are cached, so the real bill is lower; listening counts the time the microphone was open.
          </p>
        </Panel>
      </div>
      <Panel title="Cost by Acharya" note="estimate, most first">
        <AcharyaBars rows={rows} />
        <AcharyaTable rows={rows} />
        <p className="adm-note">
          Each Acharya is charged for their own voice (what they said), the listening while they were on screen waiting for the child, and the lines the model worded for them. Mahacharya Ji also greets every child, asks the class and
          subject, and opens and closes each test. Talks on the browser's own voice (when Sarvam wasn't available) count in the lines, characters and listening, but cost nothing.
        </p>
      </Panel>
    </>
  )
}

function AcharyaTable({ rows }: { rows: Row[] }) {
  const { list } = acharyaCosts(rows)
  return (
    <Table
      head={['Acharya', 'Talks', 'Lines', 'Characters', 'Listening time', 'Worded lines', 'Speaking ₹', 'Listening ₹', 'Worded ₹', 'Total ₹']}
      rows={list.map((c) => [
        <span key="a" className="adm-who">
          <img src={faceOf(c.id)} alt="" width={22} height={22} />
          {acharyaName(c.id)}
        </span>,
        n(c.talks),
        n(c.lines),
        n(c.chars),
        dur(c.listenMs / 60000),
        n(c.chatAsked),
        rs(c.tts),
        rs(c.stt),
        rs(c.chat),
        rs(c.total),
      ])}
      numeric={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
    />
  )
}

function DropPage({ rows, now }: { rows: Row[]; now: number }) {
  const steps = funnel(rows, now)
  const worst = [...steps].sort((a, b) => b.leftHere - a.leftHere)[0]
  return (
    <>
      <Panel title="Where talks end" note="'Tell me more' talks are left out: they start at the questions">
        <Funnel steps={steps} />
        {worst && worst.leftHere > 0 && (
          <p className="adm-note">
            Most children who leave do it at <b>{STAGE_LABEL[worst.stage].toLowerCase()}</b> ({n(worst.leftHere)} talks).
          </p>
        )}
      </Panel>
      <div className="adm-three">
        <GroupPanel title="By subject" groups={groupBy(rows, (r) => r.subject, now)} name={(k) => (k === 'gk' ? 'GK' : SUBJECT[k] ?? 'Not chosen')} />
        <GroupPanel title="By class" groups={groupBy(rows, (r) => r.grade, now)} name={(k) => (k === '—' ? 'Not chosen' : `Class ${k}`)} />
        <GroupPanel title="By language" groups={groupBy(rows, (r) => r.lang, now)} name={(k) => LANG[k] ?? k} />
      </div>
    </>
  )
}

function GroupPanel({ title, groups, name }: { title: string; groups: ReturnType<typeof groupBy>; name: (k: string) => string }) {
  return (
    <Panel title={title}>
      <Table
        head={['', 'Talks', 'Finish', 'Min', 'Right 1st']}
        rows={groups.map((g) => [name(g.key), g.talks, pct(g.completion), one(g.avgMinutes), pct(g.rightFirst)])}
        numeric={[1, 2, 3, 4]}
      />
    </Panel>
  )
}

// ---- pieces -----------------------------------------------------------------------

function Tile({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className={`adm-tile${warn ? ' warn' : ''}`}>
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  )
}

function Panel({ title, note, actions, accent, children }: { title: string; note?: string; actions?: ReactNode; accent?: boolean; children: ReactNode }) {
  return (
    <section className={`adm-panel${accent ? ' accent' : ''}`}>
      <div className="adm-panel-head">
        <h2>{title}</h2>
        {note && <span className="adm-muted">{note}</span>}
        {actions && <div className="adm-actions">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

function Seg<T extends string | number>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="adm-seg" role="group">
      {options.map(([v, l]) => (
        <button key={String(v)} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Badge({ status, children }: { status: string; children: ReactNode }) {
  return <span className={`adm-badge ${status}`}>{children}</span>
}

function Attn({ label, value }: { label: string; value: number }) {
  return (
    <div className="adm-attn">
      <span>{label}</span>
      <b className={value ? '' : 'zero'}>{n(value)}</b>
    </div>
  )
}

function Table({ head, rows, numeric = [], onRow }: { head: string[]; rows: ReactNode[][]; numeric?: number[]; onRow?: (i: number) => void }) {
  if (!rows.length) return <p className="adm-muted">Nothing here yet.</p>
  return (
    <div className="adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className={numeric.includes(i) ? 'num' : ''}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              {...(onRow
                ? { className: 'click', tabIndex: 0, onClick: () => onRow(i), onKeyDown: (e: KeyEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onRow(i)) }
                : {})}
            >
              {r.map((c, j) => (
                <td key={j} className={numeric.includes(j) ? 'num' : ''}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A bar that adds up to 100%: the parts side by side, with their numbers below. */
function Split({ parts, format = n }: { parts: [string, number, string][]; format?: (x: number) => string }) {
  const total = parts.reduce((a, p) => a + p[1], 0)
  return (
    <div className="adm-split">
      <div className="bar">
        {parts.map(([l, v, c]) =>
          v > 0 ? <span key={l} style={{ flexGrow: v, background: c }} title={`${l}: ${format(v)} (${pct(v / total)})`} /> : null,
        )}
        {!total && <span className="empty" />}
      </div>
      <ul>
        {parts.map(([l, v, c]) => (
          <li key={l}>
            <i style={{ background: c }} />
            <span>{l}</span>
            <b>{format(v)}</b>
            <em>{total ? pct(v / total) : '—'}</em>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The steps of a talk as bars: how many reached each one, and how many stopped there. */
function Funnel({ steps }: { steps: ReturnType<typeof funnel> }) {
  const [hover, setHover] = useState<Stage | null>(null)
  const max = Math.max(1, ...steps.map((s) => s.reached))
  return (
    <div className="adm-funnel">
      {steps.map((s) => (
        <div key={s.stage} className="row" onMouseEnter={() => setHover(s.stage)} onMouseLeave={() => setHover(null)}>
          <span className="name">{STAGE_LABEL[s.stage]}</span>
          <span className="track">
            <span className="fill" style={{ width: `${(s.reached / max) * 100}%`, background: C1 }} />
            <span className="val">{pct(s.share)}</span>
            {hover === s.stage && (
              <span className="adm-tip">
                {n(s.reached)} talks reached {STAGE_LABEL[s.stage].toLowerCase()}
                {s.leftHere ? ` · ${n(s.leftHere)} left here` : ''}
              </span>
            )}
          </span>
          <span className="left">{s.leftHere ? `${n(s.leftHere)} left` : ''}</span>
        </div>
      ))}
    </div>
  )
}

/** Columns per day, stacked when there are two series; hover for the day's numbers; a table view. */
function Columns({ days, series, format, axis = format }: { days: Day[]; series: [keyof Day, string, string][]; format: (x: number) => string; axis?: (x: number) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const total = (d: Day) => series.reduce((a, [k]) => a + (d[k] as number), 0)
  const max = Math.max(...days.map(total), 0)
  const top = max > 0 ? niceTop(max) : 1
  const W = 640
  const H = 200
  const pad = { l: 36, b: 22, t: 8 }
  const band = (W - pad.l) / days.length
  const bar = Math.min(24, band - 2)
  const y = (v: number) => H - pad.b - (v / top) * (H - pad.b - pad.t)
  const label = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return (
    <div className="adm-chart">
      <div className="adm-chart-tools">
        {series.length > 1 && (
          <span className="adm-legend">
            {series.map(([k, l, c]) => (
              <span key={String(k)}>
                <i style={{ background: c }} />
                {l}
              </span>
            ))}
          </span>
        )}
        <Seg value={table ? 'table' : 'chart'} onChange={(v) => setTable(v === 'table')} options={[['chart', 'Chart'], ['table', 'Table']]} />
      </div>
      {table ? (
        <Table head={['Day', ...series.map((s) => s[1])]} rows={[...days].reverse().map((d) => [label(d.day), ...series.map(([k]) => format(d[k] as number))])} numeric={series.map((_, i) => i + 1)} />
      ) : (
        <div className="adm-svg-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Columns per day">
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={pad.l} x2={W} y1={y(top * f)} y2={y(top * f)} className="grid" />
                <text x={pad.l - 6} y={y(top * f) + 4} className="tick" textAnchor="end">
                  {axis(top * f)}
                </text>
              </g>
            ))}
            {days.map((d, i) => {
              const x = pad.l + i * band + (band - bar) / 2
              let base = 0
              const segs = series.map(([k, , c], j) => {
                const v = d[k] as number
                const y0 = y(base)
                base += v
                const y1 = y(base)
                const h = Math.max(0, y0 - y1 - (j > 0 && v > 0 ? 2 : 0)) // 2px surface gap between stacked parts
                const topSeg = series.slice(j + 1).every(([kk]) => !(d[kk] as number))
                return v > 0 ? <path key={String(k)} d={roundedTop(x, y1, bar, h, topSeg ? Math.min(4, h) : 0)} fill={c} /> : null
              })
              return (
                <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={pad.l + i * band} y={pad.t} width={band} height={H - pad.b - pad.t} fill="transparent" />
                  {segs}
                  {(i === 0 || i === days.length - 1 || (days.length <= 10 && i % 2 === 0)) && (
                    <text x={x + bar / 2} y={H - 6} className="tick" textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}>
                      {label(d.day)}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
          {hover !== null && (
            <div className="adm-tip float" style={{ left: `${((pad.l + hover * band + band / 2) / W) * 100}%` }}>
              <b>{label(days[hover].day)}</b>
              {series.map(([k, l]) => (
                <span key={String(k)}>
                  {l}: {format(days[hover][k] as number)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** A column with 4px rounded top corners, square at the baseline. */
function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return ''
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

/** A round number just above `max` for the axis (1, 2, 5 × 10ⁿ). */
function niceTop(max: number) {
  const p = Math.pow(10, Math.floor(Math.log10(max)))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= max) return m * p
  return 10 * p
}

