import { getCache, waitUntil } from '@vercel/functions'
import { STAND_IN, allowedCaller, json, localeOf, sarvamError, sarvamKey, speakerFor, tooMany, ttsSettings, voiceTag, wake, whoOf, type Who } from './_lib.js'

/**
 * The Acharyas' voices: GET /api/tts?lang=hi&who=tapan&v=<voice tag>&text=... returns MP3
 * from Sarvam Bulbul in that Acharya's voice (no `who` means Mahacharya Ji).
 *
 * A sentence is paid for once and then reused for every child:
 * 1. Vercel's CDN keeps each reply (it is a GET), but only for the deployment it came
 *    from: every push to main starts the CDN empty again.
 * 2. So each sentence Sarvam says is also put in Vercel's Runtime Cache (`keptLine`),
 *    which is kept across deployments; the next time anyone needs it, it comes from there
 *    and Sarvam isn't asked. The cache is regional (these functions all run in Mumbai) and
 *    best effort: a sentence nobody asks for in a long while may be dropped and is bought
 *    again when next needed.
 * 3. Browsers keep each one a year (the voice tag in the URL changes when the voice does).
 *
 * `own=1` marks a sentence that is this child's own (their name, the chat model's words
 * to them): it is never kept anywhere, by the CDN, the cache or the browser.
 */
export async function GET(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)

  const url = new URL(req.url)
  if (url.searchParams.get('wake')) return wake(req)
  const lang = url.searchParams.get('lang')
  const locale = localeOf(lang)
  const who = whoOf(url.searchParams.get('who'))
  const text = (url.searchParams.get('text') ?? '').trim()
  const own = url.searchParams.get('own') === '1'
  // The longest sentence in the quiz is about 250 characters; anything far longer isn't from the quiz.
  if (!locale || !who || !text || text.length > 500) return json({ error: 'bad-request' }, 400)
  // A class of 40 on one school connection fits well inside this; sentences the CDN has don't count.
  if (tooMany(req, 'tts', 240)) return json({ error: 'busy' }, 429)

  const l = lang as 'en' | 'hi' | 'bn'
  const line = keptLine(l, who, text)
  if (!own) {
    const kept = await line.get()
    if (kept) return speech(kept, false, 'kept')
  }

  const t = ttsSettings(who)
  const synth = (speaker: string, steady = true) =>
    fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        text,
        language_code: locale,
        model: t.model,
        speaker,
        pace: t.pace,
        ...(steady ? { temperature: t.temperature } : {}),
        enable_preprocessing: true, // reads numbers and English words properly inside Hindi/Bengali
        output_audio_codec: 'mp3',
      }),
    })
  const speaker = speakerFor(l, who)
  let r = await synth(speaker)
  let standIn = false
  // The steadiness setting refused (a model without it): their own voice matters more, so say it without.
  if (r.status === 400) r = await synth(speaker, false)
  // If Sarvam turns down an Acharya's voice (renamed or retired), another man says a man's lines and another woman a woman's.
  if (r.status === 400) {
    console.error('sarvam voice refused', who, speaker, (await r.text()).slice(0, 200))
    r = await synth(speakerFor(l, STAND_IN[who]), false)
    standIn = true
  }
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { audios?: unknown }
  const parts = audiosOf(data.audios)
  if (!parts) return json({ error: 'empty' }, 502)
  // Keep it for next time, after the reply has gone (the child doesn't wait for the cache).
  // Not a stand-in voice: once the Acharya's own voice works again, that is what should be kept.
  if (!own && !standIn) waitUntil(line.set(parts))
  return speech(parts, own, own ? 'own' : 'new')
}

/** A year, in seconds. */
const YEAR = 31536000

/** Sarvam's base64 MP3 pieces, or null if it isn't that. */
export function audiosOf(a: unknown): string[] | null {
  if (!Array.isArray(a) || !a.length || a.length > 20) return null
  return a.every((s) => typeof s === 'string' && s.length > 0 && /^[A-Za-z0-9+/=\s]+$/.test(s)) ? (a as string[]) : null
}

/**
 * One sentence in the Runtime Cache. The key has the Acharya's voice tag (model, voice, pace,
 * steadiness), the language, the Acharya and the words, hashed by the cache; its label says
 * only the language and the Acharya, so no sentence shows in Vercel's dashboard.
 */
export function keptLine(lang: 'en' | 'hi' | 'bn', who: Who, text: string) {
  const id = ['tts', voiceTag(who), lang, who, text].join('|')
  const cache = () => getCache({ namespace: 'voice' })
  return {
    async get(): Promise<string[] | null> {
      try {
        const v = (await cache().get(id)) as { a?: unknown } | null
        return v ? audiosOf(v.a) : null
      } catch {
        return null
      }
    },
    async set(parts: string[]): Promise<void> {
      try {
        await cache().set(id, { a: parts }, { ttl: YEAR, name: `tts ${lang} ${who}` })
      } catch (e) {
        console.error('voice cache: not kept', e instanceof Error ? e.message : 'error')
      }
    },
  }
}

function speech(parts: string[], own: boolean, from: 'kept' | 'new' | 'own'): Response {
  const bytes = parts.map((b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))
  const audio = new Uint8Array(bytes.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of bytes) {
    audio.set(p, at)
    at += p.length
  }
  return new Response(audio, {
    headers: {
      'content-type': 'audio/mpeg',
      'cache-control': own ? 'private, no-store' : `public, max-age=${YEAR}, s-maxage=${YEAR}, immutable`,
      // kept: from the cache, Sarvam not asked; new: bought from Sarvam just now; own: this child's, not kept.
      'x-voice': from,
      'x-content-type-options': 'nosniff',
    },
  })
}
