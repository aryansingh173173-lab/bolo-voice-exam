/**
 * Which of Mahacharya Ji's stories a login hears next (Aryan, 25 Dec 2026: a different one each
 * visit), and whether they were here a moment ago. Only a number and a time per login, kept in
 * this browser; on another device the stories simply begin again.
 */
const KEY = 'bolo.visits.v1'
/** Back within this long is the same visit: a welcome, but no second story and no more questions. */
const SAME_VISIT_MS = 30 * 60_000

interface Visit {
  /** The next story (index in i18n `AGENT.stories`; the runner wraps round at the end). */
  story: number
  at: number
}

function readAll(): Record<string, Visit> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

function writeAll(all: Record<string, Visit>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* no storage: the first story again */
  }
}

/** The story for this visit, and whether it is still the same visit. `known`: a child from before this list, who has heard the first one. */
export function visitOf(who: string, known: boolean, now = Date.now()): { story: number; same: boolean } {
  const v = readAll()[who]
  if (!v || !Number.isInteger(v.story)) return { story: known ? 1 : 0, same: false }
  return { story: v.story, same: now - v.at < SAME_VISIT_MS }
}

/** This login has heard story `story` just now. */
export function heardStory(who: string, story: number, now = Date.now()) {
  writeAll({ ...readAll(), [who]: { story: story + 1, at: now } })
}

/** They are still here (a talk ended, or the next one began): the same visit goes on. */
export function stillHere(who: string, now = Date.now()) {
  const all = readAll()
  if (all[who]) writeAll({ ...all, [who]: { ...all[who], at: now } })
}

/** For the parents' "forget" button. */
export function forgetVisits(who: string) {
  const all = readAll()
  delete all[who]
  writeAll(all)
}
