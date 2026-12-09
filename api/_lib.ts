/**
 * Shared bits for the Sarvam AI voice functions (Vercel Functions in /api).
 * Files starting with "_" are not routes. The Sarvam key lives only here, on the
 * server, in the SARVAM_API_KEY environment variable; the browser never sees it.
 */
declare const process: { env: Record<string, string | undefined> }

export const env = (name: string) => process.env[name]?.trim() || ''
export const sarvamKey = () => env('SARVAM_API_KEY')

const LOCALES = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' } as const
export const localeOf = (lang: string | null): string | null =>
  lang && lang in LOCALES ? LOCALES[lang as keyof typeof LOCALES] : null

/** Which Sarvam voice Mahacharya Ji uses (override with SARVAM_TTS_MODEL / SARVAM_SPEAKER / SARVAM_PACE). */
export const ttsSettings = () => ({
  model: env('SARVAM_TTS_MODEL') || 'bulbul:v3',
  speaker: env('SARVAM_SPEAKER') || 'shubh',
  pace: Number(env('SARVAM_PACE') || 0.92),
})
/** Goes into every audio URL, so changing the voice never replays old cached audio. */
export const voiceTag = () => {
  const t = ttsSettings()
  return `${t.model}.${t.speaker}.${t.pace}`.replace(/[^a-z0-9.]/gi, '')
}

/**
 * Only this app's own pages may spend the Sarvam credits: the same site, localhost,
 * this project's Vercel previews, or hosts listed in ALLOWED_ORIGINS (comma-separated).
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
  const name = host.split(':')[0]
  const extra = env('ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean)
  return (
    host === new URL(req.url).host ||
    name === 'localhost' ||
    name === '127.0.0.1' ||
    (name.endsWith('.vercel.app') && name.startsWith('mahacharya')) ||
    extra.includes(host)
  )
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/** A short reason for the app; the details go to the server log. */
export async function sarvamError(r: Response): Promise<Response> {
  console.error('sarvam', r.status, (await r.text()).slice(0, 400))
  const reason = r.status === 402 ? 'out-of-credits' : r.status === 429 ? 'rate-limited' : r.status === 403 ? 'bad-key' : 'sarvam-error'
  return json({ error: reason }, r.status === 429 ? 429 : 502)
}
