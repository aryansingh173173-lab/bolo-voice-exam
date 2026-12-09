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

export const SUBJECT_TEXT: Record<SubjectId, Record<Lang, { name: string }>> = {
  maths: { en: { name: 'Maths' }, hi: { name: 'गणित' }, bn: { name: 'গণিত' } },
  physics: { en: { name: 'Physics' }, hi: { name: 'भौतिकी' }, bn: { name: 'পদার্থবিদ্যা' } },
  chemistry: { en: { name: 'Chemistry' }, hi: { name: 'रसायन' }, bn: { name: 'রসায়ন' } },
  biology: { en: { name: 'Biology' }, hi: { name: 'जीव विज्ञान' }, bn: { name: 'জীববিদ্যা' } },
  gk: { en: { name: 'General knowledge' }, hi: { name: 'सामान्य ज्ञान' }, bn: { name: 'সাধারণ জ্ঞান' } },
}

/**
 * On-screen words. Kept short on purpose: many children using Mahacharya can't
 * read yet, so everything that matters is also spoken.
 */
const en = {
  hello: 'Hello!',
  tapTalk: 'Tap and talk',
  meet: 'Meet the Acharyas',
  forParents: 'For parents',
  parentsNote: [
    'Mahacharya asks 5 questions out loud and your child answers by speaking, in English, Hindi or Bengali. Classes 2 to 6: maths, physics, chemistry, biology and general knowledge.',
    'Mahacharya Ji welcomes your child, asks the class and the subject, and teaches general knowledge himself. Each of the other four Acharyas teaches one subject in their own voice: Tapan Acharya maths, Dev Acharya physics, Meera Acharya chemistry and Ananya Acharya biology. These four are characters made for this app.',
    "Mahacharya Ji's voice and the listening use Sarvam AI, an Indian speech service (or the browser's own speech when Sarvam isn't available). The child's spoken answers are sent only to be turned into text; Mahacharya keeps no recordings, and only best scores stay in this browser.",
  ],
  close: 'Close',
  whichClass: 'Which class?',
  whichSubject: 'Which subject?',
  classN: (g: string) => `Class ${g}`,
  qOf: (i: string, n: string) => `Question ${i} of ${n}`,
  status: {
    intro: 'Listen',
    speaking: 'Listen',
    listening: 'Your turn. Speak now',
    thinking: 'Checking',
    correct: 'Correct',
    wrong: 'Not quite',
    skipped: 'Skipped',
    paused: 'Tap to talk',
    done: 'Finished',
  },
  youSaid: 'You said',
  answer: 'Answer',
  why: 'Why',
  repeat: 'Repeat',
  skip: 'Skip',
  home: 'Home',
  doneSpeaking: "I'm done",
  sayNumber: 'Say the number',
  sayWord: 'Say the answer',
  typeHere: 'Type your answer',
  submit: 'Answer',
  errors: {
    denied: 'The microphone is blocked. Allow it from the address bar, then tap Try again.',
    'no-mic': 'No microphone was found. Plug one in, then tap Try again.',
    network: 'Voice answers need the internet. Check the connection, then tap Try again.',
    unsupported: "This browser can't hear voices. Tap your answers instead, or open Mahacharya in Chrome.",
  },
  tryAgain: 'Try again',
  tapInstead: 'Tap answers instead',
  micBlocked: 'The microphone is not allowed in this preview, so answers are tapped here.',
  noListen: "This browser can't hear voices, so answers are tapped. Chrome or Edge can listen.",
  textOnly: 'No voice for this language on this device: words are shown on screen',
  scoreOf: (c: string, n: string) => `${c} of ${n}`,
  praise: ['Every try makes you sharper.', 'Good try. Practice makes it easy.', 'Super work!', 'Perfect score!'],
  review: 'Your answers',
  heard: 'Heard',
  notAnswered: 'No answer',
  playAgain: 'Play again',
  otherSubject: 'Another subject',
}

