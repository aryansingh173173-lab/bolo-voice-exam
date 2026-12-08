/**
 * Text normalisation shared by every matcher. Speech-to-text output in Hindi
 * and Bengali varies a lot in spelling (chandrabindu vs anusvara, nukta,
 * half-nasals, native vs ASCII digits), so both the transcript and every
 * accepted answer go through exactly the same pipeline before comparing.
 */

const DEV_DIGITS = '०१२३४५६७८९'
const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

export function toAsciiDigits(s: string): string {
  let out = ''
  for (const ch of s) {
    const d = DEV_DIGITS.indexOf(ch)
    const b = BN_DIGITS.indexOf(ch)
    out += d >= 0 ? String(d) : b >= 0 ? String(b) : ch
  }
  return out
}

export function normalize(input: string): string {
  let s = toAsciiDigits(input).normalize('NFD').toLowerCase()
  s = s
    .replace(/[’'`]/g, '') // don't -> dont
    .replace(/(\d),(?=\d{2,3}\b)/g, '$1') // 1,000 -> 1000
    .replace(/[‌‍]/g, '') // zero-width joiners
    .replace(/[̀-ͯ]/g, '') // Latin diacritics
    .replace(/[़়]/g, '') // nukta (Devanagari, Bengali)
    .replace(/ँ/g, 'ं') // Devanagari chandrabindu -> anusvara
    .replace(/ঁ/g, '') // Bengali chandrabindu
    .replace(/[ङञणनम]्(?=[क-ह])/g, 'ं') // न्द -> ंद
  // Keep letters, marks, digits; keep '.' and '-' only where they belong to numbers.
  s = s.replace(/[^\p{L}\p{M}\p{N}\s.-]/gu, ' ')
  s = s.replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
  s = s.replace(/-(?!\d)/g, ' ').replace(/(?<=\S)-(?=\d)/g, ' ')
  return s.normalize('NFC').replace(/\s+/g, ' ').trim()
}

export function tokens(s: string): string[] {
  const n = normalize(s)
  return n ? n.split(' ') : []
}

/** Levenshtein similarity in [0, 1] on code points. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1
  const x = [...a]
  const y = [...b]
  if (!x.length || !y.length) return 0
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i)
  for (let i = 1; i <= x.length; i++) {
    const cur = [i]
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length)
}
