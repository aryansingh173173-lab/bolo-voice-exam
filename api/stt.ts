import { allowedCaller, env, json, localeOf, sarvamError, sarvamKey, tooMany } from './_lib.js'

/**
 * The child's answer: POST /api/stt?lang=hi&hints=["…"] with the recorded audio as the body
 * (WebM/Opus from Chrome, MP4/AAC from Safari). Returns { transcript } from Sarvam Saaras.
 *
 * `hints` are the words the child is likely to say right now (the answer choices, the
 * subject names, the class numbers). Sarvam uses them as keyterms to bias recognition.
 * `also` holds the other readings of the same audio (see below), for the answer matcher.
 */
export async function POST(req: Request): Promise<Response> {
  const key = sarvamKey()
  if (!key) return json({ error: 'not-configured' }, 503)
  if (!allowedCaller(req)) return json({ error: 'forbidden' }, 403)

  const url = new URL(req.url)
  const locale = localeOf(url.searchParams.get('lang'))
  const type = (req.headers.get('content-type') || '').split(';')[0].trim()
  if (!locale || !/^(audio|video)\/(webm|mp4|ogg|wav|x-m4a|aac|mpeg)$/.test(type)) return json({ error: 'bad-request' }, 400)
  // The app records at most 15 seconds (well under 1 MB); refuse anything bigger before reading it.
  if (Number(req.headers.get('content-length') || 0) > 1_000_000) return json({ error: 'too-long' }, 413)
  if (tooMany(req, 'stt', 120)) return json({ error: 'busy' }, 429)
  const audio = await req.arrayBuffer()
  if (audio.byteLength < 200) return json({ transcript: '' })
  if (audio.byteLength > 1_000_000) return json({ error: 'too-long' }, 413)

  let hints: string[] = []
  try {
    const raw = JSON.parse(url.searchParams.get('hints') || '[]')
    if (Array.isArray(raw)) hints = raw.filter((h) => typeof h === 'string' && h.trim()).map((h: string) => h.trim().slice(0, 64)).slice(0, 50)
  } catch {
    /* no hints */
  }

  const ext = type.includes('mp4') || type.includes('aac') ? 'm4a' : type.includes('ogg') ? 'ogg' : type.includes('wav') ? 'wav' : type.includes('mpeg') ? 'mp3' : 'webm'
  const ask = (mode: string) => {
    const form = new FormData()
    form.append('file', new Blob([audio], { type }), `answer.${ext}`)
    form.append('model', env('SARVAM_STT_MODEL') || 'saaras:v4')
    form.append('mode', mode)
    form.append('language_code', locale)
    if (hints.length) form.append('keyterms', JSON.stringify(hints))
    return fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': key },
      body: form,
    })
  }
  // Children in Bihar and Bengal mix English into Hindi and Bengali ("मेरे दो brothers हैं",
  // "class four"). Sarvam's `codemix` mode writes those English words in English; `transcribe`
  // writes everything in the language's own script. Both readings are sent back, so the
  // answer matcher (which knows every answer in all three languages) gets two chances.
  // English needs only one.
  const modes = locale === 'en-IN' ? ['transcribe'] : ['codemix', 'transcribe']
  const replies = await Promise.all(modes.map((m) => ask(m).catch(() => null)))
  const ok = replies.filter((r): r is Response => !!r && r.ok)
  if (!ok.length) {
    const failed = replies.find((r): r is Response => !!r)
    return failed ? sarvamError(failed) : json({ error: 'sarvam-error' }, 502)
  }
  const heard: string[] = []
  for (const r of ok) {
    const data = (await r.json().catch(() => ({}))) as { transcript?: string }
    const t = (data.transcript ?? '').trim()
    if (t && !heard.includes(t)) heard.push(t)
  }
  return json({ transcript: heard[0] ?? '', also: heard.slice(1) })
}

/** Called before a talk begins (cloud.ts `wakeServer`), so the child's first answer doesn't wait for a cold start. Asks Sarvam for nothing. */
export { wake as GET } from './_lib.js'
