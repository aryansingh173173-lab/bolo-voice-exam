import { describe, it, expect } from 'vitest'
import { matchGrade, matchSubject } from '../src/voice/choose'
import { CAST_NAMES, acharyaOf } from '../src/lib/cast'
import { SUBJECT_ORDER } from '../src/voice/choose'

describe('which class the child says', () => {
  it.each([
    ['four', 4], ['class four', 4], ['I am in class 5', 5], ['3', 3], ['second standard', 2], ['sixth', 6],
    ['class for', 4], ['class to', 2],
    ['चार', 4], ['कक्षा चार', 4], ['चौथी', 4], ['मैं पांचवीं में पढ़ता हूँ', 5], ['छठी कक्षा', 6], ['क्लास फोर', 4], ['तीसरी', 3],
    ['চার', 4], ['ক্লাস ফোরে পড়ি', 4], ['আমি ক্লাস তিনে পড়ি', 3], ['পঞ্চম', 5], ['দুই', 2], ['৬', 6], ['ষষ্ঠ শ্রেণী', 6],
    ['four no five', 5],
  ])('%s -> class %s', (said, grade) => {
    expect(matchGrade([said]).grade).toBe(grade)
  })

  it('notices a class it has no questions for', () => {
    expect(matchGrade(['class eight'])).toMatchObject({ grade: null, outOfRange: true })
    expect(matchGrade(['one'])).toMatchObject({ grade: null, outOfRange: true })
  })

  it('does not guess from chatter', () => {
    expect(matchGrade(['hello']).grade).toBeNull()
    expect(matchGrade(['I want to play']).grade).toBeNull()
    expect(matchGrade(['this is for you']).grade).toBeNull()
  })

  it('takes the class from any alternative transcript', () => {
    expect(matchGrade(['clasp fore', 'class four']).grade).toBe(4)
  })
})

describe('which subject the child says', () => {
  const extra = Object.fromEntries(SUBJECT_ORDER.map((id) => [id, Object.values(CAST_NAMES[acharyaOf(id)])]))
  it.each([
    ['maths', 'maths'], ['math', 'maths'], ['I want maths', 'maths'], ['गणित', 'maths'], ['গণিত', 'maths'], ['অঙ্ক', 'maths'],
    ['physics', 'physics'], ['फिजिक्स', 'physics'], ['भौतिकी', 'physics'], ['পদার্থবিদ্যা', 'physics'],
    ['chemistry', 'chemistry'], ['रसायन', 'chemistry'], ['রসায়ন', 'chemistry'],
    ['biology', 'biology'], ['जीव विज्ञान', 'biology'], ['জীববিদ্যা', 'biology'],
    ['general knowledge', 'gk'], ['GK', 'gk'], ['g.k.', 'gk'], ['सामान्य ज्ञान', 'gk'], ['সাধারণ জ্ঞান', 'gk'],
    ['Meera Didi', 'maths'], ['अर्जुन भैया', 'physics'], ['দিদা', 'biology'],
    ['not maths, physics', 'physics'],
  ])('%s -> %s', (said, subject) => {
    expect(matchSubject([said], extra).subject).toBe(subject)
  })

  it('does not guess from chatter or a class number', () => {
    expect(matchSubject(['hello'], extra).subject).toBeNull()
    expect(matchSubject(['four'], extra).subject).toBeNull()
    expect(matchSubject(['विज्ञान'], extra).subject).toBeNull()
  })
})
