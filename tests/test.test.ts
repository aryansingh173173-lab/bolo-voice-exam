import { describe, it, expect } from 'vitest'
import { GRADES, type Lang, type McqQuestion, type NumberQuestion, type Question, type QuestionResult } from '../src/content/types'
import { TEST } from '../src/content/session'
import { PAPER_SUBJECTS, makePaper, nextPaper } from '../src/content/quiz'
import physics from '../src/content/physics'
import { ExamRunner, type RunnerState, type VoiceIn, type VoiceOut } from '../src/lib/runner'
import { scoreTest } from '../src/lib/evaluate'
import { rowOf, stageOf } from '../src/lib/telemetry'
import type { AcharyaId } from '../src/content/acharyas'

/**
 * The test (Aryan, 16 Dec 2026): one test per class, all five subjects mixed in a random
 * order, 20 papers per class, timed, no clues, the evaluation at the end.
 */

describe('the papers', () => {
  it(`each class has ${TEST.papers} papers of ${TEST.perSubject} questions from every subject`, () => {
    for (const g of GRADES)
      for (let no = 1; no <= TEST.papers; no++) {
        const p = makePaper(g, no)
        expect(p.questions).toHaveLength(TEST.perSubject * PAPER_SUBJECTS.length)
        for (const s of PAPER_SUBJECTS) expect(p.questions.filter((q) => q.subject === s), `class ${g} paper ${no} ${s}`).toHaveLength(TEST.perSubject)
        expect(new Set(p.questions.map((q) => q.id)).size).toBe(p.questions.length)
        for (const q of p.questions) if (q.kind === 'mcq') expect(q.answer).toBeGreaterThanOrEqual(0)
      }
  })

  it('the same class and number always give the same paper, maths numbers too', () => {
    const a = makePaper(4, 7).questions
    const b = makePaper(4, 7).questions
    expect(a.map((q) => q.prompt.en)).toEqual(b.map((q) => q.prompt.en))
    // The same ids too, maths included, so answers can be compared across children.
    expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id))
    expect(a.filter((q) => q.subject === 'maths').map((q) => q.id).sort()).toEqual(['maths-4-p7-1', 'maths-4-p7-2', 'maths-4-p7-3'])
    expect(a.map((q) => (q.kind === 'mcq' ? q.choices.map((c) => c.text.en).join('|') : ''))).toEqual(b.map((q) => (q.kind === 'mcq' ? q.choices.map((c) => c.text.en).join('|') : '')))
  })

  it('the 20 papers are all different, and the subjects come in a mixed order', () => {
    for (const g of GRADES) {
      const papers = Array.from({ length: TEST.papers }, (_, i) => makePaper(g, i + 1).questions)
      expect(new Set(papers.map((p) => p.map((q) => q.prompt.en).join('\n'))).size).toBe(TEST.papers)
      // Not five blocks of one subject each: subjects change more often than that.
      for (const p of papers) {
        const changes = p.filter((q, i) => i > 0 && q.subject !== p[i - 1].subject).length
        expect(changes).toBeGreaterThan(PAPER_SUBJECTS.length - 1)
      }
      // And the order differs from paper to paper.
      expect(new Set(papers.map((p) => p.map((q) => q.subject).join(','))).size).toBeGreaterThan(TEST.papers / 2)
    }
  })

  it('over the 20 papers every question of the bank is used equally often', () => {
    const seen = new Map<string, number>()
    for (let no = 1; no <= TEST.papers; no++) for (const q of makePaper(5, no).questions) if (q.subject === 'physics') seen.set(q.id, (seen.get(q.id) ?? 0) + 1)
    expect(seen.size).toBe(physics[5].length)
    expect(new Set(seen.values())).toEqual(new Set([(TEST.papers * TEST.perSubject) / physics[5].length]))
  })

  it('a sitting never gets the paper this browser sat last time', () => {
    const m = new Map<string, string>()
    Object.assign(globalThis, { localStorage: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } })
    const first = nextPaper(4, () => 0.2) // 1 + floor(0.2 × 20) = 5
    expect(first).toBe(5)
    expect(nextPaper(4, () => 0.2)).toBe(6)
    expect(nextPaper(3, () => 0.2)).toBe(5) // each class on its own
  })
})

