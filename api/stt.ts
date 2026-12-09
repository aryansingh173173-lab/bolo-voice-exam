import { allowedCaller, env, json, localeOf, sarvamError, sarvamKey, tooMany } from './_lib.js'

/**
 * The child's answer: POST /api/stt?lang=hi&hints=["…"] with the recorded audio as the body
 * (WebM/Opus from Chrome, MP4/AAC from Safari). Returns { transcript } from Sarvam Saaras.
 *
 * `hints` are the words the child is likely to say right now (the answer choices, the
 * subject names, the class numbers). Sarvam uses them as keyterms to bias recognition.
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
  if (tooMany(req, 'stt', 40)) return json({ error: 'busy' }, 429)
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
  const form = new FormData()
  form.append('file', new Blob([audio], { type }), `answer.${ext}`)
  form.append('model', env('SARVAM_STT_MODEL') || 'saaras:v4')
  form.append('mode', 'transcribe')
  form.append('language_code', locale)
  if (hints.length) form.append('keyterms', JSON.stringify(hints))

  const r = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: { 'api-subscription-key': key },
    body: form,
  })
  if (!r.ok) return sarvamError(r)
  const data = (await r.json()) as { transcript?: string }
  return json({ transcript: (data.transcript ?? '').trim() })
}
