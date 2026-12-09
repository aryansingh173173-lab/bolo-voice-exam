import type { SubjectId, Tri } from './types'

/**
 * The Acharyas on the home page. Mahacharya Ji (his real photo) is the only one who
 * teaches: he asks every question and listens to every answer. The four around him
 * are characters made for the app (photos generated to match his look: the same
 * wrapped head cloth and Karmyog polo, each in their own colour); each one looks
 * after one kind of question. Photos are public/acharyas/<id>.webp, made by
 * scripts/acharya_photos.py from assets/.
 */
export type AcharyaId = 'mahacharya' | 'meera' | 'tapan' | 'dev' | 'ananya'

export interface Acharya {
  id: AcharyaId
  name: Tri
  role: Tri
  about: Tri
  /** Their polo and head-cloth colour. */
  colour: string
  subjects: SubjectId[]
}

const MAHACHARYA: Acharya = {
  id: 'mahacharya',
  name: { en: 'Mahacharya Ji', hi: 'महाचार्य जी', bn: 'মহাচার্য জি' },
  role: { en: 'Teaches every child', hi: 'हर बच्चे को पढ़ाते हैं', bn: 'প্রত্যেক শিশুকে পড়ান' },
  about: {
    en: "He asks every question and listens to every answer, in English, Hindi or Bangla. Patient when you're stuck, delighted when you're right. Touch the big button and talk to him.",
    hi: 'हर सवाल वही पूछते हैं और हर जवाब ध्यान से सुनते हैं, अंग्रेज़ी, हिंदी या बांग्ला में। अटकने पर धीरज रखते हैं, सही जवाब पर खुश हो जाते हैं। बड़ा बटन दबाओ और उनसे बात करो।',
    bn: 'প্রতিটি প্রশ্ন উনিই করেন, প্রতিটি উত্তর মন দিয়ে শোনেন, ইংরেজি, হিন্দি বা বাংলায়। আটকে গেলে ধৈর্য ধরেন, ঠিক উত্তরে খুশি হন। বড় বোতামটা ছুঁয়ে ওঁর সঙ্গে কথা বলো।',
  },
  colour: '#F2B01E',
  subjects: ['maths', 'physics', 'chemistry', 'biology', 'gk'],
}

const MEERA: Acharya = {
  id: 'meera',
  name: { en: 'Meera Acharya', hi: 'मीरा आचार्य', bn: 'মীরা আচার্য' },
  role: { en: 'Stories & the world', hi: 'कहानियाँ और दुनिया', bn: 'গল্প আর পৃথিবী' },
  about: {
    en: "The Gunakul's librarian and storyteller. Festivals, rivers, maps and heroes: she gathers the general knowledge questions, with a story for each one.",
    hi: 'गुणकुल की लाइब्रेरियन और कहानीकार। त्योहार, नदियाँ, नक्शे और नायक: सामान्य ज्ञान के सवाल वही जुटाती हैं, हर सवाल के साथ एक कहानी।',
    bn: 'গুণকুলের গ্রন্থাগারিক আর গল্পকথক। উৎসব, নদী, মানচিত্র আর বীরদের কথা: সাধারণ জ্ঞানের প্রশ্নগুলো উনিই জোগাড় করেন, প্রতিটার সঙ্গে একটা গল্প।',
  },
  colour: '#8A2335',
  subjects: ['gk'],
}

const TAPAN: Acharya = {
  id: 'tapan',
  name: { en: 'Tapan Acharya', hi: 'तपन आचार्य', bn: 'তপন আচার্য' },
  role: { en: 'Numbers & puzzles', hi: 'अंक और पहेलियाँ', bn: 'সংখ্যা আর ধাঁধা' },
  about: {
    en: 'Taught maths in village schools for thirty years. He turns sums into games with tamarind seeds, market prices and cricket scores, and checks every maths question.',
    hi: 'तीस साल गाँव के स्कूलों में गणित पढ़ाया। इमली के बीज, बाज़ार के दाम और क्रिकेट के स्कोर से जोड़-घटाव को खेल बना देते हैं, और गणित का हर सवाल जाँचते हैं।',
    bn: 'তিরিশ বছর গ্রামের স্কুলে অঙ্ক শিখিয়েছেন। তেঁতুলের বিচি, বাজারের দাম আর ক্রিকেটের স্কোর দিয়ে অঙ্ককে খেলা বানিয়ে ফেলেন, আর অঙ্কের প্রতিটা প্রশ্ন যাচাই করেন।',
  },
  colour: '#EE7A1E',
  subjects: ['maths'],
}

const DEV: Acharya = {
  id: 'dev',
  name: { en: 'Dev Acharya', hi: 'देव आचार्य', bn: 'দেব আচার্য' },
  role: { en: 'Science lab', hi: 'विज्ञान प्रयोगशाला', bn: 'বিজ্ঞানের ল্যাব' },
  about: {
    en: "An engineer who came home to teach. Magnets, mirrors, ice and steam: he shows how things work with what's in the kitchen, and tries out every physics and chemistry question.",
    hi: 'इंजीनियर, जो पढ़ाने के लिए घर लौट आए। चुंबक, दर्पण, बर्फ़ और भाप: रसोई की चीज़ों से दिखाते हैं कि चीज़ें कैसे काम करती हैं, और भौतिकी व रसायन का हर सवाल परखते हैं।',
    bn: 'ইঞ্জিনিয়ার, পড়াতে ঘরে ফিরে এসেছেন। চুম্বক, আয়না, বরফ আর বাষ্প: রান্নাঘরের জিনিস দিয়েই দেখান সব কীভাবে কাজ করে, আর পদার্থবিদ্যা ও রসায়নের প্রতিটা প্রশ্ন পরখ করেন।',
  },
  colour: '#2150D4',
  subjects: ['physics', 'chemistry'],
}

const ANANYA: Acharya = {
  id: 'ananya',
  name: { en: 'Ananya Acharya', hi: 'अनन्या आचार्य', bn: 'অনন্যা আচার্য' },
  role: { en: 'Plants & animals', hi: 'पेड़-पौधे और जीव', bn: 'গাছপালা আর প্রাণী' },
  about: {
    en: 'Looks after the Gunakul garden and fish pond. She knows every bird call, seed and leaf, and brings Mahacharya Ji the questions about living things.',
    hi: 'गुणकुल के बगीचे और मछली-तालाब की देखभाल करती हैं। हर चिड़िया की आवाज़, हर बीज और पत्ती पहचानती हैं, और जीवों के सवाल महाचार्य जी तक लाती हैं।',
    bn: 'গুণকুলের বাগান আর মাছের পুকুর দেখাশোনা করেন। প্রতিটা পাখির ডাক, বীজ আর পাতা চেনেন, আর জীবজগতের প্রশ্নগুলো মহাচার্য জির কাছে নিয়ে আসেন।',
  },
  colour: '#4A8A3B',
  subjects: ['biology'],
}

/** Left to right on the home page: two women and two men around Mahacharya Ji. */
export const TEAM: Acharya[] = [MEERA, TAPAN, MAHACHARYA, DEV, ANANYA]

/** Mahacharya Ji first, for the "Meet the Acharyas" cards. */
export const MEET: Acharya[] = [MAHACHARYA, MEERA, TAPAN, DEV, ANANYA]

export const photoOf = (id: AcharyaId) => `${import.meta.env.BASE_URL}acharyas/${id}.webp`
export const MAHACHARYA_FACE = `${import.meta.env.BASE_URL}acharyas/mahacharya-face.webp`
