import type { SubjectId, Tri } from './types'

/**
 * The five Acharyas, one per subject. Mahacharya Ji (his real photo) is the guide: he
 * greets the child, asks the class and the subject, then hands over to that subject's
 * Acharya, who asks the questions in their own voice. He teaches General knowledge
 * himself. The other four are characters made for the app (photos generated to match
 * his look: the same wrapped head cloth and Karmyog polo, each in their own colour).
 * Each one has their own world (the scene their story describes) and is pictured in it:
 * public/acharyas/<id>.webp (card), <id>-scene.webp (wide), made by scripts/acharya_photos.py.
 * Their Sarvam voices are in api/_lib.ts (VOICES).
 */
export type AcharyaId = 'mahacharya' | 'meera' | 'tapan' | 'dev' | 'ananya'

export interface Acharya {
  id: AcharyaId
  name: Tri
  role: Tri
  about: Tri
  /** Their polo and head-cloth colour. */
  colour: string
  /** The subject they teach. */
  subject: SubjectId
  /** For Hindi verbs ("पूछूँगी") and he/she in English. */
  female: boolean
  /** Their first question to the child, about the child, before the quiz: from their own world. */
  warmUp: Tri
}

const MAHACHARYA: Acharya = {
  id: 'mahacharya',
  name: { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' },
  role: { en: 'Guide · General knowledge', hi: 'मार्गदर्शक · सामान्य ज्ञान', bn: 'পথপ্রদর্শক · সাধারণ জ্ঞান' },
  about: {
    en: 'He welcomes every child, asks your class and your subject, and takes you to the right Acharya. General knowledge he teaches himself: festivals, rivers, maps and the heroes of India.',
    hi: 'हर बच्चे का स्वागत वही करते हैं, कक्षा और विषय पूछते हैं, और सही आचार्य के पास ले जाते हैं। सामान्य ज्ञान वे ख़ुद पढ़ाते हैं: त्योहार, नदियाँ, नक्शे और भारत के नायक।',
    bn: 'প্রত্যেক শিশুকে উনিই স্বাগত জানান, ক্লাস আর বিষয় জিজ্ঞেস করেন, তারপর ঠিক আচার্যের কাছে নিয়ে যান। সাধারণ জ্ঞান উনি নিজেই পড়ান: উৎসব, নদী, মানচিত্র আর ভারতের বীরদের কথা।',
  },
  colour: '#F2B01E',
  subject: 'gk',
  female: false,
  warmUp: {
    en: 'Before we start, tell me: which festival do you love the most?',
    hi: 'शुरू करने से पहले बताओ, तुम्हें कौन सा त्योहार सबसे अच्छा लगता है?',
    bn: 'শুরু করার আগে বলো তো, কোন উৎসব তোমার সবচেয়ে প্রিয়?',
  },
}

const MEERA: Acharya = {
  id: 'meera',
  name: { en: 'Meera Acharya', hi: 'मीरा आचार्य', bn: 'মীরা আচার্য' },
  role: { en: 'Chemistry', hi: 'रसायन', bn: 'রসায়ন' },
  about: {
    en: "Runs the Gunakul's kitchen lab. Lemon that fizzes with soda, ice that melts, milk that turns to curd: she shows how things change, safely.",
    hi: 'गुणकुल की रसोई-प्रयोगशाला चलाती हैं। सोडा से झाग देता नींबू, पिघलती बर्फ़, दही बनता दूध: वे सुरक्षित तरीके से दिखाती हैं कि चीज़ें कैसे बदलती हैं।',
    bn: 'গুণকুলের রান্নাঘর-ল্যাব চালান। সোডায় বুদবুদ তোলা লেবু, গলে যাওয়া বরফ, দই হয়ে যাওয়া দুধ: নিরাপদে দেখান জিনিস কীভাবে বদলায়।',
  },
  colour: '#8A2335',
  subject: 'chemistry',
  female: true,
  warmUp: {
    en: 'First tell me: what is your favourite thing to eat?',
    hi: 'पहले बताओ, तुम्हें खाने में सबसे ज़्यादा क्या पसंद है?',
    bn: 'আগে বলো তো, খেতে তোমার সবচেয়ে ভালো লাগে কী?',
  },
}

const TAPAN: Acharya = {
  id: 'tapan',
  name: { en: 'Tapan Acharya', hi: 'तपन आचार्य', bn: 'তপন আচার্য' },
  role: { en: 'Maths', hi: 'गणित', bn: 'গণিত' },
  about: {
    en: 'Taught maths in village schools for thirty years. He turns sums into games with tamarind seeds, market prices and cricket scores.',
    hi: 'तीस साल गाँव के स्कूलों में गणित पढ़ाया। इमली के बीज, बाज़ार के दाम और क्रिकेट के स्कोर से जोड़-घटाव को खेल बना देते हैं।',
    bn: 'তিরিশ বছর গ্রামের স্কুলে অঙ্ক শিখিয়েছেন। তেঁতুলের বিচি, বাজারের দাম আর ক্রিকেটের স্কোর দিয়ে অঙ্ককে খেলা বানিয়ে ফেলেন।',
  },
  colour: '#EE7A1E',
  subject: 'maths',
  female: false,
  warmUp: {
    en: 'First tell me: what is your favourite number?',
    hi: 'पहले बताओ, तुम्हारी पसंदीदा संख्या कौन सी है?',
    bn: 'আগে বলো তো, তোমার প্রিয় সংখ্যা কোনটা?',
  },
}

const DEV: Acharya = {
  id: 'dev',
  name: { en: 'Dev Acharya', hi: 'देव आचार्य', bn: 'দেব আচার্য' },
  role: { en: 'Physics', hi: 'भौतिकी', bn: 'পদার্থবিদ্যা' },
  about: {
    en: "An engineer who came home to teach. Magnets, mirrors, light and sound: he shows how things move and work with what's in the kitchen.",
    hi: 'इंजीनियर, जो पढ़ाने के लिए घर लौट आए। चुंबक, दर्पण, रोशनी और आवाज़: रसोई की चीज़ों से दिखाते हैं कि चीज़ें कैसे चलती और काम करती हैं।',
    bn: 'ইঞ্জিনিয়ার, পড়াতে ঘরে ফিরে এসেছেন। চুম্বক, আয়না, আলো আর শব্দ: রান্নাঘরের জিনিস দিয়েই দেখান সব কীভাবে চলে আর কাজ করে।',
  },
  colour: '#2150D4',
  subject: 'physics',
  female: false,
  warmUp: {
    en: 'First tell me: what do you like that moves? A kite, a bicycle, a ball?',
    hi: 'पहले बताओ, चलने वाली कौन सी चीज़ तुम्हें पसंद है? पतंग, साइकिल, गेंद?',
    bn: 'আগে বলো তো, চলে এমন কোন জিনিস তোমার ভালো লাগে? ঘুড়ি, সাইকেল, বল?',
  },
}

const ANANYA: Acharya = {
  id: 'ananya',
  name: { en: 'Ananya Acharya', hi: 'अनन्या आचार्य', bn: 'অনন্যা আচার্য' },
  role: { en: 'Biology', hi: 'जीव विज्ञान', bn: 'জীববিদ্যা' },
  about: {
    en: 'Looks after the Gunakul garden and fish pond. She knows every bird call, seed and leaf, and how living things grow, eat and breathe.',
    hi: 'गुणकुल के बगीचे और मछली-तालाब की देखभाल करती हैं। हर चिड़िया की आवाज़, हर बीज और पत्ती पहचानती हैं, और जानती हैं कि जीव कैसे बढ़ते, खाते और साँस लेते हैं।',
    bn: 'গুণকুলের বাগান আর মাছের পুকুর দেখাশোনা করেন। প্রতিটা পাখির ডাক, বীজ আর পাতা চেনেন, আর জানেন জীবেরা কীভাবে বাড়ে, খায় আর শ্বাস নেয়।',
  },
  colour: '#4A8A3B',
  subject: 'biology',
  female: true,
  warmUp: {
    en: 'First tell me: which animal or bird do you like the most?',
    hi: 'पहले बताओ, तुम्हें कौन सा जानवर या पक्षी सबसे अच्छा लगता है?',
    bn: 'আগে বলো তো, কোন প্রাণী বা পাখি তোমার সবচেয়ে প্রিয়?',
  },
}

export const ACHARYA: Record<AcharyaId, Acharya> = { mahacharya: MAHACHARYA, meera: MEERA, tapan: TAPAN, dev: DEV, ananya: ANANYA }

/** Left to right on the home page: two women and two men around Mahacharya Ji. */
export const TEAM: Acharya[] = [MEERA, TAPAN, MAHACHARYA, DEV, ANANYA]

/** Mahacharya Ji first, for the "Meet the Acharyas" cards. */
export const MEET: Acharya[] = [MAHACHARYA, MEERA, TAPAN, DEV, ANANYA]

/** Who teaches a subject. */
export const teacherOf = (subject: SubjectId): Acharya => MEET.find((a) => a.subject === subject) ?? MAHACHARYA

export const photoOf = (id: AcharyaId) => `${import.meta.env.BASE_URL}acharyas/${id}.webp`
export const faceOf = (id: AcharyaId) => `${import.meta.env.BASE_URL}acharyas/${id}-face.webp`
/**
 * How many pictures each Acharya has for the talk screen (25 Dec 2026): their own corner of the
 * ashram and four more places. Mahacharya Ji is a real person: only his real photo, until he
 * sends more of his own.
 */
export const PICTURES: Record<AcharyaId, number> = { mahacharya: 1, meera: 5, tapan: 5, dev: 5, ananya: 5 }
const nth = (id: AcharyaId, n: number) => `${import.meta.env.BASE_URL}acharyas/${id}${n > 1 ? `-${n}` : ''}`
/** The Acharya in their world, wide (3:2): the quiz room's video call and the results. */
export const sceneOf = (id: AcharyaId, n = 1) => `${nth(id, n)}-scene.webp`
/** The Acharya in their world, upright (4:5), for the talk screen on a phone held upright. */
export const tallOf = (id: AcharyaId, n = 1) => `${nth(id, n)}-tall.webp`
/** A tiny blur of their world, stretched behind the quiz room. */
export const washOf = (id: AcharyaId) => `${import.meta.env.BASE_URL}acharyas/${id}-wash.webp`
