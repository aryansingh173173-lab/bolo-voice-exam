import { json, sarvamKey, voiceTag } from './_lib.js'

/** Tells the app whether Sarvam AI is set up. Without a key the app keeps using the browser's own voice. */
export function GET(): Response {
  return sarvamKey() ? json({ sarvam: true, voice: voiceTag() }) : json({ sarvam: false })
}
