import type { Lang } from '../content/types'
import { parseNumbers } from '../voice/numbers'
import { authReady, rest } from './auth'

/**
 * What a child tells Mahacharya Ji about themselves at the very start (Mahacharya Ji,
 * 20 Dec 2026: "the application form… the child's name, where they live… brothers and
 * sisters, who else lives at home"): the application filled in by talking, not typing.
 * One per login. Kept in this browser and in Supabase (public.profiles: the child's own
 * row, admins read all; supabase/admin.sql). The questions and the summary are in
 * runner.ts `opening()`; these are the plain helpers, tested in tests/about.test.ts.
 */
export interface Profile {
  name: string | null
  age: number | null
  /** The place in the child's words, or its name when Mahacharya Ji knows it. */
  place: string | null
  /** The known place's id (content/places.ts or a learned one), when there is one. */
  placeId: string | null
  brothers: number | null
  sisters: number | null
  /** Brothers and sisters together, when the child gave only a total. */
  siblings: number | null
  /** Who else lives at home, in the child's words. */
  home: string | null
  /** The parents' names (Mahacharya Ji, 20 Dec 2026: "this is your parents, this parent's name is this"). */
  mother: string | null
  father: string | null
  /** What the child likes doing, in their words ("आपको क्या अच्छा लगता है?"). */
  likes: string | null
  /** What the child said to the Acharyas' life questions later on, during a talk or a test ("we will keep gathering more information"). */
  more: LifeNote[]
  lang: Lang
}

/** One answer to a life question (`k`: the question's key in i18n `LIFE`), in the child's words. */
export interface LifeNote {
  k: string
  said: string
}

export const emptyProfile = (lang: Lang): Profile => ({ name: null, age: null, place: null, placeId: null, brothers: null, sisters: null, siblings: null, home: null, mother: null, father: null, likes: null, more: [], lang })

/** A profile saved before a field existed gets it empty. */
export const fullProfile = (p: Profile): Profile => ({ ...emptyProfile(p.lang ?? 'en'), ...p, more: Array.isArray(p.more) ? p.more : [] })

