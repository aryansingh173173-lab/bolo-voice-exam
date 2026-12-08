import type { Grade, SubjectId } from '../content/types'
import { normalize } from './normalize'
import { parseNumbers } from './numbers'
import { phraseScore } from './match'

/**
 * Understanding the two choices a child makes by voice before the quiz:
 * which class they are in ("four", "चौथी", "ক্লাস ফোরে") and which subject
 * ("maths", "गणित", "পদার্থবিদ্যা", or the name of that subject's acharya).
 */

/** Ordinals and English number words written in Hindi/Bengali script. */
const GRADE_WORDS: Record<Grade, string[]> = {
  2: ['second', '2nd', 'दूसरी', 'दूसरा', 'दूसरे', 'दुसरी', 'टू', 'দ্বিতীয়', 'টু'],
  3: ['third', '3rd', 'तीसरी', 'तीसरा', 'तीसरे', 'थ्री', 'তৃতীয়', 'থ্রি'],
  4: ['fourth', '4th', 'चौथी', 'चौथा', 'चौथे', 'फोर', 'फ़ोर', 'চতুর্থ', 'ফোর'],
  5: ['fifth', '5th', 'पांचवी', 'पांचवीं', 'पाँचवीं', 'पांचवा', 'पांचवें', 'फाइव', 'फ़ाइव', 'পঞ্চম', 'ফাইভ'],
  6: ['sixth', '6th', 'छठी', 'छठवीं', 'छठा', 'छठे', 'छटी', 'सिक्स', 'ষষ্ঠ', 'সিক্স'],
}
/** Sound-alikes the recogniser writes for a bare number ("class for"). Trusted only next to "class". */
const HOMOPHONES: Record<string, Grade> = { to: 2, too: 2, tree: 3, free: 3, for: 4, fore: 4 }
const CLASS_WORDS = new Set(['class', 'standard', 'grade', 'क्लास', 'कक्षा', 'ক্লাস', 'শ্রেণী', 'শ্রেণি'].map(normalize))

let gradeTable: Map<string, Grade> | null = null
function gradeWord(tok: string): Grade | null {
  if (!gradeTable) {
    gradeTable = new Map()
    for (const [g, words] of Object.entries(GRADE_WORDS)) for (const w of words) gradeTable.set(normalize(w), Number(g) as Grade)
  }
  return gradeTable.get(tok) ?? null
}

/** "ফোরে", "চারে", "চতুর্থতে": Bengali adds "in" to the end of the word. */
function stems(tok: string): string[] {
  const out = [tok]
  for (const suf of ['তে', 'ে', 'এ']) {
    const s = normalize(suf)
    if (tok.length > s.length + 1 && tok.endsWith(s)) out.push(tok.slice(0, -s.length))
  }
  return out
}

export interface GradeMatch {
  grade: Grade | null
  /** A class was named, but there are no questions for it (class 1, class 8). */
  outOfRange: boolean
  said: string
}

/** Which class the child said. The last one mentioned wins ("four, no, five" → 5). */
export function matchGrade(heard: string[]): GradeMatch {
  const alts = heard.map((h) => h.trim()).filter(Boolean)
  let outOfRange = false
  for (const h of alts) {
    const toks = normalize(h).split(' ').filter(Boolean)
    for (let i = toks.length - 1; i >= 0; i--) {
      const nearClass = toks.length <= 2 || CLASS_WORDS.has(toks[i - 1] ?? '')
      for (const t of stems(toks[i])) {
        const word = gradeWord(t) ?? (nearClass ? (HOMOPHONES[t] ?? null) : null)
        if (word) return { grade: word, outOfRange: false, said: h }
        const n = parseNumbers(t)
        if (n.length === 1 && Number.isInteger(n[0])) {
          if (n[0] >= 2 && n[0] <= 6) return { grade: n[0] as Grade, outOfRange: false, said: h }
          if (n[0] >= 1 && n[0] <= 12) outOfRange = true
        }
      }
    }
  }
  return { grade: null, outOfRange, said: alts[0] ?? '' }
}

/** The order of the subject tiles, and of the subjects in Mahacharya's question. */
export const SUBJECT_ORDER: SubjectId[] = ['maths', 'physics', 'chemistry', 'biology', 'gk']

const SUBJECT_FORMS: Record<SubjectId, string[]> = {
  maths: ['maths', 'math', 'mathematics', 'ganit', 'गणित', 'मैथ्स', 'मैथ', 'मैथेमेटिक्स', 'অঙ্ক', 'অংক', 'গণিত', 'ম্যাথ', 'ম্যাথস', 'ম্যাথমেটিক্স'],
  physics: ['physics', 'bhautiki', 'फिजिक्स', 'फ़िज़िक्स', 'फिज़िक्स', 'भौतिकी', 'भौतिक विज्ञान', 'পদার্থবিদ্যা', 'পদার্থ বিদ্যা', 'পদার্থবিজ্ঞান', 'পদার্থ বিজ্ঞান', 'ফিজিক্স'],
  chemistry: ['chemistry', 'rasayan', 'केमिस्ट्री', 'केमेस्ट्री', 'रसायन', 'रसायन विज्ञान', 'রসায়ন', 'রসায়ন বিদ্যা', 'কেমিস্ট্রি', 'কেমেস্ট্রি'],
  biology: ['biology', 'jeev vigyan', 'बायोलॉजी', 'बायोलोजी', 'जीव विज्ञान', 'जीवविज्ञान', 'জীববিদ্যা', 'জীব বিদ্যা', 'জীববিজ্ঞান', 'জীবন বিজ্ঞান', 'বায়োলজি'],
  gk: ['gk', 'g k', 'general knowledge', 'samanya gyan', 'जीके', 'जी के', 'सामान्य ज्ञान', 'जनरल नॉलेज', 'জিকে', 'জি কে', 'সাধারণ জ্ঞান', 'জেনারেল নলেজ'],
}

export interface SubjectMatch {
  subject: SubjectId | null
  said: string
}

/**
 * Which subject the child said. `extra` adds more names per subject (the
 * acharya who teaches it), so "Meera Didi" picks maths.
 */
export function matchSubject(heard: string[], extra: Partial<Record<SubjectId, string[]>> = {}): SubjectMatch {
  const alts = heard.map((h) => h.trim()).filter(Boolean)
  for (const h of alts) {
    const ranked = SUBJECT_ORDER.map((id) => {
      let best = { score: 0, at: -1 }
      for (const f of [...SUBJECT_FORMS[id], ...(extra[id] ?? [])]) {
        const r = phraseScore(h, f)
        if (r.score > best.score || (r.score === best.score && r.at > best.at)) best = r
      }
      return { id, ...best }
    }).sort((a, b) => b.score - a.score || b.at - a.at)
    const [top, second] = ranked
    if (top.score >= 0.8 && (top.score === 1 || top.score - second.score >= 0.08)) return { subject: top.id, said: h }
  }
  return { subject: null, said: alts[0] ?? '' }
}
