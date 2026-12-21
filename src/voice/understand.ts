import type { Lang } from '../content/types'
import { cleanUnderstood, type Field, type Profile, type Understood } from '../lib/about'
import { API } from './cloud'

/** How long a child waits for the reading before the rules decide (lib/about.ts `understandLocal`). */
export const UNDERSTAND_WAIT_MS = 3500

let failures = 0
let restUntil = 0

/**
 * A child's answer in the opening, read by Sarvam's chat model (api/about.ts) and checked
 * here (`cleanUnderstood`). Null when there is no server, it fails or is slow: the runner
 * then uses its rules. After three failures in a row it rests for a minute.
 */
export async function understandRemote(ask: { lang: Lang; field: Field; asked: string; said: string; known: Profile }): Promise<Understood | null> {
  if (Date.now() < restUntil) return null
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), UNDERSTAND_WAIT_MS)
  const k = ask.known
  try {
    const r = await fetch(`${API}/about`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        lang: ask.lang, field: ask.field, asked: ask.asked, said: ask.said,
        known: { name: k.name, age: k.age, place: k.place, brothers: k.brothers, sisters: k.sisters, home: k.home, mother: k.mother, father: k.father, likes: k.likes },
      }),
      signal: ctl.signal,
    })
    if (!r.ok) throw new Error(String(r.status))
    const read = cleanUnderstood(await r.json(), ask.field)
    failures = 0
    return read
  } catch {
    if (++failures >= 3) {
      failures = 0
      restUntil = Date.now() + 60_000
    }
    return null
  } finally {
    clearTimeout(timer)
  }
}