// ---- a test, with a pretend voice and ears ---------------------------------------------

const tri = (en: string, hi = en, bn = en) => ({ en, hi, bn })
const LIGHT: McqQuestion = {
  id: 'light', kind: 'mcq', answer: 0, subject: 'physics',
  prompt: tri('Which of these gives us light?'),
  explain: tri('The Sun is our biggest source of light.'),
  choices: [{ text: tri('Sun'), alt: [] }, { text: tri('Stone'), alt: [] }, { text: tri('Chair'), alt: [] }],
  talk: { right: tri('Yes!'), clue: tri('Look up at the sky in the morning. What shines?'), follow: tri('Where do you see sunlight at home?'), topic: tri('light') },
}
const SUM: NumberQuestion = { id: 'sum', kind: 'number', answer: 39, subject: 'maths', prompt: tri('What is 25 plus 14?'), explain: tri('25 plus 14 is 39.') }
const OCEAN: McqQuestion = {
  id: 'ocean', kind: 'mcq', answer: 0, subject: 'gk',
  prompt: tri('Which is the largest ocean?'),
  choices: [{ text: tri('Pacific Ocean'), alt: ['pacific'] }, { text: tri('Indian Ocean'), alt: ['indian'] }, { text: tri('Atlantic Ocean'), alt: ['atlantic'] }],
}

/** `null`: silence. `'hang'`: the child says nothing and the turn never ends by itself. */
function rig(paper: Question[], heard: (string | null)[], o: { grade?: 4; questionMs?: number; totalMs?: number; lang?: Lang } = {}) {
  const said: { text: string; who?: AcharyaId }[] = []
  const states: RunnerState[] = []
  const voice: VoiceOut = {
    speak: async (text, _lang, who) => void said.push({ text, who }),
    cancel() {},
    unlock() {},
    hasVoice: () => true,
    onSpeaking: () => () => {},
    onWord: null,
  }
  let hang: (() => void) | null = null
  const ears: VoiceIn = {
    listen: () => {
      const next = heard.shift()
      if (next === 'hang' || next === undefined) return new Promise((resolve) => (hang = () => resolve(null)))
      return Promise.resolve(next === null ? null : { alternatives: [next], text: next })
    },
    finish: () => hang?.(),
    abort: () => {
      hang?.()
      hang = null
    },
    level: () => 0,
  }
  const runner = new ExamRunner({
    lang: o.lang ?? 'en', mode: 'test', speaker: voice, listener: ears, tapMode: false, grade: o.grade, keep: false,
    test: { paper: (g) => ({ grade: g, no: 7, questions: paper }), questionMs: o.questionMs ?? 40_000, totalMs: o.totalMs ?? 360_000 },
  })
  runner.subscribe(() => states.push(runner.getState()))
  const done = new Promise<void>((resolve) => runner.subscribe(() => runner.getState().closing && resolve()))
  return { runner, said, states, lines: () => said.map((x) => x.text), done: () => done.then(() => new Promise((r) => setTimeout(r, 30))) }
}

