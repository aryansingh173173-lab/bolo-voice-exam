import { allowedCaller, env, json, sarvamKey, tooMany } from './_lib.js'
import { lookUp, lookUpAny, nameKey, type Looked } from './_gazetteer.js'
import { indic, saidIn } from './_sounds.js'
import { parsePlaceAsk, parsePlaceReply, placeId, placeMessages, type LearnedPlace, type PlaceAsk } from './_place.js'

/**
 * A place Mahacharya Ji doesn't know yet: POST /api/place with { said, lang, name, quick }
 * returns { found, place }:
 * - found "yes": it is a real place (on a public list, `_gazetteer.ts`), and `place` has its
 *   names in three languages and, unless `quick`, a few facts from Sarvam's chat model;
 * - found "no": both lists were asked and neither has it; `place` is null;
 * - found "unknown": it couldn't be checked just now; `place` is null.
 * The model only names and describes a place. Whether it exists is never its say.
 * The browser keeps a full answer in Supabase (public.places) for the next child from there.
 * Works without a Sarvam key too (names in Latin letters, no facts).
 */
export async function POST(req: Request): Promise<Response> {
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)
  if ((req.headers.get('content-type') || '').split(';')[0].trim() !== 'application/json') return json({ error: 'bad-request' }, 400)
  if (Number(req.headers.get('content-length') || 0) > 2000) return json({ error: 'too-long' }, 413)
  // A few per child at most (each place is asked twice: quick, and with facts); a class sharing one connection still fits.
  if (tooMany(req, 'place', 60)) return json({ error: 'busy' }, 429)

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

  // The name as the child said it, looked up while the model reads the whole sentence.
  const direct = lookUp(ask.name)
  if (ask.quick) {
    const d = await direct
    if (d.found === 'yes') return reply(d, bare(d.name!, ask))
  }

  const key = sarvamKey()
  const model = key ? await askModel(ask, key) : 'failed'
  const d = await direct
  // The model's place counts only if it is what the child said: it likes to turn a name it
  // doesn't know into a real one that looks a little like it.
  if (model && model !== 'failed') {
    // Only the spellings the child could have said are looked up: a real town among the
    // "other spellings" of a made-up one must not make it real.
    const heard = [model.name.en, ...model.alt].filter((n) => saidIn(ask.said, [n]))
    const seen = d.found === 'yes' ? d : heard.length ? await lookUpAny(heard) : null
    // Its facts are about the place it names: told only if that is the name the child said.
    if (seen?.found === 'yes') return reply(seen, heard.includes(model.name.en) ? model : bare(seen.name!, ask))
  }
  else if (d.found === 'yes') return reply(d, bare(d.name!, ask))
  // No name could be picked out, and the model read the sentence and found no place in it.
  return reply(model === null && d.found === 'unknown' && !nameKey(ask.name) && !indic(ask.name) ? { found: 'no' } : d, null)
}

const reply = (d: Looked, place: LearnedPlace | null) => json({ found: d.found, place })

/** A real place the model gave no names for: its listed name in English, the child's own word for it otherwise. */
const bare = (name: string, ask: PlaceAsk): LearnedPlace => ({
  id: placeId(name),
  name: { en: name, hi: ask.lang === 'hi' ? ask.name : name, bn: ask.lang === 'bn' ? ask.name : name },
  state: null,
  alt: [],
  facts: [],
})

/** The place the chat model reads in the child's words; null: none; "failed": it couldn't be asked. */
async function askModel(ask: PlaceAsk, key: string): Promise<LearnedPlace | null | 'failed'> {
  const t0 = Date.now()
  const first = await askOnce(ask, key)
  // Sometimes it answers with nothing at all, at once (seen live, 23 Dec 2026): ask again while the child still waits.
  return first === 'failed' && Date.now() - t0 < 1500 ? askOnce(ask, key) : first
}

async function askOnce(ask: PlaceAsk, key: string): Promise<LearnedPlace | null | 'failed'> {
  let r: Response
  try {
    r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env('SARVAM_PLACE_MODEL') || env('SARVAM_CHAT_MODEL') || 'sarvam-105b-conversations',
        messages: placeMessages(ask),
        max_tokens: ask.quick ? 300 : 1400,
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(ask.quick ? 6000 : 25000),
    })
  } catch {
    return 'failed'
  }
  if (!r.ok) {
    console.error('sarvam place', r.status, (await r.text()).slice(0, 200))
    return 'failed'
  }
  const data = (await r.json().catch(() => ({}))) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] }
  const choice = data.choices?.[0]
  if (!choice || choice.finish_reason === 'content_filter') return 'failed'
  // The child's words aren't logged; only whether a place came back.
  const text = choice.message?.content ?? ''
  const place = parsePlaceReply(text)
  if (!place) console.error('place: none', ask.lang, text.length, choice.finish_reason ?? '')
  // Cut short or not JSON is a failure, not "there is no such place".
  return place ?? (/"place"\s*:\s*null/.test(text) ? null : 'failed')
}
