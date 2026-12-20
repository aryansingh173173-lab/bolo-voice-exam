import type { Lang, Tri } from '../content/types'
import type { Place } from '../content/places'
import { API } from '../voice/cloud'
import { authReady, rest } from './auth'

export type { Place }

/**
 * Where the child lives (Mahacharya Ji, 20 Dec 2026: "if he says I live in Patna or
 * Nawada… say one or two things about that place"; Aryan: "store 10, 20 things about
 * Delhi… and the majority of cities… when someone says Nawada and you don't know it, get
 * trained on Nawada for next time").
 *
 * Known places: content/places.ts (its own chunk), and places learned since, kept in
 * Supabase public.places (any signed-in child's browser may add one, only admins change or
 * remove it; supabase/admin.sql). A place nobody knew yet goes to api/place.ts, which asks
 * Sarvam's chat model for its names and a few facts; the answer is kept, so the next child
 * from there gets them at once. Learned facts are not checked by a person: the admin panel
 * lists them (Places) to look over.
 */

const curated = () => import('../content/places').then((m) => m.PLACES)

const isTri = (x: unknown): x is Tri => !!x && typeof x === 'object' && ['en', 'hi', 'bn'].every((l) => typeof (x as Record<string, unknown>)[l] === 'string')
export const validPlace = (p: unknown): p is Place => {
  const x = p as Place
  return !!x && typeof x.id === 'string' && isTri(x.name) && Array.isArray(x.alt) && Array.isArray(x.facts) && x.facts.every(isTri)
}

let learned: Place[] | null = null

/** Places learned so far (Supabase), fetched once per visit. */
export async function learnedPlaces(): Promise<Place[]> {
  if (learned) return learned
  if (!authReady()) return (learned = [])
  try {
    const r = await rest('places?select=id,name,state,alt,facts&order=created_at.desc&limit=3000')
    if (!r.ok) return []
    learned = ((await r.json()) as unknown[]).filter(validPlace)
  } catch {
    return []
  }
  return learned
}

const HI = '\\u0900-\\u097F'
const BN = '\\u0980-\\u09FF'
/** Bengali joins endings to a place's name ("পাটনায়", "কলকাতাতে", "হাওড়ার"); Hindi keeps them apart ("पटना में"). */
const BN_ENDINGS = '(?:য়|য়|তে|র|এর|ের|এ|ে|ও|কে)?'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/**
 * Names that are also everyday words: "गया" is the town Gaya but also "went". It counts
 * only when it stands alone or with a word that marks a place.
 */
const EVERYDAY: Record<string, RegExp> = {
  गया: /^\s*गया\s*$|(?:^|\s)गया\s+(?:में|से|जी|शहर|ज़िला|जिला|जिले|ज़िले)(?:\s|$)/,
}

/** The known place the child named, if any: the longest name or spelling found wins ("Bodh Gaya" over "Gaya"). */
export function matchPlace(said: string, places: Place[]): Place | null {
  const text = said.toLowerCase().replace(/[.,!?;:\u0964\u0965"“”]/g, ' ').replace(/\s+/g, ' ').trim()
  let best: { p: Place; len: number } | null = null
  for (const p of places) {
    const names = [p.name.en, p.name.hi, p.name.bn, ...p.alt].map((a) => a.trim().toLowerCase()).filter((a) => a.length >= 3)
    for (const a of names) {
      const latin = /^[a-z][a-z .'-]*$/.test(a)
      const bn = /[\u0980-\u09FF]/.test(a)
      const re =
        EVERYDAY[a] ??
        (latin
          ? new RegExp(`(?<![a-z])${esc(a)}(?![a-z])`)
          : bn
            ? new RegExp(`(?<![${BN}])${esc(a)}${BN_ENDINGS}(?![${BN}])`)
            : new RegExp(`(?<![${HI}])${esc(a)}(?![${HI}])`)) // not "आराम" for आरा (Arrah)
      if (re.test(text) && (!best || a.length > best.len)) best = { p, len: a.length }
    }
  }
  return best?.p ?? null
}

/** One or two of a place's facts, at random, in the child's language. */
export function placeFacts(p: Place, lang: Lang, n = 2): string[] {
  const all = p.facts.map((f) => f[lang]).filter(Boolean)
  const out: string[] = []
  while (out.length < Math.min(n, all.length)) {
    const f = all[Math.floor(Math.random() * all.length)]
    if (!out.includes(f)) out.push(f)
  }
  return out
}

/** Ask the server about a place nobody knew; null when it isn't a place or the server can't say. */
export async function learnPlace(said: string, lang: Lang, signal?: AbortSignal): Promise<Place | null> {
  try {
    const r = await fetch(`${API}/place`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ said: said.slice(0, 200), lang }), signal })
    if (!r.ok) return null
    const d = (await r.json()) as { place?: unknown }
    return validPlace(d.place) ? d.place : null
  } catch {
    return null
  }
}