export type UI = typeof en

const hi: UI = {
  hello: 'नमस्ते!',
  tapTalk: 'दबाओ और बोलो',
  meet: 'आचार्यों से मिलो',
  forParents: 'अभिभावकों के लिए',
  parentsNote: [
    'महाचार्य 5 सवाल बोलकर पूछते हैं और आपका बच्चा बोलकर जवाब देता है, हिन्दी, अंग्रेज़ी या बांग्ला में। कक्षा 2 से 6: गणित, भौतिकी, रसायन, जीव विज्ञान और सामान्य ज्ञान।',
    'महाचार्य जी बच्चे का स्वागत करते हैं, कक्षा और विषय पूछते हैं, और सामान्य ज्ञान ख़ुद पढ़ाते हैं। बाकी चार आचार्य अपनी-अपनी आवाज़ में एक-एक विषय पढ़ाते हैं: तपन आचार्य गणित, देव आचार्य भौतिकी, मीरा आचार्य रसायन और अनन्या आचार्य जीव विज्ञान। ये चारों इस ऐप के लिए बनाए गए पात्र हैं।',
    'महाचार्य जी की आवाज़ और सुनने का काम Sarvam AI करता है, जो एक भारतीय स्पीच सेवा है (Sarvam उपलब्ध न हो तो ब्राउज़र की अपनी स्पीच)। बच्चे के बोले गए जवाब सिर्फ़ टेक्स्ट में बदलने के लिए भेजे जाते हैं; महाचार्य कोई रिकॉर्डिंग नहीं रखते, सिर्फ़ सबसे अच्छे नंबर इसी ब्राउज़र में रहते हैं।',
  ],
  close: 'बंद करें',
  whichClass: 'कौन सी कक्षा?',
  whichSubject: 'कौन सा विषय?',
  classN: (g) => `कक्षा ${g}`,
  qOf: (i, n) => `सवाल ${i} / ${n}`,
  status: {
    intro: 'सुनो',
    speaking: 'सुनो',
    listening: 'तुम्हारी बारी, अब बोलो',
    thinking: 'जाँच रहे हैं',
    correct: 'सही',
    wrong: 'सही नहीं',
    skipped: 'छोड़ा गया',
    paused: 'दबाओ और बोलो',
    done: 'पूरा हुआ',
  },
  youSaid: 'तुमने कहा',
  answer: 'जवाब',
  why: 'क्यों',
  repeat: 'दोबारा',
  skip: 'छोड़ें',
  home: 'होम',
  doneSpeaking: 'मेरा जवाब हो गया',
  sayNumber: 'संख्या बोलकर बताओ',
  sayWord: 'जवाब बोलकर बताओ',
  typeHere: 'अपना जवाब लिखो',
  submit: 'जवाब दो',
  errors: {
    denied: 'माइक्रोफ़ोन बंद है। ऊपर एड्रेस बार से अनुमति दें, फिर “फिर कोशिश करें” दबाएँ।',
    'no-mic': 'कोई माइक्रोफ़ोन नहीं मिला। माइक लगाएँ, फिर “फिर कोशिश करें” दबाएँ।',
    network: 'आवाज़ से जवाब के लिए इंटरनेट चाहिए। कनेक्शन देखें, फिर “फिर कोशिश करें” दबाएँ।',
    unsupported: 'यह ब्राउज़र आवाज़ नहीं सुन सकता। टैप करके जवाब दें, या Chrome में खोलें।',
  },
  tryAgain: 'फिर कोशिश करें',
  tapInstead: 'टैप करके जवाब दें',
  micBlocked: 'इस प्रीव्यू में माइक्रोफ़ोन की अनुमति नहीं है, इसलिए यहाँ जवाब टैप करके दिए जाते हैं।',
  noListen: 'यह ब्राउज़र आवाज़ नहीं सुन सकता, इसलिए जवाब टैप करके दिए जाएँगे। Chrome या Edge सुन सकते हैं।',
  textOnly: 'इस डिवाइस में इस भाषा की आवाज़ नहीं है: शब्द स्क्रीन पर दिखेंगे',
  scoreOf: (c, n) => `${n} में से ${c}`,
  praise: ['हर कोशिश तुम्हें और तेज़ बनाती है।', 'अच्छी कोशिश! अभ्यास से सब आसान होगा।', 'बहुत बढ़िया!', 'पूरे नंबर!'],
  review: 'तुम्हारे जवाब',
  heard: 'सुना',
  notAnswered: 'कोई जवाब नहीं',
  playAgain: 'फिर से खेलो',
  otherSubject: 'दूसरा विषय',
}

