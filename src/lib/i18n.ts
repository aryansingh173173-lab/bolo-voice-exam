import type { Lang, SubjectId } from '../content/types'

export const LANG_NAMES: Record<Lang, { short: string; long: string }> = {
  en: { short: 'EN', long: 'English' },
  hi: { short: 'हिं', long: 'हिन्दी' },
  bn: { short: 'বাং', long: 'বাংলা' },
}

/** Bengali uses its own digits on screen; Hindi and English use 0–9. */
export function num(n: number, lang: Lang): string {
  const s = String(n)
  if (lang !== 'bn') return s
  return s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
}

export const SUBJECT_TEXT: Record<SubjectId, Record<Lang, { name: string; topics: string }>> = {
  maths: {
    en: { name: 'Maths', topics: 'Numbers, tables and puzzles' },
    hi: { name: 'गणित', topics: 'संख्याएँ, पहाड़े और पहेलियाँ' },
    bn: { name: 'গণিত', topics: 'সংখ্যা, নামতা আর ধাঁধা' },
  },
  physics: {
    en: { name: 'Physics', topics: 'Light, sound, force and magnets' },
    hi: { name: 'भौतिकी', topics: 'प्रकाश, ध्वनि, बल और चुंबक' },
    bn: { name: 'পদার্থবিদ্যা', topics: 'আলো, শব্দ, বল আর চুম্বক' },
  },
  chemistry: {
    en: { name: 'Chemistry', topics: 'Water, air and everyday materials' },
    hi: { name: 'रसायन', topics: 'पानी, हवा और रोज़ की चीज़ें' },
    bn: { name: 'রসায়ন', topics: 'জল, বাতাস আর রোজকার জিনিস' },
  },
  biology: {
    en: { name: 'Biology', topics: 'Plants, animals and your body' },
    hi: { name: 'जीव विज्ञान', topics: 'पौधे, जानवर और हमारा शरीर' },
    bn: { name: 'জীববিদ্যা', topics: 'গাছপালা, প্রাণী আর আমাদের শরীর' },
  },
  gk: {
    en: { name: 'General knowledge', topics: 'India, Earth and space' },
    hi: { name: 'सामान्य ज्ञान', topics: 'भारत, पृथ्वी और अंतरिक्ष' },
    bn: { name: 'সাধারণ জ্ঞান', topics: 'ভারত, পৃথিবী আর মহাকাশ' },
  },
}

const en = {
  heroTitle: 'Teach kids the new way.',
  heroLine1: 'An AI teacher that listens.',
  heroLine2: 'Questions asked aloud, answered by voice.',
  sampleLabel: 'Hear a sample question',
  start: 'Start a voice quiz',
  nav: { how: 'How it works', subjects: 'Subjects' },
  how: [
    ['Pick a class', 'Classes 2 to 6, in English, Hindi or Bengali.'],
    ['Listen', 'Vani Acharya reads each question and the choices aloud.'],
    ['Speak', 'Say the answer after the chime. No typing, no reading needed.'],
  ] as [string, string][],
  setupTitle: 'Choose your quiz',
  classLabel: 'Class',
  classN: (g: string) => `Class ${g}`,
  subjectLabel: 'Subject',
  modeLabel: 'Mode',
  practice: 'Practice',
  practiceHint: 'Hear the right answer after every question',
  test: 'Test',
  testHint: 'No hints. Your score comes at the end',
  go: 'Start speaking',
  goHint: (n: string) => `Vani Acharya asks ${n} questions out loud. Answer with your voice after the chime.`,
  best: (s: string) => `Best ${s}`,
  back: 'Back',
  micBlocked: 'The microphone is not allowed inside this preview, so answers are tapped here. Open the full Vani Acharya site in Chrome to answer by voice.',
  noListen: "This browser can't hear voices. Open Vani Acharya in Chrome or Edge to answer by speaking. You can still tap answers here.",
  noVoice: (l: string) => `This device has no ${l} voice, so questions will show on screen. Chrome on Android and Microsoft Edge can read them aloud.`,
  qOf: (i: string, n: string) => `Question ${i} of ${n}`,
  status: {
    intro: 'Vani Acharya is talking',
    speaking: 'Vani Acharya is asking',
    listening: 'Your turn. Speak now',
    thinking: 'Checking',
    correct: 'Correct',
    wrong: 'Not quite',
    skipped: 'Skipped',
    paused: 'Paused',
    done: 'Finished',
  },
  youSaid: 'You said',
  answer: 'Answer',
  repeat: 'Repeat',
  skip: 'Skip',
  pause: 'Pause',
  resume: 'Resume',
  exit: 'Exit',
  doneSpeaking: "I'm done",
  sayNumber: 'Say the number',
  sayWord: 'Say the answer',
  typeHere: 'Type your answer',
  submit: 'Answer',
  errors: {
    denied: 'The microphone is blocked. Allow it from the address bar, then tap Try again.',
    'no-mic': 'No microphone was found. Plug one in, then tap Try again.',
    network: 'Voice answers need the internet. Check the connection, then tap Try again.',
    unsupported: "This browser can't hear voices. Tap your answers instead, or open Vani Acharya in Chrome.",
  },
  tryAgain: 'Try again',
  tapInstead: 'Tap answers instead',
  scoreOf: (c: string, n: string) => `${c} of ${n}`,
  praise: ['Every try makes you sharper.', 'Good try. Practice makes it easy.', 'Super work!', 'Perfect score!'],
  review: 'Your answers',
  heard: 'Heard',
  notAnswered: 'No answer',
  playAgain: 'Play again',
  another: 'Choose another quiz',
  home: 'Home',
  foot: "Speech is turned into text by your browser's own speech service, so Chrome or Edge work best. Vani Acharya keeps no recordings; only your best scores stay in this browser.",
}