/** Keep a learned place: for the rest of this visit, and in Supabase for every child after. */
export async function keepPlace(p: Place): Promise<void> {
  learned = [p, ...(learned ?? []).filter((x) => x.id !== p.id)]
  if (!authReady()) return
  try {
    await rest('places', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ id: p.id, name: p.name, state: p.state ?? null, alt: p.alt, facts: p.facts }),
    })
  } catch {
    /* kept for this visit */
  }
}

/** How long a child waits for a place nobody knew before Mahacharya Ji carries on (it is still learned). */
export const PLACE_WAIT_MS = 7000

/**
 * The place in what the child said: a known one at once, else learned from the server
 * (waited for up to PLACE_WAIT_MS; if slower, it is still kept for next time).
 */
export async function findPlace(said: string, lang: Lang, wait = PLACE_WAIT_MS): Promise<{ place: Place; learned: boolean } | null> {
  if (!said.trim()) return null
  const [known, more] = await Promise.all([curated().catch(() => [] as Place[]), learnedPlaces()])
  const hit = matchPlace(said, [...known, ...more])
  if (hit) return { place: hit, learned: false }
  const learning = learnPlace(said, lang).then((p) => {
    // Already known under another spelling (the child said it unusually): use that one.
    const same = p && [...known, ...more].find((k) => k.id === p.id)
    if (p && !same) void keepPlace(p)
    return same ?? p
  })
  const quick = await Promise.race([learning, new Promise<undefined>((r) => setTimeout(() => r(undefined), wait))])
  return quick ? { place: quick, learned: true } : null
}

/** Warm the known places up before the child is asked (both lists), so the answer is instant. */
export function prefetchPlaces() {
  void curated().catch(() => undefined)
  void learnedPlaces()
}

/** The known places' names in one language: words the listener should expect when the child says where they live. */
export async function placeHints(lang: Lang): Promise<string[]> {
  const known = await curated().catch(() => [] as Place[])
  return known.map((p) => p.name[lang]).slice(0, 50)
}

// ---- a child from the same place (Aryan: "for now, make up names") ----------------------

export interface Friend {
  name: Tri
  female: boolean
}
/** Made-up children "from your town", for now (no real child's name is ever said to another). */
export const FRIENDS: Friend[] = [
  { name: { en: 'Aarav', hi: 'आरव', bn: 'আরভ' }, female: false },
  { name: { en: 'Riya', hi: 'रिया', bn: 'রিয়া' }, female: true },
  { name: { en: 'Kabir', hi: 'कबीर', bn: 'কবীর' }, female: false },
  { name: { en: 'Diya', hi: 'दिया', bn: 'দিয়া' }, female: true },
  { name: { en: 'Ishaan', hi: 'ईशान', bn: 'ঈশান' }, female: false },
  { name: { en: 'Saanvi', hi: 'सान्वी', bn: 'সান্বী' }, female: true },
  { name: { en: 'Arjun', hi: 'अर्जुन', bn: 'অর্জুন' }, female: false },
  { name: { en: 'Aditi', hi: 'अदिति', bn: 'অদিতি' }, female: true },
  { name: { en: 'Rohan', hi: 'रोहन', bn: 'রোহন' }, female: false },
  { name: { en: 'Priya', hi: 'प्रिया', bn: 'প্রিয়া' }, female: true },
  { name: { en: 'Sourav', hi: 'सौरव', bn: 'সৌরভ' }, female: false },
  { name: { en: 'Nisha', hi: 'निशा', bn: 'নিশা' }, female: true },
]

/** A made-up child from the same place, never one with the child's own name. */
export function friendFor(childName: string | null): Friend {
  const own = (childName ?? '').trim().toLowerCase()
  const pool = FRIENDS.filter((f) => ![f.name.en, f.name.hi, f.name.bn].some((n) => n.toLowerCase() === own))
  return pool[Math.floor(Math.random() * pool.length)]
}