const bn: UI = {
  hello: 'নমস্কার!',
  tapTalk: 'চাপো আর কথা বলো',
  meet: 'আচার্যদের সঙ্গে আলাপ',
  forParents: 'অভিভাবকদের জন্য',
  parentsNote: [
    'মহাচার্য ৫টা প্রশ্ন জোরে জিজ্ঞেস করেন আর আপনার সন্তান মুখে উত্তর দেয়, বাংলা, হিন্দি বা ইংরেজিতে। ক্লাস ২ থেকে ৬: গণিত, পদার্থবিদ্যা, রসায়ন, জীববিদ্যা আর সাধারণ জ্ঞান।',
    'মহাচার্য জি শিশুকে স্বাগত জানান, ক্লাস আর বিষয় জিজ্ঞেস করেন, আর সাধারণ জ্ঞান নিজেই পড়ান। বাকি চারজন আচার্য নিজের নিজের কণ্ঠে একটা করে বিষয় পড়ান: তপন আচার্য গণিত, দেব আচার্য পদার্থবিদ্যা, মীরা আচার্য রসায়ন আর অনন্যা আচার্য জীববিদ্যা। এই চারজন এই অ্যাপের জন্য তৈরি চরিত্র।',
    'মহাচার্য জির কণ্ঠ আর শোনার কাজ করে Sarvam AI, একটি ভারতীয় স্পিচ পরিষেবা (Sarvam না থাকলে ব্রাউজারের নিজস্ব স্পিচ)। শিশুর বলা উত্তর শুধু লেখায় বদলানোর জন্য পাঠানো হয়; মহাচার্য কোনো রেকর্ডিং রাখেন না, শুধু সেরা নম্বর এই ব্রাউজারে থাকে।',
  ],
  close: 'বন্ধ করো',
  whichClass: 'কোন ক্লাস?',
  whichSubject: 'কোন বিষয়?',
  classN: (g) => `ক্লাস ${g}`,
  qOf: (i, n) => `প্রশ্ন ${i} / ${n}`,
  status: {
    intro: 'শোনো',
    speaking: 'শোনো',
    listening: 'তোমার পালা, এবার বলো',
    thinking: 'দেখছি',
    correct: 'ঠিক',
    wrong: 'হলো না',
    skipped: 'বাদ দেওয়া হলো',
    paused: 'চাপো আর কথা বলো',
    done: 'শেষ',
  },
  youSaid: 'তুমি বললে',
  answer: 'উত্তর',
  why: 'কেন',
  repeat: 'আবার',
  skip: 'বাদ দাও',
  home: 'হোম',
  doneSpeaking: 'আমার বলা শেষ',
  sayNumber: 'সংখ্যাটা বলো',
  sayWord: 'উত্তরটা বলো',
  typeHere: 'উত্তর লেখো',
  submit: 'উত্তর দাও',
  errors: {
    denied: 'মাইক্রোফোন বন্ধ আছে। অ্যাড্রেস বার থেকে অনুমতি দিন, তারপর “আবার চেষ্টা করো” চাপুন।',
    'no-mic': 'কোনো মাইক্রোফোন পাওয়া যায়নি। মাইক লাগিয়ে “আবার চেষ্টা করো” চাপুন।',
    network: 'মুখে উত্তর দিতে ইন্টারনেট লাগবে। সংযোগ দেখে “আবার চেষ্টা করো” চাপুন।',
    unsupported: 'এই ব্রাউজার কথা শুনতে পারে না। ট্যাপ করে উত্তর দাও, বা Chrome-এ খোলো।',
  },
  tryAgain: 'আবার চেষ্টা করো',
  tapInstead: 'ট্যাপ করে উত্তর দাও',
  micBlocked: 'এই প্রিভিউতে মাইক্রোফোনের অনুমতি নেই, তাই এখানে উত্তর ট্যাপ করে দিতে হয়।',
  noListen: 'এই ব্রাউজার কথা শুনতে পারে না, তাই উত্তর ট্যাপ করে দিতে হবে। Chrome বা Edge শুনতে পারে।',
  textOnly: 'এই ডিভাইসে এই ভাষার কণ্ঠ নেই: কথাগুলো স্ক্রিনে দেখাবে',
  scoreOf: (c, n) => `${n}টার মধ্যে ${c}টা`,
  praise: ['প্রতিটি চেষ্টায় তুমি আরও তুখোড় হচ্ছ।', 'ভালো চেষ্টা! অনুশীলনে সব সহজ হবে।', 'দারুণ কাজ!', 'পুরো নম্বর!'],
  review: 'তোমার উত্তর',
  heard: 'শোনা গেল',
  notAnswered: 'উত্তর নেই',
  playAgain: 'আবার খেলো',
  otherSubject: 'অন্য বিষয়',
}

