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
  /** Their school's name (Aryan, 25 Dec 2026); '' when they said they don't go to one; null: not asked yet. Kept among `more` in Supabase (`SCHOOL`), so it needs no new column. */
  school: string | null
  /** What the child said to the Acharyas' life questions later on, during a talk or a test ("we will keep gathering more information"). */
  more: LifeNote[]
  lang: Lang
}

/** One answer to a life question (`k`: the question's key in i18n `LIFE`), in the child's words. */
export interface LifeNote {
  k: string
  said: string
}

export const emptyProfile = (lang: Lang): Profile => ({ name: null, age: null, place: null, placeId: null, brothers: null, sisters: null, siblings: null, home: null, mother: null, father: null, likes: null, school: null, more: [], lang })

/** The school's name as a note among `more`, the way Supabase keeps it. */
export const SCHOOL = 'schoolName'

/** A profile saved before a field existed gets it empty; the school comes out of `more`. */
export const fullProfile = (p: Profile): Profile => {
  const more = Array.isArray(p.more) ? p.more : []
  return { ...emptyProfile(p.lang ?? 'en'), ...p, school: p.school ?? more.find((m) => m.k === SCHOOL)?.said ?? null, more: more.filter((m) => m.k !== SCHOOL) }
}

/** `more` as Supabase keeps it: the notes, and the school's name among them. */
export const notesOf = (p: Profile): LifeNote[] => (p.school === null ? p.more : [...p.more.filter((m) => m.k !== SCHOOL), { k: SCHOOL, said: p.school }])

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

