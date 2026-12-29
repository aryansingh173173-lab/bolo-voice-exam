import { allowedCaller, env, json, sarvamError, sarvamKey, tooMany } from './_lib.js'
import { cleanLine, messagesFor, parseTalk } from './_talk.js'

/**
 * The Acharya's next line in the conversation: POST /api/talk with a JSON body
 * (see `Talk` in _talk.ts) returns { line } from Sarvam's chat model.
 *
 * Only the wording comes from the model. Whether an answer is right was decided in
 * the browser against the answer key, and the app always has its own scripted line
 * ready: on any error here (or a slow reply) it says that instead.
 */
export async function POST(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)
  if ((req.headers.get('content-type') || '').split(';')[0].trim() !== 'application/json') return json({ error: 'bad-request' }, 400)
  // A real request is well under 3 KB; refuse anything bigger before reading it.
  if (Number(req.headers.get('content-length') || 0) > 6000) return json({ error: 'too-long' }, 413)
  // About 15 lines a quiz; a class sharing one school connection still fits.
  if (tooMany(req, 'talk', 90)) return json({ error: 'busy' }, 429)

  const raw = await req.text()
  if (raw.length > 6000) return json({ error: 'too-long' }, 413)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'bad-request' }, 400)
  }
  const talk = parseTalk(body)
  if (!talk) return json({ error: 'bad-request' }, 400)

  let r: Response
  try {
    r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        // Sarvam's model for live voice conversations: no slow "thinking" step.
        model: env('SARVAM_CHAT_MODEL') || 'sarvam-105b-conversations',
        messages: messagesFor(talk),
        max_tokens: 220,
        temperature: 0.5,
      }),
      // The app stops waiting after a few seconds anyway.
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return json({ error: 'timeout' }, 504)
  }
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] }
  const choice = data.choices?.[0]
  if (!choice || choice.finish_reason === 'content_filter') return json({ error: 'filtered' }, 502)
  const line = cleanLine(choice.message?.content ?? '', talk)
  if (!line) {
    // Not the text itself: it may repeat the child's words, and nothing the child says is kept.
    console.error('talk: unusable line', talk.kind, talk.lang, (choice.message?.content ?? '').length)
    return json({ error: 'unusable' }, 502)
  }
  return json({ line })
}

/** Called before a talk begins (cloud.ts `wakeServer`), so the child's first answer doesn't wait for a cold start. Asks Sarvam for nothing. */
export { wake as GET } from './_lib.js'
