import { describe, it, expect } from 'vitest'
import { attention, children, costOf, funnel, groupBy, overview, perDay, statusOf, toCsv, voice, chatCallCost, type Row } from '../src/admin/metrics'

const NOW = Date.parse('2026-12-11T12:00:00Z')
const ago = (min: number) => new Date(NOW - min * 60000).toISOString()

function row(p: Partial<Row>): Row {
  return {
    id: Math.random().toString(36), username: 'user01', started_at: ago(30), updated_at: ago(20), ended_at: null,
    status: 'finished', stage: 'done', lang: 'en', grade: 4, subject: 'gk', acharya: 'mahacharya', more: false,
    voice: 'sarvam', input: 'voice', device: 'phone', questions: 5, answered: 5, correct: 3, helped: 1, wrong: 1, skipped: 0,
    duration_ms: 6 * 60000, acharya_lines: 24, acharya_chars: 2000, child_turns: 15, voice_turns: 15, tap_turns: 0,
    silences: 1, unclear: 2, repeats: 1, listen_ms: 120000, child_words: 45, chat_asked: 12, chat_used: 10, answer_ms_total: 60000,
    ...p,
  }
}

describe('admin numbers', () => {
  it('a talk with no news for 15 minutes counts as left', () => {
    expect(statusOf(row({ status: 'in_progress', updated_at: ago(5) }), NOW)).toBe('in_progress')
    expect(statusOf(row({ status: 'in_progress', updated_at: ago(16) }), NOW)).toBe('left')
    expect(statusOf(row({ status: 'finished', updated_at: ago(600) }), NOW)).toBe('finished')
  })

  it("prices a talk at Sarvam's rates, and nothing on the browser's own voice", () => {
    const c = costOf(row({}))
    expect(c.tts).toBeCloseTo(6) // 2,000 characters × ₹3 per 1,000
    expect(c.stt).toBeCloseTo(0.98) // 2 minutes × ₹0.49
    expect(c.chat).toBeCloseTo(12 * chatCallCost)
    expect(costOf(row({ voice: 'browser' })).total).toBe(0)
  })

  it('completion and drop-off count only talks that ended', () => {
    const rows = [row({}), row({}), row({ status: 'left', stage: 'q2' }), row({ status: 'in_progress', updated_at: ago(1), stage: 'q1' })]
    const o = overview(rows, NOW)
    expect([o.talks, o.finished, o.left, o.live]).toEqual([4, 2, 1, 1])
    expect(o.completion).toBeCloseTo(2 / 3)
    expect(o.dropRate).toBeCloseTo(1 / 3)
    expect(o.children).toBe(1)
  })

  it('the funnel says how far talks got and where the left ones stopped', () => {
    const rows = [row({}), row({ status: 'left', stage: 'q2' }), row({ status: 'left', stage: 'class' }), row({ more: true, status: 'left', stage: 'q1' })]
    const f = funnel(rows, NOW)
    const at = (s: string) => f.find((x) => x.stage === s)!
    expect(at('hello').reached).toBe(3) // "Tell me more" talks are left out
    expect(at('subject').reached).toBe(2)
    expect(at('q2').reached).toBe(2)
    expect(at('q2').leftHere).toBe(1)
    expect(at('class').leftHere).toBe(1)
    expect(at('done').reached).toBe(1)
  })

  it('voice measures', () => {
    const v = voice([row({}), row({ voice: 'browser', input: 'tap', voice_turns: 0, tap_turns: 10, child_turns: 10, unclear: 0, silences: 0, child_words: 0, listen_ms: 0 })], NOW)
    expect(v.voiceShare).toBeCloseTo(15 / 25)
    expect(v.unclearRate).toBeCloseTo(2 / 15)
    expect(v.wordsPerTurn).toBe(3)
    expect(v.sarvamShare).toBe(0.5)
    expect(v.secondsPerAnswer).toBe(12)
  })

  it('children, with logins that never talked at the end', () => {
    const list = children([row({ username: 'user02' }), row({ username: 'user01', updated_at: ago(1) })], ['user01', 'user02', 'user03'], NOW)
    expect(list.map((c) => c.username)).toEqual(['user01', 'user02', 'user03'])
    expect(list[2].talks).toBe(0)
    expect(attention([row({})], ['user01', 'user09'], NOW).neverTalked).toBe(1)
  })

  it('groups, days and CSV', () => {
    expect(groupBy([row({}), row({ subject: 'maths' }), row({ subject: 'maths', status: 'left' })], (r) => r.subject, NOW)[0]).toMatchObject({ key: 'maths', talks: 2, finished: 1, completion: 0.5 })
    const days = perDay([row({})], 7, NOW)
    expect(days).toHaveLength(7)
    expect(days.at(-1)!.finished).toBe(1)
    const csv = toCsv([row({ username: 'a,b' })], NOW).split('\n')
    expect(csv[0].startsWith('started_at,username,status')).toBe(true)
    expect(csv[1]).toContain('"a,b"')
  })
})
