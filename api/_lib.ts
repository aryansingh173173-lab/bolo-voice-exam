/**
 * Shared bits for the Sarvam AI voice functions (Vercel Functions in /api).
 * Files starting with "_" are not routes. The Sarvam key lives only here, on the
 * server, in the SARVAM_API_KEY environment variable; the browser never sees it.
 */
declare const process: { env: Record<string, string | undefined> }

export const env = (name: string) => process.env[name]?.trim() || ''
export const sarvamKey = () => env('SARVAM_API_KEY')

/** Own keys only: "constructor" or "toString" must not count as a language or an Acharya. */
const has = <T extends object>(o: T, k: string | null): k is Extract<keyof T, string> => k !== null && Object.prototype.hasOwnProperty.call(o, k)

const LOCALES = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' } as const
export const localeOf = (lang: string | null): string | null => (has(LOCALES, lang) ? LOCALES[lang] : null)

type L = 'en' | 'hi' | 'bn'
/**
 * Each Acharya's Sarvam Bulbul v3 voice. Every v3 voice speaks all the Indian languages, but
 * not equally well: these are the ones Sarvam's guide recommends for Hindi, and for Bengali
 * where its picks differ (docs.sarvam.ai, "Bulbul v3 best practices", read 23 Dec 2026).
 * Aryan the same day: Meera's Hindi "seems so unnatural"; she had `roopa`, a Bengali pick that
 * broke a short Hindi line into six pieces, and Dev had `aditya`, a pick for no language.
 * Override one with SARVAM_SPEAKER_<ID> (SARVAM_SPEAKER_MEERA=…), or Mahacharya Ji's per
 * language with SARVAM_SPEAKER_EN / _HI / _BN (or SARVAM_SPEAKER).
 */
// Not `dev` for Dev Acharya: that voice measures about 215 Hz, a woman's range.
const same = (v: string): Record<L, string> => ({ en: v, hi: v, bn: v })
export const VOICES = {
  mahacharya: same('shubh'),
  meera: same('suhani'),
  tapan: same('ratan'),
  dev: { ...same('ashutosh'), bn: 'rehan' },
  ananya: { ...same('priya'), bn: 'roopa' },
} as const
export type Who = keyof typeof VOICES

/** The Acharya a request asks for: none means Mahacharya Ji; anything unknown is refused (null). */
export const whoOf = (who: string | null): Who | null => (who === null || who === '' ? 'mahacharya' : has(VOICES, who) ? who : null)

export const speakerFor = (lang: L, who: Who = 'mahacharya') =>
  env(`SARVAM_SPEAKER_${who.toUpperCase()}`) ||
  (who === 'mahacharya' ? env(`SARVAM_SPEAKER_${lang.toUpperCase()}`) || env('SARVAM_SPEAKER') : '') ||
  VOICES[who][lang]
/**
 * How each Acharya speaks: all of them calm, like Mahacharya Ji (Aryan, 23 Dec 2026: "a calm,
 * relaxed, natural Hindi accent voice" for everyone). Two things make it so:
 * - a low temperature, so the voice stays the same from one line to the next (without it
 *   Meera's lines wandered from 222 to 286 Hz);
 * - the same unhurried tempo as his. The voices don't talk equally fast by themselves (reading
 *   one line, `ratan` took 5.1 s, `shubh` 5.8, `ashutosh` 6.8, `suhani` 7.2, `priya` 7.4), so
 *   each has its own pace: the quick ones are slowed down, the slow ones not, since slowing
 *   those too made them drag and stop between words. `priya` still did at 1 on our own lines
 *   (measured live, 24 Dec 2026: 6.7 letters a second in Hindi, the other four 7.9 to 9.0, with
 *   breaks where there is no comma), so Ananya is helped along; it isn't hurried, only level.
 */
