import { normalize } from './normalize'

/**
 * Spoken-number parser for English, Hindi and Bengali (and code-switched mixes
 * such as "fifty-six hobe"). Returns every number found, in order of speech.
 */

const EN_UNITS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const EN_TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')

// 0–100 in Hindi (Devanagari), index = value.
const HI = (
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस ' +
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस ' +
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ ' +
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी ' +
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ'
).split(' ')

// 0–100 in Bengali, index = value.
const BN = (
  'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চোদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ ' +
  'কুড়ি একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ উনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ উনচল্লিশ ' +
  'চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ উনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন উনষাট ' +
  'ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি উনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর উনআশি ' +
  'আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি উননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই একশো'
).split(' ')

// Common alternative spellings and short forms STT engines produce.
const EXTRA: Record<string, number> = {
  छः: 6, छे: 6, छह: 6, सत्तरह: 17, उन्तीस: 29, चवालिस: 44, ग्यारा: 11, बारा: 12, तेरा: 13, पन्द्रह: 15, अठ्ठाईस: 28,
  দু: 2, ছ: 6, চৌদ্দ: 14, ষোল: 16, বিশ: 20, এগার: 11, বার: 12, তের: 13, পনের: 15, সতের: 17, আঠার: 18, নয়: 9, একশ: 100,
  ek: 1, teen: 3, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, das: 10,
  dui: 2, pach: 5, choy: 6, noy: 9, dosh: 10, dozen: 12,
}

const SCALES: Record<string, number> = {
  hundred: 100, thousand: 1000, lakh: 100000, lac: 100000, lakhs: 100000, million: 1000000,
  सौ: 100, सो: 100, हजार: 1000, लाख: 100000,
  শো: 100, শ: 100, শত: 100, হাজার: 1000, লাখ: 100000, লক্ষ: 100000,
  sau: 100, hazar: 1000, hazaar: 1000, hajar: 1000,
}
const NEGATIVE = new Set(['minus', 'negative', 'माइनस', 'ऋण', 'মাইনাস', 'ঋণ', 'ঋণাত্মক'])
const POINT = new Set(['point', 'दशमलव', 'पॉइंट', 'पोइंट', 'দশমিক', 'পয়েন্ট'])
const AND = new Set(['and', 'और', 'আর'])

let table: Map<string, number> | null = null
let scales: Map<string, number> | null = null

function build() {
  table = new Map()
  scales = new Map()
  EN_UNITS.forEach((w, i) => table!.set(w, i))
  EN_TENS.forEach((w, i) => table!.set(w, (i + 2) * 10))
  HI.forEach((w, i) => table!.set(normalize(w), i))
  BN.forEach((w, i) => table!.set(normalize(w), i))
  for (const [w, v] of Object.entries(EXTRA)) table.set(normalize(w), v)
  for (const [w, v] of Object.entries(SCALES)) scales.set(normalize(w), v)
}

function lookup(tok: string): { kind: 'unit' | 'scale'; v: number } | null {
  if (!table) build()
  const u = table!.get(tok)
  if (u !== undefined) return u === 100 ? { kind: 'scale', v: 100 } : { kind: 'unit', v: u }
  const s = scales!.get(tok)
  if (s !== undefined) return { kind: 'scale', v: s }
  return null
}

/** Split Bengali compounds like "দুশো" / "পাঁচশো" (2×100, 5×100) into two tokens. */
/** Bengali counting words stuck to a number: "২২টা", "বাইশটা", "দুজন", "তিনটি". */
const COUNTERS = ['টা', 'টি', 'খানা', 'জন', 'গুলো']

function explode(tok: string): string[] {
  for (const suf of COUNTERS) {
    const sfx = normalize(suf)
    if (tok.length > sfx.length && tok.endsWith(sfx)) {
      const head = tok.slice(0, -sfx.length)
      if (/^\d+$/.test(head) || lookup(head)) return explode(head)
    }
  }
  for (const suf of ['শো', 'শ']) {
    const sfx = normalize(suf)
    if (tok.length > sfx.length && tok.endsWith(sfx)) {
      const head = tok.slice(0, -sfx.length)
      const hit = lookup(head)
      if (hit?.kind === 'unit' && hit.v > 0) return [head, sfx]
    }
  }
  return [tok]
}

export function parseNumbers(text: string): number[] {
  const toks = normalize(text).split(' ').flatMap(explode)
  const out: number[] = []
  let total = 0
  let part = 0
  let active = false
  let last: { kind: 'unit' | 'scale'; v: number } | null = null
  let neg = false
  let decimal: string | null = null

  const flush = () => {
    if (active) {
      let v = total + part
      if (decimal) v = Number(`${v}.${decimal}`)
      out.push(neg ? -v : v)
      neg = false
    }
    total = 0
    part = 0
    active = false
    last = null
    decimal = null
  }

  for (const t of toks) {
    if (/^-?\d+(\.\d+)?$/.test(t)) {
      if (decimal !== null && active && !t.includes('.')) {
        decimal += t
        continue
      }
      flush()
      const v = Number(t)
      out.push(neg ? -Math.abs(v) : v)
      neg = false
      continue
    }
    if (NEGATIVE.has(t)) {
      flush()
      neg = true
      continue
    }
    if (POINT.has(t) && active) {
      decimal = ''
      continue
    }
    const hit = lookup(t)
    if (hit) {
      if (decimal !== null && hit.kind === 'unit' && hit.v < 10) {
        decimal += String(hit.v)
        continue
      }
      if (hit.kind === 'unit') {
        const prev = last as { kind: 'unit' | 'scale'; v: number } | null
        if (prev?.kind === 'unit') {
          const tensThenUnit = prev.v >= 20 && prev.v % 10 === 0 && hit.v < 10
          // "nineteen forty seven" -> 1947
          const yearStyle = prev.v >= 11 && hit.v >= 10 && part === prev.v && total === 0
          if (yearStyle) {
            part = part * 100 + hit.v
            last = hit
            continue
          }
          if (!tensThenUnit) flush()
        }
        part += hit.v
      } else if (hit.v === 100) {
        part = (part || 1) * 100
      } else {
        total += (part || 1) * hit.v
        part = 0
      }
      active = true
      last = hit
      continue
    }
    if (AND.has(t) && active && (last as { kind: string } | null)?.kind === 'scale') continue
    flush()
    neg = false
  }
  flush()
  return out
}

/** The number the child most likely meant: the last one spoken. */
export function finalNumber(text: string): number | null {
  const all = parseNumbers(text)
  return all.length ? all[all.length - 1] : null
}
