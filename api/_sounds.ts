/**
 * A place name in Hindi or Bengali letters, spelled in English letters and compared by sound.
 * The lists of places are in English letters, and the chat model's spelling can't be trusted
 * for small towns: live, on 23 Dec 2026, it wrote हिसुआ (Hisua) as "Hisa", another place.
 */

const CONS: Record<string, string> = {
  // The two scripts have the same order: Bengali is Devanagari + 0x80.
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'w', श: 'sh', ष: 'sh', स: 's', ह: 'h',
}
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o' }
const SIGNS: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o' }

export const indic = (s: string) => /[\u0900-\u09FF]/.test(s)

/** `sure`: a written vowel; otherwise the unwritten "a" that may or may not be said. */
interface Syllable {
  on: string
  v: string
  sure: boolean
  end: string
}

function syllables(word: string): Syllable[] {
  const s = word
    .normalize('NFD')
    .replace(/\u09C7\u09BE/g, '\u09CB') // ো and ৌ in one piece again
    .replace(/\u09C7\u09D7/g, '\u09CC')
    .replace(/(?:\u0993|\u09CB)\u09AF\u09BC/g, '\u0935') // ওয়: "w" (নওয়াদা, কাটোয়া)
    .replace(/\u09AF\u09BC/g, '\u092F') // য়: y
    .replace(/\u09AF/g, '\u091C') // য: j
    .replace(/[\u0980-\u09FF]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x80))
    .replace(/[\u0921\u0922]\u093C/g, '\u0930') // ड़, ढ़: r
    .replace(/[\u093C\u200c\u200d]/g, '')
    .replace(/\u0924\u094D(?=\s|$)/g, '\u0924')
  const out: Syllable[] = []
  let on = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (CONS[c]) {
      on += CONS[c]
      if (s[i + 1] === '\u094D') i++
      else if (SIGNS[s[i + 1]] !== undefined) out.push({ on, v: SIGNS[s[++i]], sure: true, end: '' }), (on = '')
      else out.push({ on, v: 'a', sure: false, end: '' }), (on = '')
    } else if (VOWELS[c]) out.push({ on, v: VOWELS[c], sure: true, end: '' }), (on = '')
    else if ((c === '\u0902' || c === '\u0901') && out.length) out[out.length - 1].end = 'n'
  }
  if (on) out.push({ on, v: '', sure: true, end: '' })
  return out
}

/** Hindi drops many unwritten "a"s: नलहाटी is "Nalhati", not "Nalahati". */
function word(w: string, drop: boolean): string {
  const s = syllables(w)
  const last = s[s.length - 1]
  if (last && s.length > 1 && !last.sure && !last.end) last.v = ''
  if (drop) for (let i = s.length - 2; i > 0; i--) if (!s[i].sure && !s[i].end && s[i - 1].v && s[i + 1].v && s[i + 1].on) s[i].v = ''
  return s.map((x) => x.on + x.v + x.end).join('')
}

/** A name in Hindi or Bengali letters, in English ones: the likeliest spelling first. */
export function spell(name: string): string[] {
  const all = [true, false].map((d) => name.trim().split(/[\s-]+/).map((w) => word(w, d)).filter(Boolean).join(' '))
  // रक्सौल is written "Raxaul", नवादा "Nawada" or "Navada".
  const more = (list: string[], from: RegExp, to: string) => list.flatMap((x) => [x, x.replace(from, to)])
  return [...new Set(more(more(all, /ks/g, 'x'), /w/g, 'v'))].filter(Boolean)
}

const flat = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/v/g, 'w')
    .replace(/x/g, 'ks')
    .replace(/ay(?![aeiou])/g, 'ai')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/chh/g, 'ch')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/m(?=[pbfkgtdcjs])/g, 'n')
    .replace(/(.)\1+/g, '$1')

/** What stays when the vowels English spellings disagree about are left out: "Pakribarawan", "Pakaribaravan" → "pkribrwn". */
const bones = (s: string) => flat(s).replace(/(?<=.)h$/, '').replace(/[aoy]/g, '')

/** Two spellings of one name, by sound. The first two letters must agree, so "Blimpur" isn't "Balimpur". */
export function soundsLike(a: string, b: string): boolean {
  const x = flat(a), y = flat(b)
  if (x.length < 2 || y.length < 2) return false
  if (x === y) return true
  const head = (s: string) => s.slice(0, 2).replace(/o/g, 'a')
  const p = bones(a)
  return p.length >= 3 && p === bones(b) && head(x) === head(y)
}

/** Whether a name is somewhere in what the child said, in any script ("मैं हिसुआ में रहता हूँ", "Hisua"). */
export function saidIn(said: string, names: string[]): boolean {
  const words = said.replace(/[.,!?;:\u0964\u0965"“”()-]/g, ' ').split(/\s+/).filter(Boolean)
  for (let i = 0; i < words.length; i++)
    for (let n = 1; n <= 3 && i + n <= words.length; n++) {
      const part = words.slice(i, i + n).join(' ')
      // Bengali puts "in" on the name itself: পাটনায়, বোলপুরে, কলকাতাতে.
      const forms = [part, part.replace(/(?:তে|য়|য়|ে|এ)$/, '')].filter((x) => x.length > 1)
      for (const f of forms) for (const s of indic(f) ? spell(f) : [f]) if (names.some((k) => soundsLike(s, k))) return true
    }
  return false
}
