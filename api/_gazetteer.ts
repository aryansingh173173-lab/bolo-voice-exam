/**
 * Is there really a place with this name? (Aryan, 23 Dec 2026: he said a made-up city and
 * Mahacharya Ji talked about a child who lives there; "first confirm if that city exists".)
 *
 * The chat model is happy to describe towns that don't exist, so its word isn't taken:
 * the name must be on one of two public lists.
 * - Open-Meteo's place search (GeoNames): towns and many villages; big cities abroad count too.
 * - India Post's post offices: small towns GeoNames spells differently or lacks (Warisaliganj).
 * A name in Hindi or Bengali letters is spelled in English ones here and matched by sound (_sounds.ts).
 * Only the place's name is sent: nothing about the child, and from this server, not their phone.
 */

import { indic, soundsLike, spell } from './_sounds.js'

export type Found = 'yes' | 'no' | 'unknown'
export interface Looked {
  found: Found
  /** The name as the list spells it, in plain letters. */
  name?: string
}

/** Plain letters: "Nawāda" → "Nawada". */
export const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim()

/** One key for the ways an Indian name is spelled in English ("Navada", "Nawaada", "Nawada"). */
export const nameKey = (s: string) =>
  plain(s)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(?:district|city|town|village|tehsil|taluka?|block|[bshg]\.?\s?o)\b\.?/g, ' ')
    .replace(/[^a-z]/g, '')
    .replace(/w/g, 'v')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/z/g, 'j')
    .replace(/(.)\1+/g, '$1')

export const sameName = (a: string, b: string) => {
  const x = nameKey(a)
  return x.length >= 2 && x === nameKey(b)
}

/** Whether a name can be looked up at all: the lists are in Latin letters. */
export const latin = (s: string) => /^[\p{Script=Latin}\p{M} .'-]{2,60}$/u.test(s.trim()) && nameKey(s).length >= 2

/** A big city outside India counts ("Kathmandu", "Dhaka", "London"); a hamlet abroad called Gotham doesn't. */
const BIG = 100_000

async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(3500) })
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

interface Geo {
  name?: string
  country_code?: string
  population?: number
}
async function geo(name: string, india: boolean): Promise<string | null> {
  const q = new URLSearchParams({ name: plain(name), count: '10', language: 'en', format: 'json', ...(india ? { countryCode: 'IN' } : {}) })
  const d = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${q}`)) as { results?: Geo[] }
  const hit = (Array.isArray(d?.results) ? d.results : []).find(
    (g) => typeof g.name === 'string' && sameName(g.name, name) && (g.country_code === 'IN' || (g.population ?? 0) >= BIG),
  )
  return hit ? plain(hit.name!) : null
}

interface Post {
  Name?: string
  District?: string
}
async function post(name: string): Promise<string | null> {
  const d = (await getJson(`https://api.postalpincode.in/postoffice/${encodeURIComponent(plain(name))}`)) as { PostOffice?: Post[] | null }[]
  if (!Array.isArray(d)) throw new Error('post: not a list')
  for (const o of d[0]?.PostOffice ?? []) for (const n of [o.Name, o.District]) if (typeof n === 'string' && sameName(n, name)) return plain(n)
  return null
}

/**
 * A name in Hindi or Bengali letters. The lists only know English spellings, and there are
 * several of each, so everything that begins the same way is fetched and compared by sound.
 */
async function lookUpSound(name: string): Promise<Looked> {
  const spelled = spell(name)
  if (!spelled.length || spelled[0].replace(/ /g, '').length < 3) return { found: 'unknown' }
  const starts = [...new Set(spelled.flatMap((s) => [s.split(' ')[0].slice(0, 5), s.slice(0, 5).trim()]))].filter((s) => s.length >= 3).slice(0, 4)
  const same = (n: unknown): n is string => typeof n === 'string' && spelled.some((s) => soundsLike(s, plain(n).replace(/\([^)]*\)/g, ' ').replace(/\b(?:[bshg]\.?\s?o)\b\.?/gi, ' ')))
  const asks = [
    ...starts.map((s) => async () => {
      const q = new URLSearchParams({ name: s, count: '100', language: 'en', format: 'json', countryCode: 'IN' })
      const d = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${q}`)) as { results?: Geo[] }
      return (Array.isArray(d?.results) ? d.results : []).map((g) => g.name)
    }),
    // The whole name too: a common beginning ("Raja…") has more towns than one answer holds.
    ...spelled.slice(0, 2).map((s) => async () => {
      const q = new URLSearchParams({ name: s, count: '20', language: 'en', format: 'json' })
      const d = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${q}`)) as { results?: Geo[] }
      return (Array.isArray(d?.results) ? d.results : []).filter((g) => g.country_code === 'IN' || (g.population ?? 0) >= BIG).map((g) => g.name)
    }),
    ...starts.map((s) => async () => {
      const d = (await getJson(`https://api.postalpincode.in/postoffice/${encodeURIComponent(s)}`)) as { PostOffice?: Post[] | null }[]
      if (!Array.isArray(d)) throw new Error('post: not a list')
      return (d[0]?.PostOffice ?? []).flatMap((o) => [o.Name, o.District])
    }),
  ]
  let failed = 0
  // The first match is enough; the rest needn't be waited for.
  const hit = await new Promise<string | null>((done) => {
    let left = asks.length
    for (const a of asks)
      void a()
        .then((names) => names.find(same), () => (failed++, undefined))
        .then((n) => {
          if (n) done(plain(n))
          if (!--left) done(null)
        })
  })
  return hit ? { found: 'yes', name: hit } : { found: failed ? 'unknown' : 'no' }
}

/** Look one name up. "no" only when both lists answered and neither has it. */
export async function lookUp(name: string): Promise<Looked> {
  if (indic(name)) return lookUpSound(name)
  if (!latin(name)) return { found: 'unknown' }
  const ask = (p: Promise<string | null>) => p.then((n) => ({ ok: true, n }), () => ({ ok: false, n: null as string | null }))
  const [a, b] = await Promise.all([ask(geo(name, true)), ask(post(name))])
  const hit = a.n ?? b.n
  if (hit) return { found: 'yes', name: hit }
  const c = await ask(geo(name, false))
  if (c.n) return { found: 'yes', name: c.n }
  return { found: a.ok && b.ok && c.ok ? 'no' : 'unknown' }
}

/** The first of these spellings that is a real place. */
export async function lookUpAny(names: string[]): Promise<Looked> {
  const list = [...new Map(names.filter(latin).map((n) => [nameKey(n), n])).values()].slice(0, 3)
  if (!list.length) return { found: 'unknown' }
  const all = await Promise.all(list.map(lookUp))
  return all.find((x) => x.found === 'yes') ?? all.find((x) => x.found === 'unknown') ?? { found: 'no' }
}