const PUNCT = /[.,!?;:"“”'’()\u0964\u0965]/g
// "I'm" stays one word ("Im"), so the lead-in is still recognised.
const words = (s: string) => s.replace(/['’]/g, '').replace(PUNCT, ' ').split(/\s+/).filter(Boolean)
const cap = (w: string) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)

/** Lead-ins and endings around a name ("my name is", "मेरा नाम … है", "আমার নাম"). */
const NAME_LEADS = [
  /^(?:hi|hello|namaste|namaskar|ji|haan|yes)\s+/i,
  /^(?:my\s+name\s+is|my\s+name's|name\s+is|i\s+am|i'm|im|it's|its|this\s+is|myself|mera\s+naam|mera\s+nam|mera\s+name|meraa\s+naam)\s+/i,
  /^(?:नमस्ते|हाँ|हां|जी)\s+/,
  /^(?:मेरा\s+नाम|मेरा\s+नम|मैं|मै)\s+/,
  /^(?:নমস্কার|হ্যাঁ)\s+/,
  /^(?:আমার\s+নাম|আমি)\s+/,
]
const NAME_TAILS = [/\s+(?:hai|hoon|hu|hun|ji)$/i, /\s+(?:है|हूँ|हूं|हु|जी)$/, /\s+(?:আছে|হল|হলো)$/]

/** The child's name from what they said ("मेरा नाम रिया है" → "रिया", "my name is riya" → "Riya"). */
export function nameOf(said: string): string | null {
  let s = words(said).join(' ').trim()
  for (let i = 0; i < 3; i++) for (const r of NAME_LEADS) s = s.replace(r, '')
  for (const r of NAME_TAILS) s = s.replace(r, '')
  const ws = s.split(' ').filter(Boolean).slice(0, 3)
  const name = ws.map(cap).join(' ').trim()
  return name && name.length <= 30 && !/\d/.test(name) ? name : null
}

/** The child's age: the number they said, if it is a child's age. */
export function ageOf(said: string): number | null {
  const n = parseNumbers(said).filter((x) => Number.isInteger(x) && x >= 3 && x <= 18)
  return n.length ? n[n.length - 1] : null
}

const BROTHER = /^(?:brothers?|bro|bhai|bhaiya|bhaiyya|bhaii|भाई|भैया|भइया|ভাই|দাদা|dada)$/i
const SISTER = /^(?:sisters?|sis|behen|bahen|behan|bahan|didi|बहन|बहनें|बहिन|दीदी|বোন|দিদি|bon)$/i
const NONE = /\b(?:no|none|nobody|zero|alone|only\s+child|koi\s+nahi|koi\s+nahin|nahi|nahin)\b|कोई\s*नहीं|नहीं|अकेल|কেউ\s*নেই|নেই|কেউ\s*না|একা/i

/**
 * Brothers and sisters from what the child said: "two brothers and one sister",
 * "दो भाई और एक बहन", "এক ভাই আর দুই বোন", "एक भाई" (no number → one), "none" → 0,
 * or only a total ("three") → `siblings`.
 */
export function siblingsOf(said: string): Pick<Profile, 'brothers' | 'sisters' | 'siblings'> {
  const ws = words(said.toLowerCase())
  let brothers: number | null = null
  let sisters: number | null = null
  const before = (i: number) => {
    for (let k = i - 1; k >= Math.max(0, i - 2); k--) {
      const n = parseNumbers(ws[k])
      if (n.length) return n[0]
    }
    return 1
  }
  ws.forEach((w, i) => {
    // "भाई-बहन" said together is the question echoed back, not an answer.
    const parts = w.split('-')
    if (parts.length > 1) return
    if (BROTHER.test(w)) brothers = (brothers ?? 0) + before(i)
    else if (SISTER.test(w)) sisters = (sisters ?? 0) + before(i)
  })
  if (brothers !== null || sisters !== null) return { brothers: brothers ?? 0, sisters: sisters ?? 0, siblings: (brothers ?? 0) + (sisters ?? 0) }
  if (NONE.test(said)) return { brothers: 0, sisters: 0, siblings: 0 }
  const n = parseNumbers(said).filter((x) => Number.isInteger(x) && x >= 0 && x <= 15)
  return { brothers: null, sisters: null, siblings: n.length ? n[n.length - 1] : null }
}

/** Who lives at home, in the child's words, without the question echoed ("at home there is…"). */
export function homeOf(said: string): string | null {
  let s = said.replace(/[.!?\u0964]+$/g, '').trim()
  s = s
    .replace(/^(?:at\s+home\s+(?:there\s+(?:is|are)\s+)?|in\s+my\s+home\s+|my\s+home\s+has\s+|with\s+me\s+)/i, '')
    .replace(/^(?:घर\s+(?:पर|में)\s+|मेरे\s+घर\s+(?:पर|में)\s+)/, '')
    .replace(/^(?:বাড়িতে\s+|আমার\s+বাড়িতে\s+)/, '')
    .trim()
  return s ? s.slice(0, 100) : null
}

/** Lead-ins before a parent's name ("my mother's name is", "मेरी माँ का नाम", "আমার মায়ের নাম"). */
const PARENT_LEADS = [
  /^(?:(?:mere|meri)\s+)?(?:mummy|mummy|mammi|maa|mata\s*ji|papa|pitaji|pita\s*ji|abbu|ammi)\s+(?:ka\s+)?(?:naam|nam|name)\s+(?:hai\s+)?/i,
  /^(?:(?:my|her|his)\s+)?(?:mothers?|moms?|mums?|mummys?|mommys?|mamas?|maas?|ammis?|fathers?|dads?|daddys?|papas?|pitajis?|abbus?)\s+(?:name\s+)?(?:is\s+)?/i,
  /^(?:(?:मेरी|मेरे)\s+)?(?:माँ|मां|मम्मी|माता\s*जी|माताजी|अम्मी|पापा|पिताजी|पिता\s*जी|पिता|अब्बू)\s+(?:का\s+)?(?:नाम\s+)?/,
  /^(?:আমার\s+)?(?:মায়ের|মায়ের|মার|মা|বাবার|বাবা)\s+(?:নাম\s+)?/,
]

/** A parent's name from what the child said ("my mother's name is Sunita" → "Sunita", "पापा का नाम राजेश है" → "राजेश"). */
export function parentNameOf(said: string): string | null {
  let s = words(said).join(' ').trim()
  for (const r of PARENT_LEADS) s = s.replace(r, '')
  return s ? nameOf(s) : null
}

/** Free words from the child, without the question echoed back, kept short. */
export function saidOf(said: string, max = 100): string | null {
  const s = said
    .replace(/[.!?\u0964]+$/g, '')
    .replace(/^(?:i\s+(?:really\s+)?(?:like|love|enjoy)\s+|my\s+favou?rite\s+(?:thing\s+)?is\s+|मुझे\s+|আমার\s+)/i, '')
    .trim()
  return s ? s.slice(0, max) : null
}

// ---- where it is kept ---------------------------------------------------------------

const KEY = 'bolo.about.v1'

function readAll(): Record<string, Profile> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

/** This login's profile as this browser last saw it. */
export function cachedProfile(username: string): Profile | null {
  const p = readAll()[username]
  return p ? fullProfile(p) : null
}

/** This login's profile from Supabase (its own row), or the cached one when offline. */
export async function loadProfile(username: string): Promise<Profile | null> {
  const cached = cachedProfile(username)
  if (!authReady()) return cached
  try {
    const r = await rest('profiles?select=*&limit=1')
    if (!r.ok) return cached
    const [row] = (await r.json()) as Record<string, unknown>[]
    if (!row) return null
    const p: Profile = {
      name: (row.name as string) ?? null,
      age: (row.age as number) ?? null,
      place: (row.place as string) ?? null,
      placeId: (row.place_id as string) ?? null,
      brothers: (row.brothers as number) ?? null,
      sisters: (row.sisters as number) ?? null,
      siblings: (row.siblings as number) ?? null,
      home: (row.home as string) ?? null,
      mother: (row.mother as string) ?? null,
      father: (row.father as string) ?? null,
      likes: (row.likes as string) ?? null,
      more: Array.isArray(row.more) ? (row.more as LifeNote[]) : [],
      lang: (row.lang as Lang) ?? 'en',
    }
    writeCache(username, p)
    return p
  } catch {
    return cached
  }
}

function writeCache(username: string, p: Profile | null) {
  try {
    const all = readAll()
    if (p) all[username] = p
    else delete all[username]
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* no storage */
  }
}

/** Keep the profile: in this browser, and in Supabase when signed in. */
export async function saveProfile(username: string, p: Profile): Promise<void> {
  writeCache(username, p)
  if (!authReady()) return
  const row: Record<string, unknown> = {
    name: p.name, age: p.age, place: p.place, place_id: p.placeId, brothers: p.brothers, sisters: p.sisters, siblings: p.siblings, home: p.home, lang: p.lang,
    mother: p.mother, father: p.father, likes: p.likes, more: p.more,
  }
  try {
    const send = () =>
      rest('profiles?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(row),
      })
    let r = await send()
    // Until supabase/admin.sql's newer columns exist, save without them (PostgREST names the missing one).
    for (let i = 0; !r.ok && i < 4; i++) {
      const missing = /'([a-z_]+)' column/.exec(await r.text().catch(() => ''))?.[1]
      if (!missing || !(missing in row)) break
      delete row[missing]
      r = await send()
    }
  } catch {
    /* kept in this browser; saved next time */
  }
}

/** Forget it (the parents' "Clear saved talks"): here and in Supabase (row-level security keeps it to this login's own row). */
export async function forgetProfile(username: string): Promise<void> {
  writeCache(username, null)
  if (!authReady()) return
  try {
    await rest('profiles?user_id=not.is.null', { method: 'DELETE' })
  } catch {
    /* offline */
  }
}
