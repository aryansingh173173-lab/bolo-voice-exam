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
 *
 * A place that isn't one of ours must exist before Mahacharya Ji says a word about it
 * (Aryan, 23 Dec 2026: a made-up city got a classmate who "lives there"): the server looks
 * the name up on public lists of places (api/_gazetteer.ts), the model's word isn't enough.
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

const LEADS = [
  /^(?:well|umm?|hmm|oh|yes|ji|haan|हाँ|हां|जी|হ্যাঁ)[\s,]+/i,
  /^(?:(?:i|we)\s+(?:live|stay|am|are|come)\s*(?:in|at|from|near)?|i'?m\s+(?:in|from)|(?:my|our)\s+(?:home|house|town|village|city)(?:'s)?\s*(?:is)?\s*(?:in|at|near|called)?|it(?:'s|\s+is)\s*(?:in|called)?|in|at|from)\s+/i,
  /^(?:(?:main|mein|mai|hum|ham)\s+)?(?:(?:mera|mere|hamara|hamare)\s+(?:ghar|gaon|gaanv|shahar|sheher)\s+)?/i,
  /^(?:(?:मैं|मै|हम|हमलोग)\s+)?(?:(?:मेरा|मेरे|हमारा|हमारे)\s+(?:घर|गाँव|गांव|शहर)(?:\s+का\s+नाम)?\s+)?/,
  /^(?:(?:আমি|আমরা)\s+)?(?:(?:আমার|আমাদের)\s+(?:বাড়ি|বাসা|গ্রাম|গ্রামের নাম|শহর)\s+)?/,
]
const TAILS = [
  /\s+(?:me|mein|main|mai|se)?\s*(?:(?:rehta|rehti|rahta|rahti|rehte|rahte)\s+)?(?:hoon|hun|hu|hai|hain)$/i,
  /\s+(?:में|मे|से)?\s*(?:(?:रहता|रहती|रहते)\s+)?(?:हूँ|हूं|हु|है|हैं)$/,
  /\s+(?:में|मे|से)$/,
  /(?:তে|\s+গ্রামে|\s+শহরে|য়|য়|ে)?\s+(?:থাকি|আছি|বাড়ি)$/,
  /\s+(?:city|town|village|district|शहर|गाँव|गांव|জেলা|শহর|গ্রাম)$/i,
]
/** The place's name in what the child said ("I live in Blimpur" → "Blimpur"), to look up and to say back. */
export function placeWords(said: string): string {
  let s = said.replace(/[.,!?;:\u0964\u0965"“”]/g, ' ').replace(/\s+/g, ' ').trim()
  for (let i = 0; i < 2; i++) for (const r of LEADS) s = s.replace(r, '').trim() || s
  for (const r of TAILS) s = s.replace(r, '').trim() || s
  // Sarvam writes a name inside Bengali in English letters with the ending in Bengali: "Patna-য়".
  s = s.replace(/([a-z])-?[\u0980-\u09FF]+(?=\s|$)/gi, '$1').replace(/-+$/, '')
  s = s.split(' ').slice(0, 4).join(' ').slice(0, 60)
  return /^[a-z]/.test(s) ? s.replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase()) : s
}

const NEAR = [
  /(?:\bnear(?:by| to)?|\bclose to|\bnext to|\bbeside)\s+(.+)$/i,
  /(\S+(?:\s+(?:शहर|जंक्शन))?)\s+(?:के|से)\s+(?:पास|नज़दीक|नजदीक|करीब|क़रीब)(?:\s+(?:में|है))*/,
  /(\S+)\s+(?:ke|se)\s+(?:paas|pass|nazdeek|kareeb)(?:\s+(?:mein|me|hai))*/i,
  /(\S+)\s+(?:কাছে|পাশে|কাছাকাছি)/,
]
const FILLER = /(?<![\p{L}\p{M}])(?:it'?s?|is|its|that|this|a|the|small|very|and|but|village|town|city|place|my|our|house|home|i|we|live|in|वह|वो|यह|ये|एक|छोटा|सा|गाँव|गांव|शहर|जगह|है|और|মানে|এটা|ওটা|একটা|ছোট|গ্রাম|শহর|জায়গা|আর)(?![\p{L}\p{M}])/giu
/** "Hisua, near Nawada": the child lives in the first; the second only helps when the first can't be found. */
export function nearSplit(said: string): { own: string; near: string } | null {
  for (const re of NEAR) {
    const m = said.match(re)
    if (!m) continue
    const own = said.replace(m[0], ' ').replace(/[\s,]+$/, '').trim()
    return { own: own.replace(FILLER, ' ').replace(/[^\p{L}\p{M}]+/gu, '').length >= 3 ? own : '', near: m[1].trim() }
  }
  return null
}

/** What the server says about a place that isn't one of ours. `place` only when `found` is "yes". */
export interface Checked {
  found: 'yes' | 'no' | 'unknown'
  place: Place | null
}

/** Ask the server whether a place is real, and about it (`quick`: only whether, and its names). */
export async function checkPlace(said: string, lang: Lang, quick: boolean, signal?: AbortSignal): Promise<Checked> {
  const none: Checked = { found: 'unknown', place: null }
  try {
    const r = await fetch(`${API}/place`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ said: said.slice(0, 200), lang, name: placeWords(said), quick }),
      signal,
    })
    if (!r.ok) return none
    const d = (await r.json()) as Partial<Checked>
    if (d.found === 'yes') return validPlace(d.place) ? { found: 'yes', place: d.place } : none
    return d.found === 'no' ? { found: 'no', place: null } : none
  } catch {
    return none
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

/** A real place; `{ place: null }`: looked for, and there is no such place; `null`: it couldn't be checked just now. */
export type PlaceAnswer = { place: Place; learned: boolean } | { place: null } | null

/** Learned places looked up this visit: those kept before 23 Dec 2026 were the model's word only. */
const seen = new Set<string>()

/**
 * The place in what the child said: one of ours at once; one learned before, once it is
 * confirmed; else the server's answer (waited for up to PLACE_WAIT_MS; if slower, it is
 * still kept for next time).
 */
export async function findPlace(said: string, lang: Lang, wait = PLACE_WAIT_MS): Promise<PlaceAnswer> {
  if (!said.trim()) return null
  const two = nearSplit(said)
  if (two) {
    const own = two.own ? await findPlace(two.own, lang, wait) : null
    return own?.place ? own : findPlace(two.near, lang, wait)
  }
  const [known, more] = await Promise.all([curated().catch(() => [] as Place[]), learnedPlaces()])
  const hit = matchPlace(said, [...known, ...more])
  if (hit && (known.includes(hit) || seen.has(hit.id))) return { place: hit, learned: false }
  const later = <T,>(ms: number, v: T) => new Promise<T>((r) => setTimeout(() => r(v), ms))
  if (hit) {
    const c = await Promise.race([checkPlace(hit.name.en, 'en', true), later<Checked>(wait, { found: 'unknown', place: null })])
    if (c.found === 'no') return { place: null }
    if (c.found === 'unknown') return null
    seen.add(hit.id)
    return { place: hit, learned: false }
  }
  // Two questions at once: is it real (soon), and what is there to tell about it (slower).
  const quick = checkPlace(said, lang, true)
  const full = checkPlace(said, lang, false).then((c) => {
    if (!c.place) return c
    // Already known under another spelling (the child said it unusually): use that one.
    const same = [...known, ...more].find((k) => k.id === c.place!.id)
    seen.add(c.place.id)
    // Kept for the next child only with something to tell and its names in all three scripts.
    if (!same && c.place.facts.length) void keepPlace(c.place)
    return same ? { ...c, place: same } : c
  })
  const no = new Promise<Checked>((r) => void quick.then((c) => c.found === 'no' && r(c)))
  let c = await Promise.race([full, no, later<Checked | null>(wait, null)])
  // No facts in time, or the full answer failed: whether it is real is enough to go on.
  if (!c || c.found === 'unknown') c = await Promise.race([quick, later<Checked | null>(1500, null)])
  if (c?.found === 'yes' && c.place) return { place: c.place, learned: true }
  return c?.found === 'no' ? { place: null } : null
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