describe('a test', () => {
  it('asks the class, then each question in its own Acharya’s voice; no clue, no follow-up, no verdict until the end', async () => {
    const { runner, said, states, lines, done } = rig([LIGHT, SUM, OCEAN], ['class four', 'stone', '39', "I don't know"])
    runner.start()
    await done()
    const s = runner.getState()
    expect(lines()[0]).toBe("Namaste! I'm Mahacharya. Welcome to your test.")
    expect(lines()).toContain('Tell me, which class are you in?')
    expect(lines().some((l) => l.startsWith('3 questions, from all five Acharyas.'))).toBe(true)
    expect(said.find((x) => x.text === 'Which of these gives us light?')!.who).toBe('dev')
    expect(said.find((x) => x.text === 'What is 25 plus 14?')!.who).toBe('tapan')
    expect(said.find((x) => x.text === 'Last question! Which is the largest ocean?')!.who).toBe('mahacharya')
    expect(s.results.map((r) => r.verdict)).toEqual(['wrong', 'correct', 'skipped'])
    // Nothing during the test says right or wrong, or helps.
    const during = lines().slice(0, -1)
    expect(during.some((l) => /not quite|correct|right answer|you said|think again|look up at the sky|where do you see/i.test(l))).toBe(false)
    // (Picking the class may get a smile; the questions never do.)
    expect(states.filter((x) => x.question).every((x) => x.mood === null && x.verdict === null && !x.clued)).toBe(true)
    // The end: how many were right, from Mahacharya Ji.
    expect(s.paper).toBe(7)
    expect(s.closing).toBe("That's the end of your test. You got 1 of 3 right. Here is how you did.")
    expect(said.at(-1)).toEqual({ text: s.closing, who: 'mahacharya' })
    expect(s.results.every((r) => typeof r.answerMs === 'number' && r.answerMs >= 0)).toBe(true)
  }, 20000)

  it("counts each Acharya's lines and characters, for the admin panel's cost per Acharya", async () => {
    const { runner, said, done } = rig([LIGHT, SUM, OCEAN], ['class four', 'stone', '39', "I don't know"])
    runner.start()
    await done()
    const st = runner.getStats()
    const charsOf = (who: string) => said.filter((x) => (x.who ?? 'mahacharya') === who).reduce((a, x) => a + x.text.length, 0)
    expect(Object.keys(st.by).sort()).toEqual(['dev', 'mahacharya', 'tapan'])
    for (const who of ['dev', 'mahacharya', 'tapan'] as const) expect(st.by[who]!.chars, who).toBe(charsOf(who))
    expect(Object.values(st.by).reduce((a, v) => a + v!.chars, 0)).toBe(st.acharyaChars)
    expect(Object.values(st.by).reduce((a, v) => a + v!.lines, 0)).toBe(st.acharyaLines)
    expect(Object.values(st.by).reduce((a, v) => a + v!.listenMs, 0)).toBe(st.listenMs)
    // Saved with the talk: the split, the paper, and the time-ups.
    const row = rowOf(runner, { id: 'x', startedAt: Date.now() - 1000, stage: 'done', voice: 'sarvam', more: false, device: 'phone' }, 'finished')
    expect(row).toMatchObject({ subject: 'test', paper: 7, timed_out: 0, questions: 3, answered: 3, correct: 1, wrong: 1, skipped: 1 })
    expect(row.by_acharya!.tapan.chars).toBe(charsOf('tapan'))
    // Every answer, in order: ids and numbers only, never the child's words.
    expect(row.answers!.map(({ i, q, s, v, t }) => [i, q, s, v, t])).toEqual([
      [0, 'light', 'physics', 'wrong', 0],
      [1, 'sum', 'maths', 'correct', 0],
      [2, 'ocean', 'gk', 'skipped', 0],
    ])
    expect(row.answers!.every((a) => a.ms === runner.getState().results[a.i].answerMs)).toBe(true)
    expect(JSON.stringify(row.answers)).not.toMatch(/stone|know/i) // the child's words
  }, 20000)

  it('an answer it did not understand: "say it again" once (not a clue), then it counts', async () => {
    const { runner, lines, done } = rig([LIGHT], ['my uncle lives in goa', 'sun'], { grade: 4 })
    runner.start()
    await done()
    expect(lines()).toContain("I'm not sure I heard that. Say it once more.")
    expect(runner.getState().results[0].verdict).toBe('correct')
  }, 20000)

  it("a question's time runs out: noted as time up, and the next question comes", async () => {
    const { runner, lines, done } = rig([LIGHT, SUM], ['hang', '39'], { grade: 4, questionMs: 400 })
    runner.start()
    await done()
    const [a, b] = runner.getState().results
    expect(a).toMatchObject({ verdict: 'skipped', timedOut: true })
    expect(a.answerMs).toBeGreaterThanOrEqual(350)
    expect(lines()).toContain("Time's up for this one.")
    expect(b.verdict).toBe('correct')
    expect(runner.getState().outOfTime).toBe(false)
  }, 20000)

  it("the whole test's time runs out: it ends there, the rest not reached", async () => {
    const { runner, done } = rig([LIGHT, SUM, OCEAN], ['hang'], { grade: 4, totalMs: 400 })
    runner.start()
    await done()
    const s = runner.getState()
    expect(s.outOfTime).toBe(true)
    expect(s.results.filter(Boolean)).toHaveLength(1)
    expect(s.closing.startsWith("Time's up! That's the end of your test. You got 0 of 3 right.")).toBe(true)
    expect(s.clock!.total).toBe(0)
    const e = scoreTest(runner.paperQuestions, s.results, 400, s.clock!.total)
    expect(e).toMatchObject({ right: 0, timedOut: 1, notReached: 2, usedMs: 400 })
  }, 20000)

  it('the clock runs only on the child’s turn, and the big button cannot pause it', async () => {
    const { runner, states, done } = rig([LIGHT], ['hang', 'sun'], { grade: 4 })
    runner.start()
    await new Promise((r) => setTimeout(r, 1700)) // the brief, the question, then the child's turn (its first 0.6 s ignores the button)
    expect(runner.getState().phase).toBe('listening')
    runner.talk() // ends the turn (nothing said), never pauses
    await done()
    expect(states.some((x) => x.phase === 'paused')).toBe(false)
    expect(states.some((x) => x.phase === 'speaking' && x.clock?.since !== null && x.clock !== null)).toBe(false)
    expect(runner.getState().results[0].verdict).toBe('correct')
  }, 20000)
})