const PACE: Record<Who, number> = { mahacharya: 0.84, tapan: 0.88, dev: 0.95, meera: 1, ananya: 1.15 }
export const ttsSettings = (who: Who = 'mahacharya') => ({
  model: env('SARVAM_TTS_MODEL') || 'bulbul:v3',
  pace: Number(env(who === 'mahacharya' ? 'SARVAM_PACE_MAHACHARYA' : 'SARVAM_PACE') || PACE[who]),
  temperature: Number(env('SARVAM_CALM') || 0.4),
})
/** If Sarvam turns an Acharya's voice down, someone else says it: a woman for a woman, a man for a man. */
export const STAND_IN: Record<Who, Who> = { mahacharya: 'tapan', tapan: 'dev', dev: 'tapan', meera: 'ananya', ananya: 'meera' }
const clean = (parts: (string | number)[]) => parts.join('.').replace(/[^a-z0-9.]/gi, '')
/** One Acharya's voice in all three languages, and how they speak. */
const ownTag = (who: Who) => {
  const t = ttsSettings(who)
  return clean([t.model, ...new Set((['en', 'hi', 'bn'] as const).map((l) => speakerFor(l, who))), t.pace, t.temperature])
}
/** Mahacharya Ji's sentences were bought under this key before each Acharya had their own; while his voice is the same, they are still used. */
const HIS = { now: 'bulbulv3.shubh.0.84.0.4', kept: 'bulbulv3.shubh.shubh.shubh.roopa.ratan.aditya.priya.0.92.calm0.84.0.4' }
/**
 * With `who`: the key api/tts.ts keeps that Acharya's sentences under, so changing one voice
 * buys only that Acharya's lines again. Without: all five together, which goes into every
 * audio URL, so no browser replays an old voice from its own cache.
 */
export const voiceTag = (who?: Who): string => {
  if (!who) return (Object.keys(VOICES) as Who[]).map(ownTag).join('-')
  const own = ownTag(who)
  return own === HIS.now ? HIS.kept : own
}

const isLocal = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)

/**
 * Only this app's own pages may spend the Sarvam credits. A browser on any other site
 * sends its own address in Origin/Referer and is refused; it also gets no CORS headers,
 * so it can't read a reply. Allowed: the site being called, this project's production
 * and deployment addresses (Vercel's system variables), hosts in ALLOWED_ORIGINS, and
 * localhost, but localhost only when the functions themselves run locally (npm run dev).
 *
 * Scripts can fake these headers, so this is the first wall, not the only one:
 * `tooMany()` caps how much any one caller can spend.
 */
export function allowedCaller(req: Request): boolean {
  const from = req.headers.get('origin') || req.headers.get('referer')
  if (!from) return false
  let host: string
  try {
    host = new URL(from).host
  } catch {
    return false
  }
  const here = new URL(req.url).host
  if (isLocal(here)) return isLocal(host)
  const ok = [here, env('VERCEL_PROJECT_PRODUCTION_URL'), env('VERCEL_URL'), env('VERCEL_BRANCH_URL'), ...env('ALLOWED_ORIGINS').split(',')]
    .map((h) => h.trim())
    .filter(Boolean)
  return !isLocal(host) && ok.includes(host)
}

// Recent paid calls per caller, kept in this server instance's memory.
const hits = new Map<string, number[]>()

/**
 * True when a caller has made too many paid calls in the last minute: `perIp` from one
 * address (Vercel sets x-real-ip itself, so it can't be faked) and ten times that from
 * everyone together. Audio the CDN already has never reaches the function, so it doesn't count.
 */
export function tooMany(req: Request, kind: string, perIp: number): boolean {
  const now = Date.now()
  if (hits.size > 5000) hits.clear()
  const ip = (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown').trim()
  const over = (key: string, limit: number) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000)
    const full = recent.length >= limit
    if (!full) recent.push(now)
    hits.set(key, recent)
    return full
  }
  return over(`${kind}:${ip}`, perIp) || over(`${kind}:*`, perIp * 10)
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  })
}

/** A short reason for the app; the details go to the server log. */
export async function sarvamError(r: Response): Promise<Response> {
  console.error('sarvam', r.status, (await r.text()).slice(0, 400))
  const reason = r.status === 402 ? 'out-of-credits' : r.status === 429 ? 'rate-limited' : r.status === 403 ? 'bad-key' : 'sarvam-error'
  return json({ error: reason }, r.status === 429 ? 429 : 502)
}

/** Opens the connection to Sarvam ahead of time: no key is sent and nothing is asked for, so it costs nothing. */
export async function wake(req: Request): Promise<Response> {
  if (allowedCaller(req) && !tooMany(req, 'wake', 30)) await fetch('https://api.sarvam.ai/', { method: 'HEAD', signal: AbortSignal.timeout(3000) }).catch(() => null)
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
