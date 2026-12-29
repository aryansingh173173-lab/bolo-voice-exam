import { allowedCaller, env, json, sarvamError, sarvamKey, tooMany } from './_lib.js'
import { aboutMessages, jsonIn, parseAboutAsk } from './_about.js'

/**
 * What a child's answer in the opening says: POST /api/about with { lang, field, asked, said,
 * known } returns { answer, fix } read by Sarvam's chat model (see _about.ts). The browser
 * checks every value again (lib/about.ts `cleanUnderstood`) and falls back to its own rules
 * when this fails or is slow. Nothing the child said is logged.
 */
export async function POST(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)
  if ((req.headers.get('content-type') || '').split(';')[0].trim() !== 'application/json') return json({ error: 'bad-request' }, 400)
  if (Number(req.headers.get('content-length') || 0) > 4000) return json({ error: 'too-long' }, 413)
  // About 10 answers in an opening; a class on one school connection still fits.
  if (tooMany(req, 'about', 120)) return json({ error: 'busy' }, 429)

  const raw = await req.text()
  if (raw.length > 4000) return json({ error: 'too-long' }, 413)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'bad-request' }, 400)
  }
  const ask = parseAboutAsk(body)
  if (!ask) return json({ error: 'bad-request' }, 400)

  let r: Response
  try {
    r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env('SARVAM_CHAT_MODEL') || 'sarvam-105b-conversations',
        messages: aboutMessages(ask),
        max_tokens: 160,
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(6000),
    })
  } catch {
    return json({ error: 'timeout' }, 504)
  }
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { choices?: { message?: { content?: string | null } }[] }
  const read = jsonIn(data.choices?.[0]?.message?.content ?? '')
  if (!read || typeof read !== 'object') {
    console.error('about: unusable reply', ask.field, ask.lang)
    return json({ error: 'unusable' }, 502)
  }
  const { answer = null, fix = {} } = read as { answer?: unknown; fix?: unknown }
  return json({ answer, fix })
}

/** Called before a talk begins (cloud.ts `wakeServer`), so the child's first answer doesn't wait for a cold start. Asks Sarvam for nothing. */
export { wake as GET } from './_lib.js'
