import type { Lang, SubjectId } from '../content/types'

/**
 * Mahacharya Ji and the acharyas: the human faces children see and get used to.
 * Mahacharya Ji asks every question; each acharya looks after one subject and
 * cheers the child on beside him. Different ages and genders on purpose.
 */
export type CastId = 'mahacharya' | 'meera' | 'arjun' | 'rekha' | 'dadi'

export const CAST_NAMES: Record<CastId, Record<Lang, string>> = {
  mahacharya: { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' },
  meera: { en: 'Meera Didi', hi: 'मीरा दीदी', bn: 'মীরা দিদি' },
  arjun: { en: 'Arjun Bhaiya', hi: 'अर्जुन भैया', bn: 'অর্জুন দাদা' },
  rekha: { en: 'Rekha Ma’am', hi: 'रेखा मैडम', bn: 'রেখা ম্যাডাম' },
  dadi: { en: 'Dadi Maa', hi: 'दादी माँ', bn: 'দিদা' },
}

const TEACHES: Record<SubjectId, CastId> = {
  maths: 'meera',
  physics: 'arjun',
  chemistry: 'rekha',
  biology: 'dadi',
  gk: 'mahacharya',
}

export const acharyaOf = (subject: SubjectId): CastId => TEACHES[subject]
export const subjectOf = (id: CastId): SubjectId => (Object.keys(TEACHES) as SubjectId[]).find((s) => TEACHES[s] === id)!
