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

/**
 * Each Acharya's Sarvam Bulbul v3 voice (every v3 voice speaks all the Indian languages).
 * Mahacharya Ji keeps his man's voice in all three languages; the women have women's
 * voices. Override one with SARVAM_SPEAKER_<ID> (SARVAM_SPEAKER_MEERA=…), or Mahacharya
 * Ji's per language with SARVAM_SPEAKER_EN / _HI / _BN (or SARVAM_SPEAKER).
 */
// Not `dev` for Dev Acharya: that voice measures about 215 Hz, a woman's range; `aditya` is a man's.
export const VOICES = { mahacharya: 'shubh', meera: 'roopa', tapan: 'ratan', dev: 'aditya', ananya: 'priya' } as const
export type Who = keyof typeof VOICES

/** The Acharya a request asks for: none means Mahacharya Ji; anything unknown is refused (null). */
export const whoOf = (who: string | null): Who | null => (who === null || who === '' ? 'mahacharya' : has(VOICES, who) ? who : null)

export const speakerFor = (lang: 'en' | 'hi' | 'bn', who: Who = 'mahacharya') =>
  env(`SARVAM_SPEAKER_${who.toUpperCase()}`) ||
  (who === 'mahacharya' ? env(`SARVAM_SPEAKER_${lang.toUpperCase()}`) || env('SARVAM_SPEAKER') : '') ||
  VOICES[who]
/**
 * How each Acharya speaks. Mahacharya Ji is the calm one (Aryan, 23 Dec 2026: "with calm
 * voice since he's the Mahacharya"): slower than the others and with less rise and fall
 * (Sarvam's guide: 0.8 to 0.9 for a relaxed pace, temperature 0.3 to 0.5 for a steady one).
 */
export const ttsSettings = (who: Who = 'mahacharya') => ({
  model: env('SARVAM_TTS_MODEL') || 'bulbul:v3',
  pace: who === 'mahacharya' ? Number(env('SARVAM_PACE_MAHACHARYA') || 0.84) : Number(env('SARVAM_PACE') || 0.92),
  temperature: who === 'mahacharya' ? Number(env('SARVAM_CALM') || 0.4) : null,
})
/** If Sarvam turns an Acharya's voice down, someone else says it: a woman for a woman, a man for a man. */
export const STAND_IN: Record<Who, Who> = { mahacharya: 'tapan', tapan: 'dev', dev: 'tapan', meera: 'ananya', ananya: 'meera' }
const clean = (parts: (string | number)[]) => parts.join('.').replace(/[^a-z0-9.]/gi, '')
/**
 * The other four's part of every audio key. Written exactly as it was before Mahacharya Ji
 * got his own pace, so their sentences already bought from Sarvam are still used.
 */
const othersTag = () => {
  const t = ttsSettings('meera')
  const others = (Object.keys(VOICES) as Who[]).filter((w) => w !== 'mahacharya').map((w) => speakerFor('en', w))
  return clean([t.model, speakerFor('en'), speakerFor('hi'), speakerFor('bn'), ...others, t.pace])
}
/** Goes into every audio URL, so changing any voice never replays old cached audio. With `who`: that Acharya's own (api/tts.ts keeps sentences under it). */
export const voiceTag = (who?: Who) => {
  if (who && who !== 'mahacharya') return othersTag()
  const calm = ttsSettings()
  return `${othersTag()}.calm${clean([calm.pace, calm.temperature!])}`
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
