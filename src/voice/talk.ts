import type { Grade, Lang, SubjectId } from '../content/types'
import type { AcharyaId } from '../content/acharyas'
import { API } from './cloud'

/**
 * The Acharya's next line, worded by Sarvam's chat model through api/talk.ts.
 *
 * The runner decides everything that matters (right or wrong, when to hint, when to
 * move on) and always has a scripted line ready; this only asks for warmer wording
 * that picks up what the child actually said. It answers null when there is no
 * server, the server fails, or the reply takes too long, and the scripted line is said.
 */

export type TalkKind = 'open' | 'right' | 'hint' | 'reveal' | 'reply' | 'close'

export interface TalkRequest {
  kind: TalkKind
  lang: Lang
  who: AcharyaId
  grade: Grade
  subject: SubjectId
  question?: string
  answer?: string
  explain?: string
  choices?: string[]
  said?: string
  asked?: string
  already?: string
  follow?: boolean
  /** The line written for this moment (QuestionTalk), for the model to say in its own way. */
  suggest?: string
  /** The follow-up question written for this question, to end on. */
  next?: string
  notes?: string[]
  /** For the closing turn: what the child knew, what to come back to, what they got right this time after last time. */
  knew?: string
  back?: string
  progress?: string
}

/** Asks for a line; null means "say the scripted one". */
export type Chat = (req: TalkRequest, signal: AbortSignal) => Promise<string | null>

/** How long a child waits for a worded line before the Acharya says the scripted one. */
export const TALK_WAIT_MS = 3500

let failures = 0
let restUntil = 0

export const sarvamChat: Chat = async (req, signal) => {
  // After three failures in a row, stop waiting on the server for a minute.
  if (Date.now() < restUntil) return null
  const ctl = new AbortController()
  const stop = () => ctl.abort()
  signal.addEventListener('abort', stop)
  const timer = setTimeout(stop, TALK_WAIT_MS)
  const failed = () => {
    if (signal.aborted) return null // the child moved on: not the server's fault
    if (++failures >= 3) {
      failures = 0
      restUntil = Date.now() + 60_000
    }
    return null
  }
  try {
    const r = await fetch(`${API}/talk`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctl.signal,
    })
    if (!r.ok) return failed()
    const d = (await r.json()) as { line?: unknown }
    if (typeof d.line !== 'string' || !d.line.trim()) return failed()
    failures = 0
    return d.line.trim()
  } catch {
    return failed()
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', stop)
  }
}
