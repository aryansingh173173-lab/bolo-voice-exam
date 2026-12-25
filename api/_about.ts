/**
 * Reading a child's answer in the opening (Mahacharya Ji, 21 Dec 2026: the answers should be
 * understood with the language's intelligence, not a fixed logic). Sarvam's chat model reads
 * what the child said and returns the detail asked for, plus anything earlier the child
 * corrected ("I said two brothers, but I also have a sister"). It only reads: what the
 * Acharya says next is the app's own scripted line, and src/lib/about.ts `cleanUnderstood()`
 * checks every value before it is kept. Files starting with "_" are not routes.
 */

export type Field = 'name' | 'age' | 'place' | 'school' | 'siblings' | 'home' | 'mother' | 'father' | 'likes'
type Lang = 'en' | 'hi' | 'bn'
const FIELDS: Field[] = ['name', 'age', 'place', 'school', 'siblings', 'home', 'mother', 'father', 'likes']
const LANGS: Lang[] = ['en', 'hi', 'bn']

export interface AboutAsk {
  lang: Lang
  field: Field
  /** The question the Acharya just asked. */
  asked: string
  /** What the child said, as heard. */
  said: string
  /** What the child said before (name, age, place, school, brothers, sisters, home, mother, father, likes). */
  known: Record<string, string | number | null>
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** The request, checked: only the known fields, the three languages, short strings. */
export function parseAboutAsk(body: unknown): AboutAsk | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const lang = b.lang as Lang
  const field = b.field as Field
  if (!LANGS.includes(lang) || !FIELDS.includes(field)) return null
  const said = str(b.said, 300)
  if (!said) return null
  const known: Record<string, string | number | null> = {}
  if (b.known && typeof b.known === 'object') {
    for (const k of ['name', 'age', 'place', 'school', 'brothers', 'sisters', 'home', 'mother', 'father', 'likes']) {
      const v = (b.known as Record<string, unknown>)[k]
      if (typeof v === 'number' && Number.isFinite(v)) known[k] = v
      else if (typeof v === 'string' && v.trim()) known[k] = v.trim().slice(0, 80)
    }
  }
  return { lang, field, asked: str(b.asked, 300), said, known }
}

const WHAT: Record<Field, string> = {
  name: 'the child\'s own name (only the name, 1 to 3 words)',
  age: 'the child\'s age in years, as a whole number',
  place: 'the town or village where the child lives (only its name)',
  school: 'the name of the school the child goes to (only its name)',
  siblings: 'how many brothers and how many sisters the child has, as {"brothers": n, "sisters": n}',
  home: 'who else lives at home with the child, as a short phrase in the child\'s words',
  mother: 'the mother\'s name (only the name)',
  father: 'the father\'s name (only the name)',
  likes: 'what the child likes doing, as a short phrase in the child\'s words',
}

export function aboutMessages(a: AboutAsk) {
  const system = [
    'You read what a child (aged about 7 to 12, in India) said aloud in a voice conversation, and turn it into data. You never talk to the child.',
    'The words come from speech recognition, so they may be in Hindi, Bengali or English, mixed, or slightly mis-heard.',
    `The question just asked was about: ${WHAT[a.field]}.`,
    'Reply with ONE JSON object and nothing else: {"answer": <the value for that question, or null>, "fix": {<earlier details the child corrected or added now>}}.',
    'answer: null when the child did not actually answer that question (they talked about something else, said they don\'t know, or went back to an earlier question).',
    'fix: only details the child clearly changed or added in these words. Keys: name, age, place, school, brothers, sisters, home, mother, father, likes. Example: they said earlier 2 brothers, and now "but I also have a sister" gives {"brothers": 2, "sisters": 1}. Empty {} when nothing changed.',
    'Names: only the name itself, without words like "my name is", "है", "Ji". Keep names and phrases in the script the child used.',
    'Never invent anything the child did not say.',
  ].join('\n')
  const user = JSON.stringify({ question: a.asked, child_said: a.said, known_before: a.known })
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/** The JSON object in the model's reply (after any thinking or code fences), or null. */
export function jsonIn(content: string): unknown {
  const text = content.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json)?/gi, '')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}