/** Lead-ins and endings around a school's name ("I go to", "मेरे स्कूल का नाम … है", "আমি … স্কুলে পড়ি"). */
const SCHOOL_LEADS = [
  /^(?:my\s+school(?:\s*'?s)?(?:\s+name)?\s+is|(?:the\s+)?name\s+of\s+my\s+school\s+is|i\s+(?:go\s+to|study\s+(?:in|at)|read\s+in|am\s+(?:in|at))|it\s+is|it's|mere\s+school\s+ka\s+naam|main)\s+(?:the\s+)?/i,
  /^(?:मेरे\s+)?(?:स्कूल|विद्यालय)\s+का\s+नाम\s+/,
  /^(?:मैं|मै|हम)\s+/,
  /^(?:আমার\s+)?(?:স্কুলের|বিদ্যালয়ের)\s+নাম\s+(?:হলো\s+|হল\s+)?/,
  /^(?:আমি|আমরা)\s+/,
]
const SCHOOL_TAILS = [/\s+(?:hai|mein\s+padh?t[ai]\s+h(?:oon|un|u))$/i, /\s+(?:में\s+पढ़त[ाी]\s+(?:हूँ|हूं|हु)|में\s+जात[ाी]\s+(?:हूँ|हूं|हु)|है)$/, /(?:য়|\s+স্কুলে|এ|তে)?\s+(?:পড়ি|যাই)$/]
const NO_SCHOOL = /\b(?:(?:do\s*n[o']?t|don't|never|not)\s+(?:go|study|been)|no\s+school|school\s+nah?in?)\b|स्कूल\s+(?:नहीं|नही)|नहीं\s+(?:जात|पढ़त)|স্কুলে\s+(?:যাই|পড়ি)\s*না|স্কুল\s+নেই/i

/** The school in what the child said ("I go to Sunrise Public School" → "Sunrise Public School"); '' when they don't go to one. */
export function schoolOf(said: string): string | null {
  const t = said.replace(/[.!?\u0964]+$/g, '').trim()
  if (!t) return null
  if (NO_SCHOOL.test(t)) return ''
  let s = t
  for (const r of SCHOOL_LEADS) s = s.replace(r, '')
  for (const r of SCHOOL_TAILS) s = s.replace(r, '')
  s = s.trim()
  // A long story isn't a name.
  return s && s.split(/\s+/).length <= 9 ? cap(s).slice(0, 80) : null
}

/** Free words from the child, without the question echoed back, kept short. */
export function saidOf(said: string, max = 100): string | null {
  const s = said
    .replace(/[.!?\u0964]+$/g, '')
    .replace(/^(?:i\s+(?:really\s+)?(?:like|love|enjoy)\s+|my\s+favou?rite\s+(?:thing\s+)?is\s+|मुझे\s+|আমার\s+)/i, '')
    .trim()
  return s ? s.slice(0, max) : null
}

// ---- understanding an answer (Mahacharya Ji, 21 Dec 2026: "it runs on a fixed logic, it doesn't use the language's intelligence") ----

/** The details asked in the opening, one question each. */
export type Field = 'name' | 'age' | 'place' | 'school' | 'siblings' | 'home' | 'mother' | 'father' | 'likes'

/** What one answer said: the asked detail (null: not answered), and earlier details the child corrected or added. */
export interface Understood {
  answer: Partial<Profile> | null
  fix: Partial<Profile>
}

const NUMBER_WORD = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch)\b|एक|दो|तीन|चार|पाँच|पांच|छह|सात|এক|দুই|তিন|চার|পাঁচ/i
const CORRECTION = /\b(?:but|also|actually|sorry|wait|no|not|i\s+said|lekin|par|bhi|nahi|nahin)\b|लेकिन|पर\s|भी|नहीं|असल|माफ़|रुको|बोला\s+था|কিন্তু|ও\s|আসলে|না[,\s]|বলেছিলাম/i

const GOING_BACK = /\b(?:but|actually|sorry|wait|i\s+said|i\s+told|lekin)\b|लेकिन|नहीं|बोला\s+था|बताया\s+था|कहा\s+था|কিন্তু|আসলে|বলেছিলাম/i

/**
 * Brothers and sisters the child mentions: only the ones they name ("I also have a sister"
 * says nothing about brothers), or none at all.
 */
export function siblingsMentioned(said: string): Partial<Pick<Profile, 'brothers' | 'sisters'>> {
  const ws = words(said.toLowerCase())
  const out: Partial<Pick<Profile, 'brothers' | 'sisters'>> = {}
  const all = siblingsOf(said)
  if (ws.some((w) => BROTHER.test(w))) out.brothers = all.brothers ?? 1
  if (ws.some((w) => SISTER.test(w))) out.sisters = all.sisters ?? 1
  return out
}

/** Words that are never part of a name ("है", "but", "brother"…): a "name" with them in it is something else. */
const NOT_NAME = /^(?:is|was|my|i|am|and|but|not|no|said|have|has|brothers?|sisters?|mother|father|years?|old|hai|hain|tha|lekin|aur|mera|meri|mere|bhai|behen|bahan|nahi|nahin|है|हैं|था|थी|मैं|मै|मेरा|मेरी|मेरे|और|लेकिन|पर|भाई|बहन|नहीं|पहले|बोला|साल|उम्र|আমি|আমার|আর|কিন্তু|ভাই|বোন|না|বছর|বললাম|ছিল|আছে)$/i
const NAME_FILLER = /^(?:is|hai|है|হল|হলো|ji|जी)$/i

/** A name, if what the child said is one (a name is 1 to 3 words, nothing else in it). */
export function nameFits(said: string, parse: (s: string) => string | null = nameOf): string | null {
  const n = parse(said)
  if (!n) return null
  const ws = n.split(/\s+/).filter((w) => !NAME_FILLER.test(w))
  if (!ws.length || ws.length > 3 || ws.some((w) => NOT_NAME.test(w))) return null
  // A long sentence isn't a name, even when its first words could be.
  if (words(said).length > 7) return null
  return ws.join(' ')
}

/**
 * What one answer to `field` said, by rules (no model): the detail asked for if it fits,
 * and a correction of the brothers and sisters ("I said two brothers, but I also have a
 * sister") when the child goes back to it. `known` is what the child said before.
 */
export function understandLocal(field: Field, said: string, known: Profile): Understood {
  const fix: Partial<Profile> = {}
  const text = said.trim()
  if (!text) return { answer: null, fix }
  // Going back to brothers and sisters: a count or a word like "but", "also", "लेकिन", "भी".
  // In "who lives at home" brothers are an answer ("mummy, papa and my brother"), so there it
  // takes a clear going-back ("I said…", "but", "लेकिन", "नहीं"). Never in the siblings question itself.
  if (field !== 'siblings') {
    const sib = siblingsMentioned(text)
    const back = field === 'home' ? GOING_BACK.test(text) : NUMBER_WORD.test(text) || CORRECTION.test(text)
    if ((sib.brothers !== undefined || sib.sisters !== undefined) && back) {
      const also = /\b(?:also|bhi)\b|भी|ও\s/i.test(text)
      const brothers = sib.brothers ?? (also ? known.brothers ?? 0 : known.brothers ?? 0)
      const sisters = sib.sisters ?? (also ? known.sisters ?? 0 : known.sisters ?? 0)
      Object.assign(fix, { brothers, sisters, siblings: brothers + sisters })
      return { answer: null, fix }
    }
  }
  switch (field) {
    case 'name': {
      const name = nameFits(text)
      return { answer: name ? { name } : null, fix }
    }
    case 'mother':
    case 'father': {
      const name = nameFits(text, parentNameOf)
      return { answer: name ? { [field]: name } : null, fix }
    }
    case 'age': {
      const age = ageOf(text)
      return { answer: age !== null ? { age } : null, fix }
    }
    case 'siblings': {
      const sib = siblingsOf(text)
      return { answer: sib.brothers !== null || sib.sisters !== null || sib.siblings !== null ? sib : null, fix }
    }
    case 'place':
      return { answer: { place: text.slice(0, 60) }, fix }
    case 'school': {
      const school = schoolOf(text)
      return { answer: school !== null ? { school } : null, fix }
    }
    case 'home': {
      const home = homeOf(text)
      return { answer: home ? { home } : null, fix }
    }
    case 'likes': {
      const likes = saidOf(text, 80)
      return { answer: likes ? { likes } : null, fix }
    }
  }
}

/**
 * Checks a reading of an answer (from the chat model, api/about.ts) the way the app needs it:
 * only known details, names of 1–3 words, ages 3–18, counts 0–15, short phrases. Anything
 * else is dropped, so a bad reply can never put nonsense into a child's record.
 */
export function cleanUnderstood(raw: unknown, field: Field): Understood | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { answer?: unknown; fix?: unknown }
  const one = (k: string, v: unknown): Partial<Profile> | null => {
    if (v === null || v === undefined) return null
    if (k === 'name' || k === 'mother' || k === 'father') {
      if (typeof v !== 'string') return null
      const n = nameFits(v, (x) => x.trim() || null)
      return n && n.length <= 30 && !/\d/.test(n) ? { [k]: n } : null
    }
    if (k === 'age') {
      const n = typeof v === 'number' ? v : Number(v)
      return Number.isInteger(n) && n >= 3 && n <= 18 ? { age: n } : null
    }
    if (k === 'brothers' || k === 'sisters') {
      const n = typeof v === 'number' ? v : Number(v)
      return Number.isInteger(n) && n >= 0 && n <= 15 ? { [k]: n } : null
    }
    if (k === 'siblings') {
      if (typeof v === 'object') {
        const o = v as { brothers?: unknown; sisters?: unknown }
        const b = one('brothers', o.brothers), s = one('sisters', o.sisters)
        if (!b && !s) return null
        const out = { ...(b ?? {}), ...(s ?? {}) } as Partial<Profile>
        out.siblings = (out.brothers ?? 0) + (out.sisters ?? 0)
        return out
      }
      const n = typeof v === 'number' ? v : Number(v)
      return Number.isInteger(n) && n >= 0 && n <= 15 ? { siblings: n } : null
    }
    if (k === 'place' || k === 'home' || k === 'likes' || k === 'school') {
      if (typeof v !== 'string') return null
      const t = v.replace(/[<>{}\[\]`*_#|\\]/g, '').replace(/https?:\S+/g, '').trim()
      return t && t.length <= 80 ? { [k]: t } : null
    }
    return null
  }
  const answer = one(field, r.answer)
  const fix: Partial<Profile> = {}
  if (r.fix && typeof r.fix === 'object') {
    for (const [k, v] of Object.entries(r.fix as Record<string, unknown>).slice(0, 8)) {
      if (k === field) continue
      if (k === 'brothers' || k === 'sisters') {
        const x = one(k, v)
        if (x) Object.assign(fix, x)
      } else if (['name', 'age', 'place', 'school', 'siblings', 'home', 'mother', 'father', 'likes'].includes(k)) {
        const x = one(k, v)
        if (x) Object.assign(fix, x)
      }
    }
    if (fix.brothers !== undefined || fix.sisters !== undefined) fix.siblings = (fix.brothers ?? 0) + (fix.sisters ?? 0)
  }
  return { answer, fix }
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
    const p: Profile = fullProfile({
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
      school: null,
      more: Array.isArray(row.more) ? (row.more as LifeNote[]) : [],
      lang: (row.lang as Lang) ?? 'en',
    })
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
    mother: p.mother, father: p.father, likes: p.likes, more: notesOf(p),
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