export type UI = typeof en

const hi: UI = {
  heroTitle: 'बच्चों को सिखाइए, नए तरीके से।',
  heroLine1: 'एक AI शिक्षक, जो ध्यान से सुनता है।',
  heroLine2: 'सवाल बोलकर पूछे, जवाब आवाज़ से।',
  sampleLabel: 'एक नमूना सवाल सुनें',
  start: 'आवाज़ वाला क्विज़ शुरू करें',
  nav: { how: 'कैसे काम करता है', subjects: 'विषय' },
  how: [
    ['कक्षा चुनें', 'कक्षा 2 से 6, हिन्दी, अंग्रेज़ी या बांग्ला में।'],
    ['सुनें', 'वाणी आचार्य हर सवाल और उसके विकल्प बोलकर सुनाती हैं।'],
    ['बोलें', 'घंटी के बाद जवाब बोलें। न लिखना, न पढ़ना।'],
  ],
  setupTitle: 'अपना क्विज़ चुनें',
  classLabel: 'कक्षा',
  classN: (g) => `कक्षा ${g}`,
  subjectLabel: 'विषय',
  modeLabel: 'तरीका',
  practice: 'अभ्यास',
  practiceHint: 'हर सवाल के बाद सही जवाब सुनें',
  test: 'टेस्ट',
  testHint: 'कोई संकेत नहीं। नंबर आख़िर में मिलेंगे',
  go: 'बोलना शुरू करें',
  goHint: (n) => `वाणी आचार्य ${n} सवाल बोलकर पूछेंगी। घंटी के बाद अपनी आवाज़ में जवाब दें।`,
  best: (s) => `सबसे अच्छा ${s}`,
  back: 'वापस',
  micBlocked: 'इस प्रीव्यू में माइक्रोफ़ोन की अनुमति नहीं है, इसलिए यहाँ टैप करके जवाब दें। आवाज़ से जवाब देने के लिए वाणी आचार्य की पूरी साइट Chrome में खोलें।',
  noListen: 'यह ब्राउज़र आवाज़ नहीं सुन सकता। बोलकर जवाब देने के लिए Chrome या Edge में खोलें। यहाँ आप टैप करके भी जवाब दे सकते हैं।',
  noVoice: (l) => `इस डिवाइस में ${l} आवाज़ नहीं है, इसलिए सवाल स्क्रीन पर दिखेंगे। Android पर Chrome और Microsoft Edge इन्हें पढ़कर सुना सकते हैं।`,
  qOf: (i, n) => `सवाल ${i} / ${n}`,
  status: {
    intro: 'वाणी आचार्य बात कर रही हैं',
    speaking: 'वाणी आचार्य पूछ रही हैं',
    listening: 'आपकी बारी, अब बोलिए',
    thinking: 'जाँच रहा है',
    correct: 'सही',
    wrong: 'सही नहीं',
    skipped: 'छोड़ा गया',
    paused: 'रुका हुआ',
    done: 'पूरा हुआ',
  },
  youSaid: 'आपने कहा',
  answer: 'जवाब',
  repeat: 'दोबारा',
  skip: 'छोड़ें',
  pause: 'रोकें',
  resume: 'जारी रखें',
  exit: 'बाहर',
  doneSpeaking: 'मेरा जवाब हो गया',
  sayNumber: 'संख्या बोलकर बताएँ',
  sayWord: 'जवाब बोलकर बताएँ',
  typeHere: 'अपना जवाब लिखें',
  submit: 'जवाब दें',
  errors: {
    denied: 'माइक्रोफ़ोन बंद है। ऊपर एड्रेस बार से अनुमति दें, फिर “फिर कोशिश करें” दबाएँ।',
    'no-mic': 'कोई माइक्रोफ़ोन नहीं मिला। माइक लगाएँ, फिर “फिर कोशिश करें” दबाएँ।',
    network: 'आवाज़ से जवाब के लिए इंटरनेट चाहिए। कनेक्शन देखें, फिर “फिर कोशिश करें” दबाएँ।',
    unsupported: 'यह ब्राउज़र आवाज़ नहीं सुन सकता। टैप करके जवाब दें, या Chrome में खोलें।',
  },
  tryAgain: 'फिर कोशिश करें',
  tapInstead: 'टैप करके जवाब दें',
  scoreOf: (c, n) => `${n} में से ${c}`,
  praise: ['हर कोशिश आपको और तेज़ बनाती है।', 'अच्छी कोशिश! अभ्यास से सब आसान होगा।', 'बहुत बढ़िया!', 'पूरे नंबर!'],
  review: 'आपके जवाब',
  heard: 'सुना',
  notAnswered: 'कोई जवाब नहीं',
  playAgain: 'फिर से खेलें',
  another: 'दूसरा क्विज़ चुनें',
  home: 'होम',
  foot: 'आवाज़ को टेक्स्ट में आपके ब्राउज़र की स्पीच सेवा बदलती है, इसलिए Chrome या Edge सबसे अच्छे हैं। वाणी आचार्य कोई रिकॉर्डिंग नहीं रखतीं; सिर्फ़ आपके सबसे अच्छे नंबर इसी ब्राउज़र में रहते हैं।',
}

