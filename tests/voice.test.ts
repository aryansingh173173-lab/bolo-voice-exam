import { describe, it, expect } from 'vitest'
import { parseNumbers, finalNumber } from '../src/voice/numbers'
import { evaluate, detectCommand } from '../src/voice/match'
import { normalize } from '../src/voice/normalize'
import type { McqQuestion, NumberQuestion, WordQuestion } from '../src/content/types'

const tri = (en: string, hi: string, bn: string) => ({ en, hi, bn })

describe('normalize', () => {
  it('unifies digits and nasal spellings', () => {
    expect(normalize('৪৮ টাকা')).toBe('48 টাকা')
    expect(normalize('४८')).toBe('48')
    expect(normalize('पाँच')).toBe(normalize('पांच'))
    expect(normalize('पन्द्रह')).toBe(normalize('पंद्रह'))
    expect(normalize("I don't know!")).toBe('i dont know')
  })
})

describe('numbers', () => {
  it.each([
    ['48', 48],
    ['forty eight', 48],
    ['forty-eight rupees', 48],
    ['one hundred and five', 105],
    ['three thousand four hundred', 3400],
    ['अड़तालीस', 48],
    ['अडतालीस', 48],
    ['एक सौ पांच', 105],
    ['तीन हजार चार सौ', 3400],
    ['आटचल्लिश', null],
    ['আটচল্লিশ', 48],
    ['একশো পাঁচ', 105],
    ['দুশো', 200],
    ['তিন হাজার চারশো', 3400],
    ['fifty six hobe', 56],
    ['জবাব হলো ৫৬', 56],
    ['minus 3', -3],
    ['माइनस पाँच', -5],
    ['-7', -7],
    ['two point five', 2.5],
    ['1,000', 1000],
    ['6 times 8 is 48', 48],
    ['पंद्रह', 15],
    ['चौदह', 14],
    ['চোদ্দ', 14],
    ['চৌদ্দ', 14],
  ])('%s -> %s', (text, want) => {
    expect(finalNumber(text)).toBe(want)
  })
  it('separates numbers listed one after another', () => {
    expect(parseNumbers('two three')).toEqual([2, 3])
    expect(parseNumbers('twenty five')).toEqual([25])
    expect(parseNumbers('दो तीन')).toEqual([2, 3])
  })
})

const plant: McqQuestion = {
  id: 't1', kind: 'mcq', prompt: tri('?', '?', '?'), answer: 0,
  choices: [
    { text: tri('Leaf', 'पत्ती', 'পাতা'), alt: ['पत्ता', 'leaves'] },
    { text: tri('Root', 'जड़', 'শিকড়'), alt: [] },
    { text: tri('Stem', 'तना', 'কাণ্ড'), alt: [] },
  ],
}

describe('mcq', () => {
  it('matches the option text in any language', () => {
    expect(evaluate(plant, ['leaf'], 'en')).toMatchObject({ type: 'answer', correct: true, picked: 0 })
    expect(evaluate(plant, ['the leaves'], 'en')).toMatchObject({ correct: true })
    expect(evaluate(plant, ['पत्ती'], 'hi')).toMatchObject({ correct: true })
    expect(evaluate(plant, ['जड़'], 'hi')).toMatchObject({ correct: false, picked: 1 })
    expect(evaluate(plant, ['পাতা'], 'bn')).toMatchObject({ correct: true })
    expect(evaluate(plant, ['শিকড়'], 'bn')).toMatchObject({ picked: 1 })
    expect(evaluate(plant, ['मेरे ख्याल से पत्ती'], 'hi')).toMatchObject({ correct: true })
  })
  it('uses the last option when the child corrects themselves', () => {
    expect(evaluate(plant, ['root no leaf'], 'en')).toMatchObject({ picked: 0 })
  })
  it('accepts the option position', () => {
    expect(evaluate(plant, ['option two'], 'en')).toMatchObject({ picked: 1 })
    expect(evaluate(plant, ['दूसरा'], 'hi')).toMatchObject({ picked: 1 })
    expect(evaluate(plant, ['তৃতীয়টা'], 'bn')).toMatchObject({ picked: 2 })
  })
  it('falls back to a later alternative transcript', () => {
    expect(evaluate(plant, ['leap', 'leaf'], 'en')).toMatchObject({ correct: true })
  })
  it('asks again when nothing matches', () => {
    expect(evaluate(plant, ['banana'], 'en').type).toBe('unclear')
  })
  it('compares numeric options by value', () => {
    const legs: McqQuestion = { ...plant, choices: [
      { text: tri('8', '8', '৮'), alt: [] }, { text: tri('6', '6', '৬'), alt: [] }, { text: tri('4', '4', '৪'), alt: [] },
    ] }
    expect(evaluate(legs, ['आठ'], 'hi')).toMatchObject({ correct: true })
    expect(evaluate(legs, ['ছয়'], 'bn')).toMatchObject({ picked: 1 })
    expect(evaluate(legs, ['दो'], 'hi').type).toBe('unclear')
  })
})