describe('the evaluation', () => {
  const paper = [{ ...LIGHT }, { ...SUM }, { ...OCEAN }, { ...SUM, id: 'sum2' }] as Question[]
  const r = (q: Question, verdict: QuestionResult['verdict'], answerMs: number, timedOut = false): QuestionResult => ({ question: q, verdict, picked: null, heard: '', ms: 0, answerMs, ...(timedOut ? { timedOut } : {}) })

  it('counts right, wrong, skipped, time up and not reached; time per answer; by subject', () => {
    const e = scoreTest(paper, [r(paper[0], 'correct', 4000), r(paper[1], 'wrong', 8000), r(paper[2], 'skipped', 40000, true)], 360_000, 300_000)
    expect(e).toMatchObject({ questions: 4, right: 1, wrong: 1, skipped: 0, timedOut: 1, notReached: 1, percent: 25, usedMs: 60_000, avgMs: 6000 })
    expect(e.bySubject).toEqual([
      { subject: 'maths', of: 2, right: 0, avgMs: 8000 },
      { subject: 'physics', of: 1, right: 1, avgMs: 4000 },
      { subject: 'gk', of: 1, right: 0, avgMs: null },
    ])
  })
})

describe('a test in the admin panel', () => {
  it('its brief counts as the warm-up, and its questions as the five steps in fifths', () => {
    const base = { phase: 'listening', step: null, question: LIGHT, grade: 4, subject: 'physics', paper: 3, closing: '' } as unknown as RunnerState
    expect(stageOf({ ...base, index: 0 }, 15)).toBe('q1')
    expect(stageOf({ ...base, index: 7 }, 15)).toBe('q3')
    expect(stageOf({ ...base, index: 14 }, 15)).toBe('q5')
    expect(stageOf({ ...base, question: null, subject: null, index: 0 }, 15)).toBe('warmup')
    // A talk is as before.
    expect(stageOf({ ...base, paper: null, index: 2 })).toBe('q3')
  })
})