const bn: UI = {
  heroTitle: 'শিশুদের শেখান, নতুন ভাবে।',
  heroLine1: 'এক AI শিক্ষক, যে মন দিয়ে শোনে।',
  heroLine2: 'প্রশ্ন শোনো, উত্তর দাও মুখে।',
  sampleLabel: 'একটা নমুনা প্রশ্ন শুনুন',
  start: 'ভয়েস কুইজ শুরু করুন',
  nav: { how: 'কীভাবে কাজ করে', subjects: 'বিষয়' },
  how: [
    ['ক্লাস বাছুন', 'ক্লাস ২ থেকে ৬, বাংলা, হিন্দি বা ইংরেজিতে।'],
    ['শুনুন', 'বাণী আচার্য প্রতিটি প্রশ্ন আর তার বিকল্পগুলো পড়ে শোনায়।'],
    ['বলুন', 'ঘণ্টা বাজলে উত্তর বলুন। লেখা বা পড়ার দরকার নেই।'],
  ],
  setupTitle: 'তোমার কুইজ বেছে নাও',
  classLabel: 'ক্লাস',
  classN: (g) => `ক্লাস ${g}`,
  subjectLabel: 'বিষয়',
  modeLabel: 'ধরন',
  practice: 'অনুশীলন',
  practiceHint: 'প্রতিটি প্রশ্নের পরে সঠিক উত্তর শোনো',
  test: 'পরীক্ষা',
  testHint: 'কোনো সাহায্য নেই। নম্বর শেষে জানবে',
  go: 'বলা শুরু করো',
  goHint: (n) => `বাণী আচার্য ${n}টা প্রশ্ন জোরে পড়বে। ঘণ্টা বাজার পরে মুখে উত্তর দাও।`,
  best: (s) => `সেরা ${s}`,
  back: 'ফিরে যাও',
  micBlocked: 'এই প্রিভিউতে মাইক্রোফোনের অনুমতি নেই, তাই এখানে ট্যাপ করে উত্তর দাও। মুখে উত্তর দিতে বাণী আচার্যের পুরো সাইটটা Chrome-এ খোলো।',
  noListen: 'এই ব্রাউজার কথা শুনতে পারে না। মুখে উত্তর দিতে Chrome বা Edge-এ খোলো। এখানে ট্যাপ করেও উত্তর দেওয়া যায়।',
  noVoice: (l) => `এই ডিভাইসে ${l} কণ্ঠ নেই, তাই প্রশ্ন স্ক্রিনে দেখা যাবে। Android-এর Chrome আর Microsoft Edge পড়ে শোনাতে পারে।`,
  qOf: (i, n) => `প্রশ্ন ${i} / ${n}`,
  status: {
    intro: 'বাণী আচার্য কথা বলছেন',
    speaking: 'বাণী আচার্য প্রশ্ন করছেন',
    listening: 'তোমার পালা, এবার বলো',
    thinking: 'দেখছি',
    correct: 'ঠিক',
    wrong: 'হলো না',
    skipped: 'বাদ দেওয়া হলো',
    paused: 'থামানো আছে',
    done: 'শেষ',
  },
  youSaid: 'তুমি বললে',
  answer: 'উত্তর',
  repeat: 'আবার',
  skip: 'বাদ দাও',
  pause: 'থামাও',
  resume: 'চালিয়ে যাও',
  exit: 'বেরোও',
  doneSpeaking: 'আমার বলা শেষ',
  sayNumber: 'সংখ্যাটা বলো',
  sayWord: 'উত্তরটা বলো',
  typeHere: 'উত্তর লেখো',
  submit: 'উত্তর দাও',
  errors: {
    denied: 'মাইক্রোফোন বন্ধ আছে। অ্যাড্রেস বার থেকে অনুমতি দাও, তারপর “আবার চেষ্টা করো” চাপো।',
    'no-mic': 'কোনো মাইক্রোফোন পাওয়া যায়নি। মাইক লাগিয়ে “আবার চেষ্টা করো” চাপো।',
    network: 'মুখে উত্তর দিতে ইন্টারনেট লাগবে। সংযোগ দেখে “আবার চেষ্টা করো” চাপো।',
    unsupported: 'এই ব্রাউজার কথা শুনতে পারে না। ট্যাপ করে উত্তর দাও, বা Chrome-এ খোলো।',
  },
  tryAgain: 'আবার চেষ্টা করো',
  tapInstead: 'ট্যাপ করে উত্তর দাও',
  scoreOf: (c, n) => `${n}টার মধ্যে ${c}টা`,
  praise: ['প্রতিটি চেষ্টায় তুমি আরও তুখোড় হচ্ছ।', 'ভালো চেষ্টা! অনুশীলনে সব সহজ হবে।', 'দারুণ কাজ!', 'পুরো নম্বর!'],
  review: 'তোমার উত্তর',
  heard: 'শোনা গেল',
  notAnswered: 'উত্তর নেই',
  playAgain: 'আবার খেলো',
  another: 'অন্য কুইজ বাছো',
  home: 'হোম',
  foot: 'কথাকে লেখায় বদলায় আপনার ব্রাউজারের নিজস্ব স্পিচ পরিষেবা, তাই Chrome বা Edge সবচেয়ে ভালো। বাণী আচার্য কোনো রেকর্ডিং রাখেন না; শুধু আপনার সেরা নম্বর এই ব্রাউজারে থাকে।',
}