describe('number + word', () => {
  const nq: NumberQuestion = { id: 'n', kind: 'number', prompt: tri('', '', ''), answer: 48 }
  it('checks spoken numbers', () => {
    expect(evaluate(nq, ['अड़तालीस'], 'hi')).toMatchObject({ correct: true })
    expect(evaluate(nq, ['৪৬'], 'bn')).toMatchObject({ correct: false })
    expect(evaluate(nq, ['hmm'], 'en').type).toBe('unclear')
  })
  const wq: WordQuestion = { id: 'w', kind: 'word', prompt: tri('', '', ''), display: tri('Mars', 'मंगल', 'মঙ্গল'), accept: ['mangal', 'मंगल ग्रह'] }
  it('accepts any accepted form', () => {
    expect(evaluate(wq, ['mars'], 'en')).toMatchObject({ correct: true })
    expect(evaluate(wq, ['मंगल ग्रह'], 'hi')).toMatchObject({ correct: true })
    expect(evaluate(wq, ['মঙ্গল গ্রহ'], 'bn')).toMatchObject({ correct: true })
    expect(evaluate(wq, ['jupiter'], 'en')).toMatchObject({ correct: false })
  })
})

describe('commands', () => {
  it.each([
    ['repeat please', 'repeat'], ['फिर से बोलो', 'repeat'], ['আবার বলো', 'repeat'],
    ['skip', 'skip'], ['अगला सवाल', 'skip'], ['পরের প্রশ্ন', 'skip'],
    ["I don't know", 'dontknow'], ['पता नहीं', 'dontknow'], ['জানি না', 'dontknow'],
  ])('%s', (t, c) => expect(detectCommand(t)).toBe(c))
})

describe('extra parsing', () => {
  it.each([
    ['nineteen forty seven', 1947],
    ['उन्नीस सौ सैंतालीस', 1947],
    ['উনিশশো সাতচল্লিশ', 1947],
    ['two hundred and six', 206],
    ['দুশো ছয়', 206],
    ['दो सौ छह', 206],
  ])('%s -> %s', (text, want) => expect(finalNumber(text)).toBe(want))
})

describe('distinctive words', () => {
  const spoons: McqQuestion = {
    id: 's', kind: 'mcq', prompt: tri('', '', ''), answer: 0,
    choices: [
      { text: tri('Steel spoon', 'स्टील का चम्मच', 'স্টিলের চামচ'), alt: [] },
      { text: tri('Wooden spoon', 'लकड़ी का चम्मच', 'কাঠের চামচ'), alt: [] },
      { text: tri('Plastic spoon', 'प्लास्टिक का चम्मच', 'প্লাস্টিকের চামচ'), alt: [] },
    ],
  }
  it('picks an option from one key word', () => {
    expect(evaluate(spoons, ['steel'], 'en')).toMatchObject({ picked: 0 })
    expect(evaluate(spoons, ['लकड़ी वाला'], 'hi')).toMatchObject({ picked: 1 })
    expect(evaluate(spoons, ['প্লাস্টিক'], 'bn')).toMatchObject({ picked: 2 })
    expect(evaluate(spoons, ['spoon'], 'en').type).toBe('unclear')
  })
  const ice: McqQuestion = {
    id: 'i', kind: 'mcq', prompt: tri('', '', ''), answer: 0,
    choices: [
      { text: tri('It melts into water', 'पिघलकर पानी बन जाती है', 'গলে জল হয়ে যায়'), alt: [] },
      { text: tri('It turns into stone', 'पत्थर बन जाती है', 'পাথর হয়ে যায়'), alt: [] },
      { text: tri('It gets bigger', 'बड़ी हो जाती है', 'বড় হয়ে যায়'), alt: [] },
    ],
  }
  it('matches word stems', () => {
    expect(evaluate(ice, ['पिघल जाएगी'], 'hi')).toMatchObject({ picked: 0 })
    expect(evaluate(ice, ['melt'], 'en')).toMatchObject({ picked: 0 })
    expect(evaluate(ice, ['গলে যাবে'], 'bn')).toMatchObject({ picked: 0 })
  })
})
