import type { Question, QuestionResult, SubjectId } from '../content/types'

/** The order subjects are listed in a test's evaluation. */
export const EVAL_ORDER: SubjectId[] = ['maths', 'physics', 'chemistry', 'biology', 'gk']

export interface SubjectScore {
  subject: SubjectId
  /** Questions of this subject in the paper, and how many were right. */
  of: number
  right: number
  /** The child's average answering time on the ones they answered, ms (null: none answered). */
  avgMs: number | null
}

export interface TestScore {
  questions: number
  right: number
  wrong: number
  /** Skipped or "I don't know" (not counting the ones whose time ran out). */
  skipped: number
  timedOut: number
  /** Never asked: the whole test's time ran out first. */
  notReached: number
  /** Right out of all the questions in the paper, 0–100. */
  percent: number
  /** The child's answering time used, and their average per answered question, ms. */
  usedMs: number
  avgMs: number | null
  bySubject: SubjectScore[]
}

const answered = (r: QuestionResult | undefined): r is QuestionResult => !!r && (r.verdict === 'correct' || r.verdict === 'wrong')
const avg = (rs: QuestionResult[]) => (rs.length ? rs.reduce((a, r) => a + (r.answerMs ?? 0), 0) / rs.length : null)

/**
 * What a test came to (screens/Evaluation.tsx). Pure, so it is tested (tests/test.test.ts).
 * `results[i]` is the result of `paper[i]`, missing for a question never reached;
 * `totalLeft` is the answering time left on the child's clock at the end.
 */
export function scoreTest(paper: Question[], results: (QuestionResult | undefined)[], totalMs: number, totalLeft: number): TestScore {
  const done = paper.map((_, i) => results[i]).filter((r): r is QuestionResult => !!r)
  const right = done.filter((r) => r.verdict === 'correct').length
  const timedOut = done.filter((r) => r.timedOut).length
  const bySubject = EVAL_ORDER.map((subject) => {
    const idx = paper.map((q, i) => (q.subject === subject ? i : -1)).filter((i) => i >= 0)
    return {
      subject,
      of: idx.length,
      right: idx.filter((i) => results[i]?.verdict === 'correct').length,
      avgMs: avg(idx.map((i) => results[i]).filter(answered)),
    }
  }).filter((b) => b.of > 0)
  return {
    questions: paper.length,
    right,
    wrong: done.filter((r) => r.verdict === 'wrong').length,
    skipped: done.filter((r) => r.verdict === 'skipped' && !r.timedOut).length,
    timedOut,
    notReached: paper.length - done.length,
    percent: paper.length ? Math.round((right / paper.length) * 100) : 0,
    usedMs: Math.max(0, totalMs - totalLeft),
    avgMs: avg(done.filter(answered)),
    bySubject,
  }
}