export const UI_TEXT: Record<Lang, UI> = { en, hi, bn }

/** Index into the `praise` list for a score. */
export function praiseLevel(correct: number, total: number) {
  if (correct === total) return 3
  if (correct / total >= 0.7) return 2
  if (correct / total >= 0.35) return 1
  return 0
}

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

/** Everything the voice agent says out loud. */
export const AGENT = {
  intro(lang: Lang, subject: string, grade: string, n: string, test: boolean) {
    const t = {
      en: `Hi! I'm Vani Acharya. Let's do ${n} ${subject} questions for class ${grade}. When you hear the chime, say your answer out loud.${test ? ' Grown-ups, please let the child answer alone.' : ''}`,
      hi: `नमस्ते! मैं वाणी आचार्य हूँ। चलो, कक्षा ${grade} के ${subject} के ${n} सवाल करते हैं। घंटी सुनते ही अपना जवाब बोलकर बताना।${test ? ' बड़ों से निवेदन है, बच्चे को खुद जवाब देने दें।' : ''}`,
      bn: `নমস্কার! আমি বাণী আচার্য। চলো, ক্লাস ${grade}-এর ${subject} থেকে ${n}টা প্রশ্ন করি। ঘণ্টা শুনলেই জোরে উত্তরটা বলবে।${test ? ' বড়রা, অনুগ্রহ করে শিশুকে নিজে উত্তর দিতে দিন।' : ''}`,
    }
    return t[lang]
  },
  or: { en: ' or ', hi: ' या ', bn: ' নাকি ' } as Record<Lang, string>,
  last: { en: 'Last question!', hi: 'आख़िरी सवाल!', bn: 'শেষ প্রশ্ন!' } as Record<Lang, string>,
  noHear: {
    en: ["I didn't hear you. Please say your answer again.", 'Speak a little louder, close to the phone.'],
    hi: ['मुझे सुनाई नहीं दिया। अपना जवाब फिर से बोलो।', 'थोड़ा ज़ोर से, फ़ोन के पास बोलो।'],
    bn: ['আমি শুনতে পাইনি। উত্তরটা আবার বলো।', 'একটু জোরে, ফোনের কাছে মুখ এনে বলো।'],
  } as Record<Lang, string[]>,
  moveOn: { en: "That's okay. Let's go to the next one.", hi: 'कोई बात नहीं, अगले सवाल पर चलते हैं।', bn: 'কোনো ব্যাপার না, পরের প্রশ্নে যাই।' } as Record<Lang, string>,
  chooseOne: (lang: Lang, list: string) =>
    ({ en: `Please choose one: ${list}`, hi: `इनमें से एक चुनो: ${list}`, bn: `এগুলোর মধ্যে একটা বলো: ${list}` })[lang],
  sayNumber: { en: 'Please say just the number.', hi: 'बस संख्या बोलो।', bn: 'শুধু সংখ্যাটা বলো।' } as Record<Lang, string>,
  sayAgain: { en: "I'm not sure I heard that. Say it once more.", hi: 'मैं ठीक से समझ नहीं पाई। एक बार और बोलो।', bn: 'ঠিক বুঝতে পারিনি। আর একবার বলো।' } as Record<Lang, string>,
  praise: (lang: Lang) =>
    pick({ en: ['Correct!', "Yes, that's right!", 'Excellent!', 'Well done!'], hi: ['सही जवाब!', 'बिल्कुल सही!', 'शाबाश!', 'बहुत बढ़िया!'], bn: ['ঠিক উত্তর!', 'একদম ঠিক!', 'দারুণ!', 'খুব ভালো!'] }[lang]),
  wrong: (lang: Lang, answer: string) =>
    ({ en: `Not quite. The answer is ${answer}.`, hi: `थोड़ा चूक गए। सही जवाब है ${answer}।`, bn: `প্রায় হয়েছিল! সঠিক উত্তর হলো ${answer}।` })[lang],
  skipped: (lang: Lang, answer: string) =>
    ({ en: `That's okay. The answer is ${answer}.`, hi: `कोई बात नहीं। सही जवाब है ${answer}।`, bn: `কোনো ব্যাপার না। সঠিক উত্তর হলো ${answer}।` })[lang],
  neutral: (lang: Lang) => pick({ en: ['Got it.', 'Okay, thank you.', 'Noted.'], hi: ['ठीक है।', 'समझ गया।', 'धन्यवाद।'], bn: ['আচ্ছা।', 'বুঝেছি।', 'ধন্যবাদ।'] }[lang]),
  summary(lang: Lang, c: string, n: string, level: number) {
    const praise = UI_TEXT[lang].praise[level]
    return {
      en: `All done! You got ${c} out of ${n}. ${praise}`,
      hi: `हो गया! तुमने ${n} में से ${c} सही किए। ${praise}`,
      bn: `শেষ! তুমি ${n}টার মধ্যে ${c}টা ঠিক করেছ। ${praise}`,
    }[lang]
  },
}