export const UI_TEXT: Record<Lang, UI> = { en, hi, bn }

/** 0–3: how warmly to praise the final score. */
export function praiseLevel(correct: number, total: number) {
  if (correct === total) return 3
  if (correct / total >= 0.7) return 2
  if (correct / total >= 0.35) return 1
  return 0
}

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

const listOr = (lang: Lang, xs: string[]) => xs.slice(0, -1).join(', ') + AGENT.or[lang] + xs[xs.length - 1]

/**
 * Everything the Acharyas say out loud. Mahacharya Ji says the greeting and the class
 * and subject questions; the subject's Acharya says the rest. Lines a woman Acharya says
 * in the first person take `fem` (Hindi verbs change: पूछूँगा → पूछूँगी).
 */
export const AGENT = {
  hello: { en: "Namaste! I'm Mahacharya.", hi: 'नमस्ते! मैं महाचार्य हूँ।', bn: 'নমস্কার! আমি মহাচার্য।' } as Record<Lang, string>,
  /** Mahacharya Ji hands the child over to the subject's Acharya. */
  handover: (lang: Lang, teacher: string, subject: string, fem: boolean) =>
    ({
      en: `Now ${teacher} will ask the questions. ${subject} is ${fem ? 'her' : 'his'} subject.`,
      hi: `अब सवाल ${teacher} ${fem ? 'पूछेंगी' : 'पूछेंगे'}। ${subject} उनका विषय है।`,
      bn: `এবার প্রশ্ন করবেন ${teacher}। ${subject} ওঁর বিষয়।`,
    })[lang],
  /** The subject's Acharya says hello. */
  iAm: (lang: Lang, name: string) => ({ en: `Hello! I'm ${name}.`, hi: `नमस्ते! मैं ${name} हूँ।`, bn: `নমস্কার! আমি ${name}।` })[lang],
  askGrade: {
    en: 'Which class are you in? Two, three, four, five or six?',
    hi: 'तुम किस कक्षा में पढ़ते हो? दो, तीन, चार, पाँच या छह?',
    bn: 'তুমি কোন ক্লাসে পড়ো? দুই, তিন, চার, পাঁচ নাকি ছয়?',
  } as Record<Lang, string>,
  sayGrade: {
    en: 'Just say your class number, like four.',
    hi: 'बस अपनी कक्षा का नंबर बोलो, जैसे चार।',
    bn: 'শুধু তোমার ক্লাসের নম্বরটা বলো, যেমন চার।',
  } as Record<Lang, string>,
  gradeRange: {
    en: 'I have questions for classes two to six. Which one is yours?',
    hi: 'मेरे पास कक्षा दो से छह तक के सवाल हैं। तुम्हारी कौन सी है?',
    bn: 'আমার কাছে ক্লাস দুই থেকে ছয়ের প্রশ্ন আছে। তোমার কোনটা?',
  } as Record<Lang, string>,
  gradeOk: (lang: Lang, g: string) => ({ en: `Class ${g}. Wonderful!`, hi: `कक्षा ${g}। बहुत अच्छे!`, bn: `ক্লাস ${g}। খুব ভালো!` })[lang],
  askSubject: (lang: Lang, names: string[]) =>
    ({ en: 'Which subject shall we do? ', hi: 'कौन सा विषय करें? ', bn: 'কোন বিষয়টা করবে? ' })[lang] + listOr(lang, names) + '?',
  saySubject: {
    en: "Say a subject's name, like maths.",
    hi: 'किसी विषय का नाम बोलो, जैसे गणित।',
    bn: 'একটা বিষয়ের নাম বলো, যেমন গণিত।',
  } as Record<Lang, string>,
  /** General knowledge is Mahacharya's own subject and his favourite. */
  subjectOk: (lang: Lang, subject: string, favourite: boolean) =>
    favourite
      ? { en: `${subject}! That's my favourite.`, hi: `${subject}! यह तो मेरा पसंदीदा है।`, bn: `${subject}! এটা তো আমার প্রিয়।` }[lang]
      : { en: `${subject}! Good choice.`, hi: `${subject}! बढ़िया चुनाव।`, bn: `${subject}! দারুণ পছন্দ।` }[lang],
  noHearChoice: {
    en: "I didn't hear you. Say it again, or touch one.",
    hi: 'मुझे सुनाई नहीं दिया। फिर से बोलो, या किसी एक को छुओ।',
    bn: 'আমি শুনতে পাইনি। আবার বলো, বা একটায় ছোঁও।',
  } as Record<Lang, string>,
  wait: {
    en: "I'll wait for you. Press the big button when you're ready.",
    hi: 'मैं तुम्हारा इंतज़ार करता हूँ। तैयार हो तो बड़ा बटन दबाना।',
    bn: 'আমি তোমার জন্য অপেক্ষা করছি। তৈরি হলে বড় বোতামটা চাপো।',
  } as Record<Lang, string>,
  /** "Play again": class and subject are already known. */
  ready: (lang: Lang, subject: string, g: string) =>
    ({ en: `Let's play ${subject} again, class ${g}.`, hi: `चलो, कक्षा ${g} का ${subject} फिर से करते हैं।`, bn: `চলো, ক্লাস ${g}-এর ${subject} আবার করি।` })[lang],
  brief(lang: Lang, n: string, test: boolean, fem = false) {
    const t = {
      en: `I'll ask ${n} questions. When you hear the chime, say your answer out loud, or just its number, like option one.${test ? ' Grown-ups, please let the child answer alone.' : ''}`,
      hi: `मैं ${n} सवाल ${fem ? 'पूछूँगी' : 'पूछूँगा'}। घंटी सुनते ही अपना जवाब बोलना, या बस उसका नंबर, जैसे विकल्प एक।${test ? ' बड़ों से निवेदन है, बच्चे को खुद जवाब देने दें।' : ''}`,
      bn: `আমি ${n}টা প্রশ্ন করব। ঘণ্টা শুনলেই উত্তরটা জোরে বলবে, বা শুধু তার নম্বর, যেমন বিকল্প এক।${test ? ' বড়রা, অনুগ্রহ করে শিশুকে নিজে উত্তর দিতে দিন।' : ''}`,
    }
    return t[lang]
  },
  /** "Option two: Magnetism." Read before each choice so a child can answer with the number. */
  option(lang: Lang, i: number, text: string) {
    const n = { en: ['one', 'two', 'three', 'four'], hi: ['एक', 'दो', 'तीन', 'चार'], bn: ['এক', 'দুই', 'তিন', 'চার'] }[lang][i] ?? String(i + 1)
    return { en: `Option ${n}: ${text}.`, hi: `विकल्प ${n}: ${text}।`, bn: `বিকল্প ${n}: ${text}।` }[lang]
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
    ({ en: `Say the option number, like option one. ${list}`, hi: `विकल्प का नंबर बोलो, जैसे विकल्प एक। ${list}`, bn: `বিকল্পের নম্বর বলো, যেমন বিকল্প এক। ${list}` })[lang],
  sayNumber: { en: 'Please say just the number.', hi: 'बस संख्या बोलो।', bn: 'শুধু সংখ্যাটা বলো।' } as Record<Lang, string>,
  sayAgain: (lang: Lang, fem = false) =>
    ({ en: "I'm not sure I heard that. Say it once more.", hi: `मैं ठीक से समझ नहीं ${fem ? 'पाई' : 'पाया'}। एक बार और बोलो।`, bn: 'ঠিক বুঝতে পারিনি। আর একবার বলো।' })[lang],
  /** Said before the explanation of an answer. */
  why: { en: "Here's why.", hi: 'ऐसा क्यों?', bn: 'কেন জানো?' } as Record<Lang, string>,
  right: (lang: Lang, praise: string, answer: string) =>
    ({ en: `${praise} ${answer} is the right answer.`, hi: `${praise} ${answer} सही जवाब है।`, bn: `${praise} ${answer} সঠিক উত্তর।` })[lang],
  wrongPicked: (lang: Lang, said: string, answer: string) =>
    ({ en: `Not quite. You said ${said}, but the right answer is ${answer}.`, hi: `थोड़ा चूक गए। तुमने कहा ${said}, पर सही जवाब है ${answer}।`, bn: `প্রায় হয়েছিল! তুমি বললে ${said}, কিন্তু সঠিক উত্তর হলো ${answer}।` })[lang],
  praise: (lang: Lang) =>
    pick({ en: ['Correct!', "Yes, that's right!", 'Excellent!', 'Well done!'], hi: ['सही जवाब!', 'बिल्कुल सही!', 'शाबाश!', 'बहुत बढ़िया!'], bn: ['ঠিক উত্তর!', 'একদম ঠিক!', 'দারুণ!', 'খুব ভালো!'] }[lang]),
  wrong: (lang: Lang, answer: string) =>
    ({ en: `Not quite. The answer is ${answer}.`, hi: `थोड़ा चूक गए। सही जवाब है ${answer}।`, bn: `প্রায় হয়েছিল! সঠিক উত্তর হলো ${answer}।` })[lang],
  skipped: (lang: Lang, answer: string) =>
    ({ en: `That's okay. The answer is ${answer}.`, hi: `कोई बात नहीं। सही जवाब है ${answer}।`, bn: `কোনো ব্যাপার না। সঠিক উত্তর হলো ${answer}।` })[lang],
  neutral: (lang: Lang, fem = false) => pick({ en: ['Got it.', 'Okay, thank you.', 'Noted.'], hi: ['ठीक है।', fem ? 'समझ गई।' : 'समझ गया।', 'धन्यवाद।'], bn: ['আচ্ছা।', 'বুঝেছি।', 'ধন্যবাদ।'] }[lang]),
  summary(lang: Lang, c: string, n: string, level: number) {
    const praise = UI_TEXT[lang].praise[level]
    return {
      en: `All done! You got ${c} out of ${n}. ${praise}`,
      hi: `हो गया! तुमने ${n} में से ${c} सही किए। ${praise}`,
      bn: `শেষ! তুমি ${n}টার মধ্যে ${c}টা ঠিক করেছ। ${praise}`,
    }[lang]
  },
}
