import type { SavedTalk } from './runner'

/**
 * The talk going on right now, kept in this tab (sessionStorage: gone when the tab is
 * closed, never sent anywhere), so a reload or a phone clearing its memory doesn't send the
 * child back to the story (Aryan, 23 Dec 2026). Per login; forgotten after three hours.
 */
export interface Kept {
  who: string
  /** Reopen it by itself after a reload; false once the child has left with the X: then only an unfinished opening is taken up again. */
  live: boolean
  /** Its row in the admin panel (lib/telemetry.ts), so it stays one talk. */
  id: string
  startedAt: number
  talk: SavedTalk
}

const KEY = 'bolo.now.v1'
const FRESH_MS = 3 * 60 * 60_000

export function keepTalk(k: Kept | null) {
  try {
    if (k) sessionStorage.setItem(KEY, JSON.stringify(k))
    else sessionStorage.removeItem(KEY)
  } catch {
    /* no storage, or full: the talk just isn't kept */
  }
}

export function keptTalk(who: string): Kept | null {
  try {
    const k = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Kept | null
    return k && k.who === who && k.talk?.v === 1 && Date.now() - k.talk.at < FRESH_MS ? k : null
  } catch {
    return null
  }
}
