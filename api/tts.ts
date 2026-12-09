import { allowedCaller, json, localeOf, sarvamError, sarvamKey, speakerFor, tooMany, ttsSettings } from './_lib.js'

/**
 * Mahacharya Ji's voice: GET /api/tts?lang=hi&v=<voice tag>&text=... returns MP3 from Sarvam Bulbul.
 *
 * It is a GET so Vercel's CDN keeps each sentence: the same question, choice or
 * explanation is paid for once, then served from the cache to every child.
 */
export async function GET(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)

  const url = new URL(req.url)
  const lang = url.searchParams.get('lang')
  const locale = localeOf(lang)
  const text = (url.searchParams.get('text') ?? '').trim()
  // Mahacharya's longest sentence is about 250 characters; anything far longer isn't from the quiz.
  if (!locale || !text || text.length > 500) return json({ error: 'bad-request' }, 400)
  // A class of 40 on one school connection fits well inside this; cached sentences don't count.
  if (tooMany(req, 'tts', 120)) return json({ error: 'busy' }, 429)

  const t = ttsSettings()
  const r = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      text,
      language_code: locale,
      model: t.model,
      speaker: speakerFor(lang as 'en' | 'hi' | 'bn'),
      pace: t.pace,
      enable_preprocessing: true, // reads numbers and English words properly inside Hindi/Bengali
      output_audio_codec: 'mp3',
    }),
  })
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { audios?: string[] }
  const parts = (data.audios ?? []).map((b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))
  if (!parts.length) return json({ error: 'empty' }, 502)
  const audio = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    audio.set(p, at)
    at += p.length
  }
  return new Response(audio, {
    headers: {
      'content-type': 'audio/mpeg',
      // Browsers keep it a week; Vercel's CDN a year (the voice tag in the URL changes if the voice does).
      'cache-control': 'public, max-age=604800, s-maxage=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  })
}
