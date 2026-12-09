import type { Lang, Question } from '../content/types'
import { SUBJECT_TEXT } from '../lib/i18n'
import { SUBJECT_ORDER } from './choose'

/**
 * Words the child is likely to say right now, sent to Sarvam as "keyterms" so it
 * leans towards hearing them. Only the choices on screen: never the right answer
 * of an open question, so the hint can't hand the child the answer.
 */

const GRADE_WORDS: Record<Lang, string[]> = {
  en: ['class', 'two', 'three', 'four', 'five', 'six', 'second', 'third', 'fourth', 'fifth', 'sixth'],
  hi: ['कक्षा', 'क्लास', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'दूसरी', 'तीसरी', 'चौथी', 'पाँचवीं', 'छठी'],
  bn: ['ক্লাস', 'শ্রেণী', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'দ্বিতীয়', 'তৃতীয়', 'চতুর্থ', 'পঞ্চম', 'ষষ্ঠ'],
}
const OPTION_WORD: Record<Lang, string[]> = {
  en: ['option one', 'option two', 'option three', 'option four'],
  hi: ['विकल्प एक', 'विकल्प दो', 'विकल्प तीन', 'विकल्प चार'],
  bn: ['বিকল্প এক', 'বিকল্প দুই', 'বিকল্প তিন', 'বিকল্প চার'],
}

export const gradeHints = (lang: Lang) => GRADE_WORDS[lang]

export const subjectHints = (lang: Lang) => [
  ...new Set(SUBJECT_ORDER.flatMap((id) => [SUBJECT_TEXT[id][lang].name, SUBJECT_TEXT[id].en.name])),
]

export function answerHints(q: Question, lang: Lang): string[] {
  if (q.kind !== 'mcq') return []
  return [...q.choices.map((c) => c.text[lang]), ...OPTION_WORD[lang].slice(0, q.choices.length)]
}
