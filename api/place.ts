import { allowedCaller, env, json, sarvamError, sarvamKey, tooMany } from './_lib.js'
import { parsePlaceAsk, parsePlaceReply, placeMessages } from './_place.js'

/**
 * A place nobody knew yet: POST /api/place with { said, lang } returns { place } (its
 * names in three languages, other spellings and a few facts) or { place: null }. The
 * browser keeps the answer in Supabase (public.places), so the next child from there is
 * answered at once (src/lib/places.ts). Only asked when the child's place isn't known.
 */
export async function POST(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)
  if ((req.headers.get('content-type') || '').split(';')[0].trim() !== 'application/json') return json({ error: 'bad-request' }, 400)
  if (Number(req.headers.get('content-length') || 0) > 2000) return json({ error: 'too-long' }, 413)
  // Once per child at most; a class sharing one connection still fits.
  if (tooMany(req, 'place', 20)) return json({ error: 'busy' }, 429)

  const raw = await req.text()
  if (raw.length > 2000) return json({ error: 'too-long' }, 413)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'bad-request' }, 400)
  }
  const ask = parsePlaceAsk(body)
  if (!ask) return json({ error: 'bad-request' }, 400)

  let r: Response
  try {
    r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env('SARVAM_PLACE_MODEL') || env('SARVAM_CHAT_MODEL') || 'sarvam-105b-conversations',
        messages: placeMessages(ask),
        max_tokens: 1400,
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(25000),
    })
  } catch {
    return json({ error: 'timeout' }, 504)
  }
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] }
  const choice = data.choices?.[0]
  if (!choice || choice.finish_reason === 'content_filter') return json({ error: 'filtered' }, 502)
  // The child's words aren't logged; only whether a place came back.
  const place = parsePlaceReply(choice.message?.content ?? '')
  if (!place) console.error('place: none', ask.lang, (choice.message?.content ?? '').length)
  return json({ place })
}
