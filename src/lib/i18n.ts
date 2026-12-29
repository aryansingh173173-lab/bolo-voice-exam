import type { Lang, SubjectId } from '../content/types'

/** The child's details as the opening's lines need them (lib/about.ts `Profile`). */
export interface Facts {
  name?: string | null
  age?: number | null
  place?: string | null
  brothers?: number | null
  sisters?: number | null
  siblings?: number | null
  home?: string | null
  mother?: string | null
  father?: string | null
  likes?: string | null
  school?: string | null
}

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
  newTalk: 'Start a new talk',
  meet: 'Meet the Acharyas',
  forParents: 'For parents',
  parentsNote: [
    'The Acharyas talk with your child out loud, five questions at a time, and your child answers by speaking, in English, Hindi or Bengali. Classes 2 to 6: maths, physics, chemistry, biology and general knowledge.',
    'Mahacharya Ji welcomes your child, asks the class and the subject, and teaches general knowledge himself. Each of the other four Acharyas teaches one subject in their own voice: Tapan Acharya maths, Dev Acharya physics, Meera Acharya chemistry and Ananya Acharya biology. These four are characters made for this app.',
    "Mahacharya Ji's voice, the listening and the Acharyas' replies use Sarvam AI, an Indian AI service (or the browser's own speech when Sarvam isn't available). The child's spoken answers are sent only to be turned into text and for the Acharya to reply; Mahacharya keeps no recordings. The name of your child's town, and nothing else, is looked up on public lists of places (Open-Meteo and India Post) to check that it is real. This browser keeps a short note of the last talk on each subject (what your child said, and what to come back to), so the Acharya can pick up next time; you can clear it here.",
    'The test: 15 questions from all five subjects in a random order, one of 20 papers for each class. No clues and no right or wrong until the end, then the result. The clock runs only while your child is answering: 40 seconds a question, 6 minutes in all.',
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
    thinking: 'Thinking',
    correct: 'Correct',
    helped: 'Right with a clue',
    wrong: 'Not quite',
    skipped: 'Skipped',
    paused: 'Tap to talk',
    carryOn: 'Carry on',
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
  voiceOff: "The Acharyas' voices can't be reached right now, so their words are written on the scroll. Please try again in a little while.",
  review: 'Your answers',
  heard: 'Heard',
  notAnswered: 'No answer',
  otherSubject: 'Another subject',
  tellMore: 'Tell me more',
  record: 'What we talked about',
  recordNote: 'For you to read later: what your child said, in their own words.',
  lastTime: (date: string) => `Last time, ${date}`,
  cameBack: 'Came back to',
  toComeBack: 'To come back to',
  forget: 'Clear saved talks',
  forgotten: 'Done. Nothing is saved now.',
  signInTitle: 'Sign in',
  username: 'Username',
  password: 'Password',
  signIn: 'Sign in',
  signingIn: 'Signing in…',
  wrongLogin: 'That username or password is not right.',
  offline: 'Can’t reach the server. Check the internet and try again.',
  loginOff: 'Sign-in is not set up on this site yet.',
  signOut: 'Sign out',
  showPassword: 'Show password',
  takeTest: 'Take the test',
  testNote: 'All subjects · timed',
  paperN: (n: string) => `Paper ${n}`,
  timeLeft: 'Time left',
  qShort: (i: string, n: string) => `${i}/${n}`,
  result: 'Your result',
  outOf: (r: string, n: string) => `${r} of ${n} right`,
  rightN: 'Right',
  wrongN: 'Wrong',
  skippedN: 'Skipped',
  timeUpN: 'Time up',
  notReached: 'Not reached',
  answerTime: 'Answering time',
  perAnswer: 'Per answer',
  clockNote: 'The clock ran only while it was your turn to answer.',
  ranOut: 'The time ran out.',
  bySubject: 'By subject',
  newTest: 'New test',
  answers: 'The answers',
  secs: (n: string) => `${n} s`,
  mins: (m: string, s: string) => `${m}:${s}`,
}

export type UI = typeof en

const hi: UI = {
  hello: 'नमस्ते!',
  tapTalk: 'दबाओ और बोलो',
  newTalk: 'नई बातचीत शुरू करो',
  meet: 'आचार्यों से मिलो',
  forParents: 'अभिभावकों के लिए',
  parentsNote: [
    'आचार्य आपके बच्चे से बोलकर बात करते हैं, एक बार में पाँच सवाल, और बच्चा बोलकर जवाब देता है, हिन्दी, अंग्रेज़ी या बांग्ला में। कक्षा 2 से 6: गणित, भौतिकी, रसायन, जीव विज्ञान और सामान्य ज्ञान।',
    'महाचार्य जी बच्चे का स्वागत करते हैं, कक्षा और विषय पूछते हैं, और सामान्य ज्ञान ख़ुद पढ़ाते हैं। बाकी चार आचार्य अपनी-अपनी आवाज़ में एक-एक विषय पढ़ाते हैं: तपन आचार्य गणित, देव आचार्य भौतिकी, मीरा आचार्य रसायन और अनन्या आचार्य जीव विज्ञान। ये चारों इस ऐप के लिए बनाए गए पात्र हैं।',
    'महाचार्य जी की आवाज़, सुनने का काम और आचार्यों के जवाब Sarvam AI से आते हैं, जो एक भारतीय AI सेवा है (Sarvam उपलब्ध न हो तो ब्राउज़र की अपनी स्पीच)। बच्चे के बोले गए जवाब सिर्फ़ टेक्स्ट में बदलने और आचार्य के जवाब देने के लिए भेजे जाते हैं; महाचार्य कोई रिकॉर्डिंग नहीं रखते। बच्चे के शहर या गाँव का नाम, और कुछ नहीं, जगहों की सार्वजनिक सूचियों (Open-Meteo और भारतीय डाक) में देखा जाता है कि वह सच में है। यह ब्राउज़र हर विषय की पिछली बातचीत का छोटा सा नोट रखता है (बच्चे ने क्या कहा, और किस पर फिर बात करनी है), ताकि आचार्य अगली बार वहीं से शुरू करें; आप इसे यहीं मिटा सकते हैं।',
    'टेस्ट: सभी पाँच विषयों के 15 सवाल, किसी भी क्रम में, हर कक्षा के 20 प्रश्नपत्रों में से एक। आख़िर तक कोई संकेत नहीं, सही-ग़लत भी नहीं; फिर नतीजा। घड़ी सिर्फ़ तब चलती है जब बच्चा जवाब दे रहा हो: हर सवाल के 40 सेकंड, कुल 6 मिनट।',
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
    thinking: 'सोच रहे हैं',
    correct: 'सही',
    helped: 'संकेत से सही',
    wrong: 'सही नहीं',
    skipped: 'छोड़ा गया',
    paused: 'दबाओ और बोलो',
    carryOn: 'आगे बढ़ो',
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
  voiceOff: 'अभी आचार्यों की आवाज़ नहीं आ पा रही, इसलिए उनकी बातें लिखकर दिखाई जाएँगी। थोड़ी देर में फिर कोशिश करें।',
  review: 'तुम्हारे जवाब',
  heard: 'सुना',
  notAnswered: 'कोई जवाब नहीं',
  otherSubject: 'दूसरा विषय',
  tellMore: 'और बताओ',
  record: 'हमने क्या बातें कीं',
  recordNote: 'बाद में पढ़ने के लिए: आपके बच्चे ने अपने शब्दों में क्या कहा।',
  lastTime: (date) => `पिछली बार, ${date}`,
  cameBack: 'फिर से पूछा',
  toComeBack: 'अगली बार फिर बात करेंगे',
  forget: 'सहेजी बातचीत मिटाएँ',
  forgotten: 'हो गया। अब कुछ भी सहेजा नहीं है।',
  signInTitle: 'साइन इन',
  username: 'यूज़रनेम',
  password: 'पासवर्ड',
  signIn: 'साइन इन',
  signingIn: 'साइन इन हो रहा है…',
  wrongLogin: 'यूज़रनेम या पासवर्ड सही नहीं है।',
  offline: 'सर्वर से जुड़ नहीं पा रहे। इंटरनेट देखकर फिर कोशिश करें।',
  loginOff: 'इस साइट पर साइन इन अभी चालू नहीं है।',
  signOut: 'साइन आउट',
  showPassword: 'पासवर्ड दिखाएँ',
  takeTest: 'टेस्ट दो',
  testNote: 'सभी विषय · समय के साथ',
  paperN: (n) => `प्रश्नपत्र ${n}`,
  timeLeft: 'बचा समय',
  qShort: (i, n) => `${i}/${n}`,
  result: 'तुम्हारा नतीजा',
  outOf: (r, n) => `${n} में से ${r} सही`,
  rightN: 'सही',
  wrongN: 'ग़लत',
  skippedN: 'छोड़े',
  timeUpN: 'समय ख़त्म',
  notReached: 'नहीं पहुँचे',
  answerTime: 'जवाब देने का समय',
  perAnswer: 'हर जवाब में',
  clockNote: 'घड़ी सिर्फ़ तब चली जब जवाब देने की तुम्हारी बारी थी।',
  ranOut: 'समय पूरा हो गया।',
  bySubject: 'विषय के हिसाब से',
  newTest: 'नया टेस्ट',
  answers: 'सवाल और जवाब',
  secs: (n) => `${n} सेकंड`,
  mins: (m, s) => `${m}:${s}`,
}

const bn: UI = {
  hello: 'নমস্কার!',
  tapTalk: 'চাপো আর কথা বলো',
  newTalk: 'নতুন করে কথা শুরু করো',
  meet: 'আচার্যদের সঙ্গে আলাপ',
  forParents: 'অভিভাবকদের জন্য',
  parentsNote: [
    'আচার্যরা আপনার সন্তানের সঙ্গে মুখে কথা বলেন, একবারে পাঁচটা প্রশ্ন, আর শিশু মুখে উত্তর দেয়, বাংলা, হিন্দি বা ইংরেজিতে। ক্লাস ২ থেকে ৬: গণিত, পদার্থবিদ্যা, রসায়ন, জীববিদ্যা আর সাধারণ জ্ঞান।',
    'মহাচার্য জি শিশুকে স্বাগত জানান, ক্লাস আর বিষয় জিজ্ঞেস করেন, আর সাধারণ জ্ঞান নিজেই পড়ান। বাকি চারজন আচার্য নিজের নিজের কণ্ঠে একটা করে বিষয় পড়ান: তপন আচার্য গণিত, দেব আচার্য পদার্থবিদ্যা, মীরা আচার্য রসায়ন আর অনন্যা আচার্য জীববিদ্যা। এই চারজন এই অ্যাপের জন্য তৈরি চরিত্র।',
    'মহাচার্য জির কণ্ঠ, শোনার কাজ আর আচার্যদের উত্তর আসে Sarvam AI থেকে, একটি ভারতীয় AI পরিষেবা (Sarvam না থাকলে ব্রাউজারের নিজস্ব স্পিচ)। শিশুর বলা উত্তর শুধু লেখায় বদলানো আর আচার্যের উত্তর দেওয়ার জন্য পাঠানো হয়; মহাচার্য কোনো রেকর্ডিং রাখেন না। শিশুর শহর বা গ্রামের নাম, আর কিছু নয়, জায়গার প্রকাশ্য তালিকায় (Open-Meteo ও ভারতীয় ডাক) দেখা হয় যে সেটি সত্যিই আছে। এই ব্রাউজার প্রতিটা বিষয়ের শেষ কথাবার্তার একটা ছোট নোট রাখে (শিশু কী বলল, আর কোনটা নিয়ে আবার কথা হবে), যাতে আচার্য পরের বার সেখান থেকে শুরু করতে পারেন; আপনি এখানেই সেটা মুছে দিতে পারেন।',
    'পরীক্ষা: পাঁচটা বিষয়েরই ১৫টা প্রশ্ন, এলোমেলো ক্রমে, প্রতি ক্লাসের ২০টা প্রশ্নপত্রের একটা। শেষ না হওয়া পর্যন্ত কোনো সূত্র নেই, ঠিক-ভুলও বলা হয় না; তারপর ফল। ঘড়ি চলে শুধু যখন শিশু উত্তর দিচ্ছে: প্রতি প্রশ্নে ৪০ সেকেন্ড, মোট ৬ মিনিট।',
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
    thinking: 'ভাবছেন',
    correct: 'ঠিক',
    helped: 'সূত্র ধরে ঠিক',
    wrong: 'হলো না',
    skipped: 'বাদ দেওয়া হলো',
    paused: 'চাপো আর কথা বলো',
    carryOn: 'এগিয়ে চলো',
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
  voiceOff: 'এখন আচার্যদের কণ্ঠ পাওয়া যাচ্ছে না, তাই তাঁদের কথা লিখে দেখানো হবে। একটু পরে আবার চেষ্টা করুন।',
  review: 'তোমার উত্তর',
  heard: 'শোনা গেল',
  notAnswered: 'উত্তর নেই',
  otherSubject: 'অন্য বিষয়',
  tellMore: 'আরও বলো',
  record: 'আমরা কী কী কথা বললাম',
  recordNote: 'পরে পড়ার জন্য: আপনার সন্তান নিজের ভাষায় কী বলল।',
  lastTime: (date) => `গতবার, ${date}`,
  cameBack: 'আবার জিজ্ঞেস করা হলো',
  toComeBack: 'পরের বার আবার কথা হবে',
  forget: 'সেভ করা কথাবার্তা মুছুন',
  forgotten: 'হয়ে গেছে। এখন কিছুই সেভ করা নেই।',
  signInTitle: 'সাইন ইন',
  username: 'ইউজারনেম',
  password: 'পাসওয়ার্ড',
  signIn: 'সাইন ইন',
  signingIn: 'সাইন ইন হচ্ছে…',
  wrongLogin: 'ইউজারনেম বা পাসওয়ার্ড ঠিক নয়।',
  offline: 'সার্ভারে পৌঁছানো যাচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।',
  loginOff: 'এই সাইটে সাইন ইন এখনও চালু হয়নি।',
  signOut: 'সাইন আউট',
  showPassword: 'পাসওয়ার্ড দেখান',
  takeTest: 'পরীক্ষা দাও',
  testNote: 'সব বিষয় · সময় ধরে',
  paperN: (n) => `প্রশ্নপত্র ${n}`,
  timeLeft: 'বাকি সময়',
  qShort: (i, n) => `${i}/${n}`,
  result: 'তোমার ফল',
  outOf: (r, n) => `${n}টার মধ্যে ${r}টা ঠিক`,
  rightN: 'ঠিক',
  wrongN: 'ভুল',
  skippedN: 'বাদ',
  timeUpN: 'সময় শেষ',
  notReached: 'পৌঁছানো হয়নি',
  answerTime: 'উত্তর দেওয়ার সময়',
  perAnswer: 'প্রতি উত্তরে',
  clockNote: 'ঘড়ি চলেছে শুধু তোমার উত্তর দেওয়ার পালায়।',
  ranOut: 'সময় ফুরিয়ে গেছে।',
  bySubject: 'বিষয় অনুযায়ী',
  newTest: 'নতুন পরীক্ষা',
  answers: 'প্রশ্ন আর উত্তর',
  secs: (n) => `${n} সেকেন্ড`,
  mins: (m, s) => `${m}:${s}`,
}

export const UI_TEXT: Record<Lang, UI> = { en, hi, bn }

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
  /** Never reads the buttons out: the balloons are on screen, the child just says it. */
  askGrade: {
    en: 'Tell me, which class are you in?',
    hi: 'बताओ, तुम्हारी कक्षा कौन सी है?',
    bn: 'বলো তো, তুমি কোন ক্লাসে পড়ো?',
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
  askSubject: {
    en: 'And what shall we talk about today?',
    hi: 'और आज किस विषय पर बात करें?',
    bn: 'আর আজ কোন বিষয় নিয়ে কথা বলবে?',
  } as Record<Lang, string>,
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
      en: `I'll ask you ${n} questions. When you hear the chime, just tell me your answer.${test ? ' Grown-ups, please let the child answer alone.' : ''}`,
      hi: `मैं तुमसे ${n} सवाल ${fem ? 'पूछूँगी' : 'पूछूँगा'}। घंटी सुनते ही मुझे अपना जवाब बताना।${test ? ' बड़ों से निवेदन है, बच्चे को खुद जवाब देने दें।' : ''}`,
      bn: `আমি তোমাকে ${n}টা প্রশ্ন করব। ঘণ্টা শুনলেই আমাকে তোমার উত্তরটা বলবে।${test ? ' বড়রা, অনুগ্রহ করে শিশুকে নিজে উত্তর দিতে দিন।' : ''}`,
    }
    return t[lang]
  },
  /** The choices the way a person asks them: "Sun, Stone or Chair?" (never "option one"). */
  either: (lang: Lang, xs: string[]) => listOr(lang, xs) + '?',
  /** The same child, another day: pick up where the last talk on this subject left off. */
  welcomeBack: (lang: Lang, topic: string) =>
    ({
      en: `Welcome back! Last time we said we would come back to this: ${topic}. Let's start there.`,
      hi: `फिर से स्वागत है! पिछली बार हमने कहा था कि इस पर फिर बात करेंगे: ${topic}। वहीं से शुरू करते हैं।`,
      bn: `আবার স্বাগত! গতবার বলেছিলাম এটা নিয়ে আবার কথা বলব: ${topic}। ওখান থেকেই শুরু করি।`,
    })[lang],
  /** "Tell me more": the same Acharya carries on. */
  keepGoing: (lang: Lang, topic: string) =>
    topic
      ? { en: `Let's keep talking. First, this one again: ${topic}.`, hi: `चलो, और बातें करते हैं। पहले यह फिर से: ${topic}।`, bn: `চলো, আরও কথা বলি। আগে আবার এটা: ${topic}।` }[lang]
      : { en: "Let's keep talking.", hi: 'चलो, और बातें करते हैं।', bn: 'চলো, আরও কথা বলি।' }[lang],
  /** The closing turn, piece by piece: what they knew, what to come back to, and an invitation. */
  knewIt: (lang: Lang, topic: string) => ({ en: `You got this one right: ${topic}.`, hi: `यह तुमने सही बताया: ${topic}।`, bn: `এটা তুমি ঠিক বলেছ: ${topic}।` })[lang],
  cameRight: (lang: Lang, topic: string) =>
    ({ en: `Last time this was tricky: ${topic}. Today you knew it!`, hi: `पिछली बार यह मुश्किल लगा था: ${topic}। आज तुमने बता दिया!`, bn: `গতবার এটা কঠিন লেগেছিল: ${topic}। আজ তুমি পেরে গেলে!` })[lang],
  keptTrying: { en: 'You kept trying, and that is how we learn.', hi: 'तुमने कोशिश नहीं छोड़ी, ऐसे ही तो सीखते हैं।', bn: 'তুমি চেষ্টা ছাড়োনি, এভাবেই তো শেখা হয়।' } as Record<Lang, string>,
  backTo: (lang: Lang, topic: string) =>
    ({ en: `Next time, let's come back to this: ${topic}.`, hi: `अगली बार इस पर फिर बात करेंगे: ${topic}।`, bn: `পরের বার আবার এটা নিয়ে কথা বলব: ${topic}।` })[lang],
  harder: (lang: Lang, fem = false) =>
    ({ en: "Next time I'll bring you harder ones.", hi: `अगली बार मैं तुम्हारे लिए और मुश्किल सवाल ${fem ? 'लाऊँगी' : 'लाऊँगा'}।`, bn: 'পরের বার তোমার জন্য আরও কঠিন প্রশ্ন আনব।' })[lang],
  talkMore: { en: 'Shall we talk some more?', hi: 'और बातें करें?', bn: 'আরও কথা বলবে?' } as Record<Lang, string>,
  /** After the warm-up, if no worded reply came. */
  openOk: { en: 'How lovely!', hi: 'वाह, बढ़िया!', bn: 'বাহ, দারুণ!' } as Record<Lang, string>,
  or: { en: ' or ', hi: ' या ', bn: ' নাকি ' } as Record<Lang, string>,
  last: { en: 'Last question!', hi: 'आख़िरी सवाल!', bn: 'শেষ প্রশ্ন!' } as Record<Lang, string>,
  noHear: {
    en: ["I didn't hear you. Please say your answer again.", 'Speak a little louder, close to the phone.'],
    hi: ['मुझे सुनाई नहीं दिया। अपना जवाब फिर से बोलो।', 'थोड़ा ज़ोर से, फ़ोन के पास बोलो।'],
    bn: ['আমি শুনতে পাইনি। উত্তরটা আবার বলো।', 'একটু জোরে, ফোনের কাছে মুখ এনে বলো।'],
  } as Record<Lang, string[]>,
  moveOn: { en: "That's okay. Let's go to the next one.", hi: 'कोई बात नहीं, अगले सवाल पर चलते हैं।', bn: 'কোনো ব্যাপার না, পরের প্রশ্নে যাই।' } as Record<Lang, string>,
  sayNumber: { en: 'Please say just the number.', hi: 'बस संख्या बोलो।', bn: 'শুধু সংখ্যাটা বলো।' } as Record<Lang, string>,
  sayAgain: (lang: Lang, fem = false) =>
    ({ en: "I'm not sure I heard that. Say it once more.", hi: `मैं ठीक से समझ नहीं ${fem ? 'पाई' : 'पाया'}। एक बार और बोलो।`, bn: 'ঠিক বুঝতে পারিনি। আর একবার বলো।' })[lang],
  /** Said before the explanation of an answer. */
  why: { en: "Here's why.", hi: 'ऐसा क्यों?', bn: 'কেন জানো?' } as Record<Lang, string>,
  right: (lang: Lang, praise: string, answer: string) =>
    ({ en: `${praise} ${answer} is the right answer.`, hi: `${praise} ${answer} सही जवाब है।`, bn: `${praise} ${answer} সঠিক উত্তর।` })[lang],
  /** Works for a word and for a phrase answer alike ("That's it: They push apart."). */
  isRight: (lang: Lang, answer: string) => ({ en: `That's it: ${answer}.`, hi: `बिल्कुल: ${answer}।`, bn: `ঠিক তাই: ${answer}।` })[lang],
  /** One question back about the answer, so the child explains it or connects it to their life. */
  followUp(lang: Lang, right: boolean, maths: boolean) {
    const t = maths
      ? right
        ? { en: ['How did you work it out?', 'How did you get that?'], hi: ['तुमने यह कैसे निकाला?', 'तुमने यह कैसे सोचा?'], bn: ['কী করে বের করলে?', 'কীভাবে ভাবলে?'] }
        : { en: ['Does that make sense now?'], hi: ['अब समझ में आया?'], bn: ['এবার বুঝতে পারলে?'] }
      : right
        ? { en: ['Why do you think so?', 'Where have you seen that?', 'How did you know?'], hi: ['तुम्हें ऐसा क्यों लगता है?', 'तुमने ऐसा कहाँ देखा है?', 'तुम्हें कैसे पता चला?'], bn: ['তোমার এমন কেন মনে হয়?', 'এটা তুমি কোথায় দেখেছ?', 'তুমি কী করে জানলে?'] }
        : { en: ['Did you know that?', 'Have you seen that somewhere?'], hi: ['क्या तुम्हें यह पता था?', 'क्या तुमने ऐसा कहीं देखा है?'], bn: ['এটা কি তুমি জানতে?', 'এমন কিছু কোথাও দেখেছ?'] }
    return pick(t[lang])
  },
  /** The child answered the follow-up and no worded reply came. */
  replyOk: (lang: Lang) => pick({ en: ['Good thinking!', 'Nice!', 'I like that!'], hi: ['अच्छा सोचा!', 'बढ़िया!', 'वाह!'], bn: ['ভালো ভেবেছ!', 'দারুণ!', 'বাহ!'] }[lang]),
  /** A first miss: name what they said, then a clue. */
  notThis: (lang: Lang, said: string) =>
    ({ en: `Hmm, you said ${said}. Not quite.`, hi: `हम्म, तुमने कहा ${said}। यह सही नहीं।`, bn: `উঁহু, তুমি বললে ${said}। এটা ঠিক নয়।` })[lang],
  letMeHelp: (lang: Lang, fem = false) =>
    ({ en: "That's okay, let me help.", hi: `कोई बात नहीं, मैं मदद ${fem ? 'करती' : 'करता'} हूँ।`, bn: 'কোনো ব্যাপার না, আমি একটু সাহায্য করি।' })[lang],
  twoWay: (lang: Lang, a: string, b: string) => ({ en: `Think again: ${a}, or ${b}?`, hi: `फिर से सोचो: ${a}, या ${b}?`, bn: `আবার ভাবো: ${a}, নাকি ${b}?` })[lang],
  tooBig: (lang: Lang, n: string) =>
    ({ en: `${n} is a bit too big. Try once more.`, hi: `${n} थोड़ा ज़्यादा है। एक बार और कोशिश करो।`, bn: `${n} একটু বেশি হয়ে গেল। আর একবার চেষ্টা করো।` })[lang],
  tooSmall: (lang: Lang, n: string) =>
    ({ en: `${n} is a bit too small. Try once more.`, hi: `${n} थोड़ा कम है। एक बार और कोशिश करो।`, bn: `${n} একটু কম হয়ে গেল। আর একবার চেষ্টা করো।` })[lang],
  tryAgain: { en: 'Think once more and try again.', hi: 'एक बार और सोचकर बताओ।', bn: 'আর একবার ভেবে বলো।' } as Record<Lang, string>,
  wrongPicked: (lang: Lang, said: string, answer: string) =>
    ({ en: `Not quite. You said ${said}, but the right answer is ${answer}.`, hi: `थोड़ा चूक गए। तुमने कहा ${said}, पर सही जवाब है ${answer}।`, bn: `প্রায় হয়েছিল! তুমি বললে ${said}, কিন্তু সঠিক উত্তর হলো ${answer}।` })[lang],
  praise: (lang: Lang) =>
    pick({ en: ['Correct!', "Yes, that's right!", 'Excellent!', 'Well done!'], hi: ['सही जवाब!', 'बिल्कुल सही!', 'शाबाश!', 'बहुत बढ़िया!'], bn: ['ঠিক উত্তর!', 'একদম ঠিক!', 'দারুণ!', 'খুব ভালো!'] }[lang]),
  wrong: (lang: Lang, answer: string) =>
    ({ en: `Not quite. The answer is ${answer}.`, hi: `थोड़ा चूक गए। सही जवाब है ${answer}।`, bn: `প্রায় হয়েছিল! সঠিক উত্তর হলো ${answer}।` })[lang],
  skipped: (lang: Lang, answer: string) =>
    ({ en: `That's okay. The answer is ${answer}.`, hi: `कोई बात नहीं। सही जवाब है ${answer}।`, bn: `কোনো ব্যাপার না। সঠিক উত্তর হলো ${answer}।` })[lang],
  neutral: (lang: Lang, fem = false) => pick({ en: ['Got it.', 'Okay, thank you.', 'Noted.'], hi: ['ठीक है।', fem ? 'समझ गई।' : 'समझ गया।', 'धन्यवाद।'], bn: ['আচ্ছা।', 'বুঝেছি।', 'ধন্যবাদ।'] }[lang]),

  // ---- the opening (Mahacharya Ji, 20 Dec 2026): a story, then the child's details by voice, then a summary.
  /**
   * The stories he opens with, a different one each visit (App keeps count: lib/visits.ts). Each has a
   * purpose (Mahacharya Ji's call and Aryan, 25 Dec 2026: "good education is very necessary; in most
   * places there isn't good education; but you can get it through KarmYog, by signing up for the online
   * test"). They are stories: "can win", never "will get", and no real child or result is claimed.
   */
  stories: {
    en: [
      "Let me tell you a little story first. Under a big banyan tree, a child once asked me: Acharya Ji, why is the sky blue? I said: let's find out together! Then the child asked something harder. There is no good school near my village. How will I learn? A good education is as necessary as food and water. But in most places, it is still hard to find. That is why we, the Acharyas of Karmyog, come to children ourselves. First we talk, just like this. Then you can sign up for our online test, and children who go far can win a scholarship for their studies. Today, your journey begins!",
      "I have a new story for you today. In a small village, only one lamp was lit at night. Under that lamp, a child called Gudiya sat and read. A traveller asked: why do you read so much? Gudiya said: this lamp shows me the road, but a good education shows me the whole world! In most places, a good school is still far away, like a light on a distant hill. Karmyog wants to bring that light closer to every child. You can sign up for the online test from your own home. It can open the way to good learning. Keep your lamp burning!",
      "Today, listen to the story of two seeds. Two seeds fell from the same mango tree. One fell on dry stone. The other fell on soft soil and got water every day. Both seeds were equally good, but only one could grow into a tree. Children are just like seeds. Every child is a good seed, and a good education is the soil and the water. In most places, children don't get that soil. So Karmyog goes looking for good seeds everywhere. The online test is the first drop of water. Sign up for it, give it with a calm mind, and see how tall you can grow!",
      "Today's story is about a river. The good school was on the other side, and the boat had only ten seats. Every morning many children waited, and only a few could go. Then one child said: if there is no seat in the boat, let's build a bridge! Good schools are like that boat. The seats are few, and getting in is hard. Karmyog is building a bridge for children everywhere. The first step on that bridge is the online test. Children who do well in it can go further, and can win a scholarship too. Come, let's take that first step together!",
      "Let me tell you about a king today. Once, a king lost his crown in a forest. Nobody there knew he was a king. But he mended their broken well, and read their letters to them, and everyone began to respect him. The king understood: a crown can be lost, but what you learn always stays with you. That is why a good education is so necessary. It makes us good people, and it brings respect. In most places it is hard to get, but with Karmyog you can begin today. Sign up for the online test, and show what you know. Nobody can ever take your learning away!",
    ],
    hi: [
      'पहले एक छोटी सी कहानी सुनो। एक बड़े बरगद के पेड़ के नीचे, एक बच्चे ने मुझसे पूछा: आचार्य जी, आसमान नीला क्यों है? मैंने कहा: चलो, साथ मिलकर पता लगाते हैं! फिर उस बच्चे ने एक मुश्किल सवाल पूछा। मेरे गाँव के पास कोई अच्छा स्कूल नहीं है। मैं कैसे सीखूँ? अच्छी शिक्षा उतनी ही ज़रूरी है जितना खाना और पानी। पर ज़्यादातर जगहों पर वह आज भी आसानी से नहीं मिलती। इसीलिए हम, कर्मयोग के आचार्य, खुद बच्चों के पास आते हैं। पहले हम ऐसे ही बातें करते हैं। फिर हमारे ऑनलाइन टेस्ट के लिए नाम लिखवाया जा सकता है, और जो बच्चे दूर तक पहुँचते हैं, उन्हें पढ़ाई के लिए छात्रवृत्ति मिल सकती है। आज तुम्हारा सफ़र शुरू होता है!',
      'आज तुम्हारे लिए एक नई कहानी है। एक छोटे से गाँव में रात को बस एक ही दीया जलता था। उस दीये के नीचे बैठकर गुड़िया रोज़ पढ़ती थी। एक मुसाफ़िर ने पूछा: इतना क्यों पढ़ना? गुड़िया ने कहा: यह दीया मुझे रास्ता दिखाता है, पर अच्छी शिक्षा मुझे पूरी दुनिया दिखाती है! ज़्यादातर जगहों पर अच्छा स्कूल आज भी बहुत दूर है, जैसे दूर पहाड़ी पर कोई रोशनी। कर्मयोग वह रोशनी हर बच्चे के पास लाना चाहता है। ऑनलाइन टेस्ट के लिए नाम अपने घर से ही लिखवाया जा सकता है। उससे अच्छी पढ़ाई का रास्ता खुल सकता है। अपना दीया जलाए रखना!',
      'आज दो बीजों की कहानी सुनो। एक ही आम के पेड़ से दो बीज गिरे। एक सूखे पत्थर पर गिरा। दूसरा नरम मिट्टी में गिरा और उसे रोज़ पानी मिला। दोनों बीज एक जैसे अच्छे थे, पर पेड़ सिर्फ़ एक ही बन पाया। बच्चे भी बीज जैसे होते हैं। हर बच्चा एक अच्छा बीज है, और अच्छी शिक्षा उसकी मिट्टी और पानी है। ज़्यादातर जगहों पर बच्चों को वह मिट्टी नहीं मिलती। इसलिए कर्मयोग हर जगह अच्छे बीज ढूँढता है। ऑनलाइन टेस्ट पानी की पहली बूँद है। उसमें नाम लिखवाओ, शांत मन से टेस्ट दो, और देखो, तुम्हारा पेड़ कितना ऊँचा होता है!',
      'आज की कहानी एक नदी की है। अच्छा स्कूल नदी के उस पार था, और नाव में सिर्फ़ दस लोगों की जगह थी। हर सुबह बहुत से बच्चे इंतज़ार करते, पर कुछ ही जा पाते। तब एक बच्चे ने कहा: नाव में जगह नहीं है, तो चलो एक पुल बनाते हैं! अच्छे स्कूल भी उस नाव जैसे हैं। जगह कम है, और दाखिला मुश्किल। कर्मयोग हर जगह के बच्चों के लिए एक पुल बना रहा है। उस पुल पर पहला कदम है ऑनलाइन टेस्ट। जो बच्चे उसमें अच्छा करते हैं, वे आगे बढ़ सकते हैं, और उन्हें छात्रवृत्ति भी मिल सकती है। आओ, वह पहला कदम साथ मिलकर रखते हैं!',
      'आज एक राजा की कहानी सुनो। एक बार जंगल में एक राजा का मुकुट खो गया। वहाँ किसी को पता नहीं था कि वह राजा है। पर उसने गाँव का टूटा कुआँ ठीक किया, लोगों की चिट्ठियाँ पढ़कर सुनाईं, और सब उसका आदर करने लगे। राजा समझ गया: मुकुट खो सकता है, पर सीखी हुई बात हमेशा साथ रहती है। इसीलिए अच्छी शिक्षा इतनी ज़रूरी है। वह हमें अच्छा इंसान बनाती है, और आदर दिलाती है। ज़्यादातर जगहों पर वह मुश्किल से मिलती है, पर कर्मयोग के साथ आज से ही शुरुआत हो सकती है। ऑनलाइन टेस्ट के लिए नाम लिखवाओ, और दिखाओ कि तुम्हें क्या-क्या आता है। तुम्हारी सीख तुमसे कोई नहीं छीन सकता!',
    ],
    bn: [
      'আগে একটা ছোট্ট গল্প শোনো। এক বিশাল বটগাছের নিচে, একটি শিশু আমাকে জিজ্ঞেস করেছিল: আচার্যজি, আকাশ নীল কেন? আমি বললাম: চলো, একসঙ্গে খুঁজে বের করি! তারপর শিশুটি একটা কঠিন প্রশ্ন করল। আমার গ্রামের কাছে কোনো ভালো স্কুল নেই। আমি কীভাবে শিখব? ভালো শিক্ষা খাবার আর জলের মতোই দরকারি। কিন্তু বেশিরভাগ জায়গায় তা আজও সহজে মেলে না। তাই আমরা, কর্মযোগের আচার্যরা, নিজেরাই শিশুদের কাছে আসি। প্রথমে আমরা এভাবেই কথা বলি। তারপর আমাদের অনলাইন পরীক্ষার জন্য নাম লেখানো যায়, আর যারা অনেক দূর যায়, তারা পড়াশোনার জন্য বৃত্তি পেতে পারে। আজ তোমার যাত্রা শুরু!',
      'আজ তোমার জন্য একটা নতুন গল্প আছে। এক ছোট্ট গ্রামে রাতে একটাই প্রদীপ জ্বলত। সেই প্রদীপের নিচে বসে গুড়িয়া নামের একটি মেয়ে পড়ত। এক পথিক জিজ্ঞেস করল: এত পড়ো কেন? গুড়িয়া বলল: এই প্রদীপ আমাকে রাস্তা দেখায়, কিন্তু ভালো শিক্ষা আমাকে গোটা পৃথিবী দেখায়! বেশিরভাগ জায়গায় ভালো স্কুল আজও অনেক দূরে, যেন দূরের পাহাড়ে একটা আলো। কর্মযোগ সেই আলো প্রতিটি শিশুর কাছে আনতে চায়। নিজের বাড়ি থেকেই অনলাইন পরীক্ষার জন্য নাম লেখানো যায়। তাতে ভালো পড়াশোনার পথ খুলে যেতে পারে। তোমার প্রদীপটা জ্বালিয়ে রেখো!',
      'আজ দুটো বীজের গল্প শোনো। একই আমগাছ থেকে দুটো বীজ পড়ল। একটা পড়ল শুকনো পাথরে। অন্যটা পড়ল নরম মাটিতে, আর রোজ জল পেল। দুটো বীজই সমান ভালো ছিল, কিন্তু গাছ হতে পারল শুধু একটা। শিশুরাও বীজের মতো। প্রতিটি শিশু একটা ভালো বীজ, আর ভালো শিক্ষা হলো তার মাটি আর জল। বেশিরভাগ জায়গায় শিশুরা সেই মাটি পায় না। তাই কর্মযোগ সব জায়গায় ভালো বীজ খুঁজে বেড়ায়। অনলাইন পরীক্ষা হলো জলের প্রথম ফোঁটা। তাতে নাম লেখাও, শান্ত মনে পরীক্ষা দাও, আর দেখো, কত উঁচু হতে পারো!',
      'আজকের গল্পটা একটা নদীর। ভালো স্কুলটা ছিল নদীর ওপারে, আর নৌকায় জায়গা ছিল মাত্র দশজনের। রোজ সকালে অনেক শিশু অপেক্ষা করত, কিন্তু যেতে পারত মাত্র কয়েকজন। তখন একটি শিশু বলল: নৌকায় জায়গা নেই তো কী হয়েছে, চলো একটা সেতু বানাই! ভালো স্কুলগুলোও ওই নৌকার মতো। জায়গা কম, আর ভর্তি হওয়া কঠিন। কর্মযোগ সব জায়গার শিশুদের জন্য একটা সেতু বানাচ্ছে। সেই সেতুর প্রথম ধাপ হলো অনলাইন পরীক্ষা। যারা তাতে ভালো করে, তারা আরও এগিয়ে যেতে পারে, আর বৃত্তিও পেতে পারে। এসো, সেই প্রথম পা একসঙ্গে ফেলি!',
      'আজ এক রাজার গল্প শোনো। একবার জঙ্গলে এক রাজার মুকুট হারিয়ে গেল। সেখানে কেউ জানত না যে তিনি রাজা। কিন্তু তিনি গ্রামের ভাঙা কুয়ো সারিয়ে দিলেন, সবাইকে চিঠি পড়ে শোনালেন, আর সবাই তাঁকে সম্মান করতে লাগল। রাজা বুঝলেন: মুকুট হারাতে পারে, কিন্তু যা শেখা হয়, তা চিরকাল সঙ্গে থাকে। তাই ভালো শিক্ষা এত দরকারি। তা আমাদের ভালো মানুষ করে, আর সম্মান এনে দেয়। বেশিরভাগ জায়গায় তা পাওয়া কঠিন, কিন্তু কর্মযোগের সঙ্গে আজই শুরু করা যায়। অনলাইন পরীক্ষার জন্য নাম লেখাও, আর দেখাও তুমি কী কী জানো। তোমার শিক্ষা কেউ কোনো দিন কেড়ে নিতে পারবে না!',
    ],
  } as Record<Lang, string[]>,
  askName: { en: "First, tell me: what's your name?", hi: 'पहले बताओ, तुम्हारा नाम क्या है?', bn: 'আগে বলো, তোমার নাম কী?' } as Record<Lang, string>,
  nameOk: (lang: Lang, name: string) => ({ en: `What a lovely name, ${name}!`, hi: `कितना सुंदर नाम है, ${name}!`, bn: `কী সুন্দর নাম, ${name}!` })[lang],
  metYou: { en: 'Lovely to meet you!', hi: 'तुमसे मिलकर बहुत अच्छा लगा!', bn: 'তোমার সঙ্গে আলাপ করে খুব ভালো লাগল!' } as Record<Lang, string>,
  askAge: { en: 'How old are you?', hi: 'तुम्हारी उम्र कितनी है?', bn: 'তোমার বয়স কত?' } as Record<Lang, string>,
  ageOk: (lang: Lang, age: string) => ({ en: `${age}! A wonderful age.`, hi: `${age} साल! बहुत बढ़िया उम्र।`, bn: `${age} বছর! দারুণ বয়স।` })[lang],
  askPlace: { en: 'And where is your home? Which town or village?', hi: 'और तुम्हारा घर कहाँ है? कौन सा शहर या गाँव?', bn: 'আর তোমার বাড়ি কোথায়? কোন শহর বা গ্রাম?' } as Record<Lang, string>,
  /** A place Mahacharya Ji knows: its name and one or two facts. */
  placeKnown: (lang: Lang, place: string, facts: string) => ({ en: `${place}! ${facts}`, hi: `${place}! ${facts}`, bn: `${place}! ${facts}` })[lang],
  /** A real place that isn't one of ours: no facts, and no promise of any. */
  placeReal: (lang: Lang, place: string) =>
    ({ en: `${place}! I found it on the map. How lovely to meet someone from there!`, hi: `${place}! नक्शे पर मिल गया। वहाँ के किसी बच्चे से मिलकर बहुत अच्छा लगा!`, bn: `${place}! মানচিত্রে পেয়ে গেলাম। ওখানকার কারও সঙ্গে আলাপ করে খুব ভালো লাগল!` })[lang],
  /** There is no place with that name (Aryan, 23 Dec 2026: "first confirm if that city exists or not"): said kindly, it may have been misheard. */
  placeNotFound: (lang: Lang, name: string) =>
    ({
      en: `Hmm, I looked for ${name}, but I can't find a place with that name. Tell me once more: which town or village is it, and which big city is it near?`,
      hi: `हम्म, मैंने ${name} ढूँढा, पर इस नाम की कोई जगह नहीं मिली। एक बार फिर बताओ: कौन सा शहर या गाँव है, और किस बड़े शहर के पास?`,
      bn: `হুম, আমি ${name} খুঁজলাম, কিন্তু এই নামের কোনো জায়গা পেলাম না। আর একবার বলো: কোন শহর বা গ্রাম, আর কোন বড় শহরের কাছে?`,
    })[lang],
  placeGiveUp: { en: "I still can't find it, so let's leave that for now.", hi: 'अब भी नहीं मिली। कोई बात नहीं, इसे अभी रहने देते हैं।', bn: 'এখনও পেলাম না। ঠিক আছে, এটা এখন থাক।' } as Record<Lang, string>,
  /** It couldn't be checked just now (no internet, the lists are down): nothing is claimed about it. */
  placeUnsure: { en: "I can't look that place up right now. I'll find out about it later.", hi: 'अभी मैं यह जगह देख नहीं पा रहा। बाद में इसके बारे में पता करूँगा।', bn: 'এখন জায়গাটা খুঁজে দেখতে পারছি না। পরে এর সম্পর্কে জেনে নেব।' } as Record<Lang, string>,
  /** Going on after the child looked away, or came back to a talk that was cut short: from the same place, not from the start. */
  carryOn: (lang: Lang, name: string | null = null) =>
    ({
      en: `${name ? `Welcome back, ${name}! ` : ''}Let's carry on from where we stopped.`,
      hi: `${name ? `फिर से स्वागत है, ${name}! ` : ''}चलो, जहाँ रुके थे, वहीं से आगे बढ़ते हैं।`,
      bn: `${name ? `আবার স্বাগত, ${name}! ` : ''}চলো, যেখানে থেমেছিলাম, সেখান থেকে এগোই।`,
    })[lang],
  /** A made-up child from the same place (Aryan, 20 Dec 2026: "for now, make up names"). */
  friend: (lang: Lang, friend: string, female: boolean, grade: string, place: string) =>
    ({
      en: `${friend}, who is in class ${grade}, also talks with us from ${place}. Do you know ${friend}?`,
      hi: `${place} से कक्षा ${grade} ${female ? 'की' : 'का'} ${friend} भी हमसे बात ${female ? 'करती' : 'करता'} है। क्या ${friend} से तुम्हारी पहचान है?`,
      bn: `${place}-এর ক্লাস ${grade}-এর ${friend}ও আমাদের সঙ্গে কথা বলে। ${friend}কে চেনো?`,
    })[lang],
  friendYes: { en: 'How wonderful! Say hello from me.', hi: 'वाह! मेरी तरफ़ से नमस्ते कहना।', bn: 'বাহ! আমার হয়ে নমস্কার জানিও।' } as Record<Lang, string>,
  friendNo: { en: 'Maybe you will be friends one day!', hi: 'शायद एक दिन तुम्हारी दोस्ती हो जाए!', bn: 'হয়তো একদিন তোমাদের বন্ধুত্ব হবে!' } as Record<Lang, string>,
  askSiblings: { en: 'How many brothers and sisters do you have?', hi: 'तुम्हारे कितने भाई-बहन हैं?', bn: 'তোমার কজন ভাইবোন আছে?' } as Record<Lang, string>,
  /** After brothers and sisters (Mahacharya Ji's call, 25 Dec 2026: talk more, answer what the child says, before the class). */
  siblingsOk: { en: 'What fun, a home full of friends!', hi: 'वाह, घर में ही दोस्तों की टोली!', bn: 'বাহ, বাড়িতেই বন্ধুর দল!' } as Record<Lang, string>,
  siblingsNone: { en: 'Then we Acharyas will be your friends too!', hi: 'तो फिर हम आचार्य भी तुम्हारे दोस्त हैं!', bn: 'তাহলে আমরা আচার্যরাও তোমার বন্ধু!' } as Record<Lang, string>,
  homeOk: { en: 'What a lovely family!', hi: 'कितना प्यारा परिवार है!', bn: 'কী সুন্দর পরিবার!' } as Record<Lang, string>,
  parentsOk: { en: 'Give them my namaste.', hi: 'उन्हें मेरा नमस्ते कहना।', bn: 'তাঁদের আমার নমস্কার জানিও।' } as Record<Lang, string>,
  /** The name of their school (Aryan, 25 Dec 2026: "you can ask school name also"). */
  askSchool: { en: 'And what is the name of your school?', hi: 'और तुम्हारे स्कूल का नाम क्या है?', bn: 'আর তোমার স্কুলের নাম কী?' } as Record<Lang, string>,
  askSchoolWays: {
    en: ['Which school do you go to?', "Tell me your school's name."],
    hi: ['तुम्हारा स्कूल कौन सा है?', 'अपने स्कूल का नाम बताओ?'],
    bn: ['তোমার স্কুল কোনটা?', 'তোমার স্কুলের নামটা বলো তো?'],
  } as Record<Lang, string[]>,
  schoolOk: (lang: Lang, school: string) =>
    ({ en: `${school}! I'll remember that.`, hi: `${school}! मैं याद रखूँगा।`, bn: `${school}! আমি মনে রাখব।` })[lang],
  /** The child doesn't go to school: no "try again", no pity. */
  schoolNone: { en: "That's all right. You can learn here, with us.", hi: 'कोई बात नहीं। यहाँ, हमारे साथ सीख सकते हैं।', bn: 'কোনো ব্যাপার না। এখানে, আমাদের সঙ্গে শেখা যায়।' } as Record<Lang, string>,
  askHome: { en: 'And who else lives at home with you?', hi: 'और घर पर तुम्हारे साथ और कौन-कौन रहता है?', bn: 'আর বাড়িতে তোমার সঙ্গে আর কে কে থাকে?' } as Record<Lang, string>,
  askMother: { en: "What is your mother's name?", hi: 'तुम्हारी माँ का नाम क्या है?', bn: 'তোমার মায়ের নাম কী?' } as Record<Lang, string>,
  askFather: { en: "And your father's name?", hi: 'और पिताजी का नाम?', bn: 'আর বাবার নাম?' } as Record<Lang, string>,
  askLikes: { en: 'What do you like doing most of all?', hi: 'तुम्हें सबसे ज़्यादा क्या करना अच्छा लगता है?', bn: 'তোমার সবচেয়ে বেশি কী করতে ভালো লাগে?' } as Record<Lang, string>,
  likesOk: { en: 'That sounds lovely!', hi: 'यह तो बहुत अच्छा है!', bn: 'বাহ, খুব সুন্দর!' } as Record<Lang, string>,
  /** The summary at the end of the opening: what was noted (Mahacharya Ji: "this is your name, your age, where you live…"). */
  /**
   * Other ways to ask the opening's questions (Mahacharya Ji, 21 Dec 2026: the flow "is the same
   * for everyone"). The runner picks one of the line above and these, at random per child.
   */
  askNameWays: {
    en: ['Tell me, what should I call you?', "Let's start with your name. What is it?"],
    hi: ['सबसे पहले, अपना नाम बताओ?', 'तुम्हें किस नाम से बुलाऊँ?'],
    bn: ['তোমাকে কী নামে ডাকব?', 'প্রথমে তোমার নামটা বলো তো?'],
  } as Record<Lang, string[]>,
  askAgeWays: {
    en: ['And how old are you now?', 'Tell me, how many years old are you?'],
    hi: ['तुम्हारी उम्र कितने साल है?', 'अच्छा, तुम्हारी उम्र क्या है?'],
    bn: ['তোমার বয়স কত বছর?', 'আচ্ছা, তুমি কত বছরের?'],
  } as Record<Lang, string[]>,
  askPlaceWays: {
    en: ['Where do you live? Which town or village?', 'Which town or village is your home in?'],
    hi: ['तुम्हारा घर किस शहर या गाँव में है?', 'और घर कहाँ है तुम्हारा? किस शहर या गाँव में?'],
    bn: ['তুমি কোথায় থাকো? কোন শহর বা গ্রামে?', 'তোমাদের বাড়ি কোন শহরে বা গ্রামে?'],
  } as Record<Lang, string[]>,
  askSiblingsWays: {
    en: ['Do you have any brothers or sisters? How many?', 'Tell me about your brothers and sisters. How many are there?'],
    hi: ['क्या तुम्हारे भाई-बहन हैं? कितने?', 'तुम्हारे कितने भाई और कितनी बहनें हैं?'],
    bn: ['তোমার কি ভাইবোন আছে? কজন?', 'তোমার কজন ভাই আর কজন বোন?'],
  } as Record<Lang, string[]>,
  askHomeWays: {
    en: ['Who else lives in your home?', 'And at home, who lives with you?'],
    hi: ['तुम्हारे घर में और कौन-कौन है?', 'घर पर साथ में और कौन रहता है?'],
    bn: ['তোমাদের বাড়িতে আর কে কে আছে?', 'বাড়িতে তোমার সঙ্গে আর কে থাকে?'],
  } as Record<Lang, string[]>,
  askMotherWays: {
    en: ["Tell me your mother's name.", "What is your mum's name?"],
    hi: ['माँ का नाम क्या है?', 'अपनी माँ का नाम बताओ?'],
    bn: ['মায়ের নাম কী?', 'তোমার মায়ের নামটা বলো তো?'],
  } as Record<Lang, string[]>,
  askFatherWays: {
    en: ["And what is your father's name?", "And your papa's name?"],
    hi: ['और तुम्हारे पिताजी का नाम क्या है?', 'और पापा का नाम?'],
    bn: ['আর তোমার বাবার নাম কী?', 'আর বাবার নামটা?'],
  } as Record<Lang, string[]>,
  askLikesWays: {
    en: ['What do you love to do most?', 'What is your favourite thing to do?'],
    hi: ['तुम्हें क्या करना सबसे अच्छा लगता है?', 'खाली समय में तुम्हें क्या करना पसंद है?'],
    bn: ['তোমার কী করতে সবচেয়ে ভালো লাগে?', 'অবসরে তুমি কী করতে ভালোবাসো?'],
  } as Record<Lang, string[]>,
  /** The details as short phrases, in this order ("your name is Riya", "you are 9 years old"…); only the ones known. */
  facts(lang: Lang, p: Facts): string[] {
    const n = (x: number) => num(x, lang)
    const parts: string[] = []
    const b = p.brothers ?? null, s = p.sisters ?? null, sib = p.siblings ?? null
    if (lang === 'en') {
      if (p.name) parts.push(`your name is ${p.name}`)
      if (p.age != null) parts.push(`you are ${n(p.age)} years old`)
      if (p.place) parts.push(`you live in ${p.place}`)
      if (p.school) parts.push(`your school is ${p.school}`)
      if (b !== null && s !== null) {
        if (b + s === 0) parts.push('you have no brothers or sisters')
        else parts.push(`you have ${[b ? `${n(b)} ${b === 1 ? 'brother' : 'brothers'}` : '', s ? `${n(s)} ${s === 1 ? 'sister' : 'sisters'}` : ''].filter(Boolean).join(' and ')}`)
      } else if (sib !== null) parts.push(sib ? `you have ${n(sib)} brothers and sisters` : 'you have no brothers or sisters')
      if (p.home) parts.push(`at home there is ${p.home}`)
      if (p.mother && p.father) parts.push(`your mother is ${p.mother} and your father is ${p.father}`)
      else if (p.mother) parts.push(`your mother is ${p.mother}`)
      else if (p.father) parts.push(`your father is ${p.father}`)
      if (p.likes) parts.push(`you like ${p.likes}`)
      return parts
    }
    if (lang === 'hi') {
      if (p.name) parts.push(`तुम्हारा नाम ${p.name} है`)
      if (p.age != null) parts.push(`उम्र ${n(p.age)} साल`)
      if (p.place) parts.push(`घर ${p.place} में`)
      if (p.school) parts.push(`स्कूल का नाम ${p.school}`)
      if (b !== null && s !== null) {
        if (b + s === 0) parts.push('कोई भाई-बहन नहीं')
        else parts.push([b ? `${n(b)} भाई` : '', s ? `${n(s)} ${s === 1 ? 'बहन' : 'बहनें'}` : ''].filter(Boolean).join(' और '))
      } else if (sib !== null) parts.push(sib ? `${n(sib)} भाई-बहन` : 'कोई भाई-बहन नहीं')
      if (p.home) parts.push(`घर पर ${p.home}`)
      if (p.mother) parts.push(`माँ का नाम ${p.mother}`)
      if (p.father) parts.push(`पिताजी का नाम ${p.father}`)
      if (p.likes) parts.push(`तुम्हें अच्छा लगता है: ${p.likes}`)
      return parts
    }
    if (p.name) parts.push(`তোমার নাম ${p.name}`)
    if (p.age != null) parts.push(`বয়স ${n(p.age)} বছর`)
    if (p.place) parts.push(`বাড়ি ${p.place}-তে`)
    if (p.school) parts.push(`স্কুলের নাম ${p.school}`)
    if (b !== null && s !== null) {
      if (b + s === 0) parts.push('কোনো ভাইবোন নেই')
      else parts.push([b ? `${n(b)} ভাই` : '', s ? `${n(s)} বোন` : ''].filter(Boolean).join(' আর '))
    } else if (sib !== null) parts.push(sib ? `${n(sib)} ভাইবোন` : 'কোনো ভাইবোন নেই')
    if (p.home) parts.push(`বাড়িতে আছে ${p.home}`)
    if (p.mother) parts.push(`মায়ের নাম ${p.mother}`)
    if (p.father) parts.push(`বাবার নাম ${p.father}`)
    if (p.likes) parts.push(`তোমার ভালো লাগে: ${p.likes}`)
    return parts
  },
  /** A list in each language's way ("a, b and c"). */
  list(lang: Lang, parts: string[]) {
    const and = { en: ' and ', hi: ', और ', bn: ', আর ' }[lang]
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')}${and}${parts.at(-1)}` : parts[0] ?? ''
  },
  /** The summary at the end of the opening: what was noted (Mahacharya Ji: "this is your name, your age, where you live…"). */
  summary(lang: Lang, p: Facts) {
    const parts = AGENT.facts(lang, p)
    if (!parts.length) return { en: "Let's begin!", hi: 'चलो, शुरू करते हैं!', bn: 'চলো, শুরু করি!' }[lang]
    const list = AGENT.list(lang, parts)
    return { en: `So: ${list}. I've noted it all down!`, hi: `तो: ${list}। मैंने सब याद रख लिया!`, bn: `তাহলে: ${list}। সব মনে রাখলাম!` }[lang]
  },
  /** A correction taken in (Mahacharya Ji, 21 Dec 2026: "I said two brothers, but I also have a sister"). */
  noted(lang: Lang, p: Facts) {
    const list = AGENT.list(lang, AGENT.facts(lang, p))
    return { en: `Oh, I see: ${list}. Got it!`, hi: `अच्छा, तो ${list}। ठीक है, लिख लिया!`, bn: `আচ্ছা, তাহলে ${list}। ঠিক আছে, লিখে নিলাম!` }[lang]
  },
  /** An answer that didn't answer the question: said kindly, then the question again. */
  notCaught: { en: "Sorry, I didn't quite catch that.", hi: 'माफ़ करना, मैं ठीक से समझ नहीं पाया।', bn: 'দুঃখিত, ঠিক বুঝতে পারলাম না।' } as Record<Lang, string>,
  /** A child met before: by name, with one or two things they said last time (Mahacharya Ji, 21 Dec 2026: "next time it should say: last time you told me…"). */
  welcomeKnown(lang: Lang, name: string, p: Facts) {
    const parts = AGENT.facts(lang, p)
    if (!parts.length) return AGENT.welcomeName(lang, name)
    const list = AGENT.list(lang, parts)
    return {
      en: `Welcome back, ${name}! Last time you told me: ${list}. Your journey goes on.`,
      hi: `फिर से स्वागत है, ${name}! पिछली बार तुमने बताया था: ${list}। तुम्हारा सफ़र आगे बढ़ता है।`,
      bn: `আবার স্বাগত, ${name}! গতবার তুমি বলেছিলে: ${list}। তোমার যাত্রা এগিয়ে চলেছে।`,
    }[lang]
  },
  /**
   * Life questions, one now and then during a talk or a test (Mahacharya Ji, 20 Dec 2026:
   * "as part of the testing process also we will keep gathering more information"). Each
   * Acharya asks from their own world; the child's answer is kept, never marked, never timed.
   */
  life: {
    gk: [
      { k: 'dream', en: 'Tell me, what would you like to become when you grow up?', hi: 'बताओ, आगे चलकर तुम्हारा क्या बनने का सपना है?', bn: 'বলো তো, বড় হয়ে তুমি কী হতে চাও?' },
      { k: 'friends', en: 'Who is your best friend, and what do you do together?', hi: 'तुम्हारा सबसे पक्का दोस्त कौन है, और साथ में तुम्हें क्या करना अच्छा लगता है?', bn: 'তোমার সবচেয়ে প্রিয় বন্ধু কে, আর তোমরা একসঙ্গে কী করো?' },
    ],
    maths: [
      { k: 'shop', en: 'Do you ever go to the shop? What do you buy there?', hi: 'क्या कभी दुकान जाना होता है? वहाँ से क्या-क्या लाना होता है?', bn: 'তুমি কি কখনো দোকানে যাও? সেখান থেকে কী আনো?' },
      { k: 'class', en: 'Which class do you like best at school?', hi: 'स्कूल में कौन-सी क्लास तुम्हें सबसे अच्छी लगती है?', bn: 'স্কুলে কোন ক্লাস তোমার সবচেয়ে ভালো লাগে?' },
    ],
    physics: [
      { k: 'play', en: 'What games do you like to play outside?', hi: 'बाहर कौन-से खेल खेलना तुम्हें अच्छा लगता है?', bn: 'বাইরে কোন খেলা খেলতে তোমার ভালো লাগে?' },
      { k: 'make', en: 'Have you ever made something with your own hands? What was it?', hi: 'क्या तुमने कभी अपने हाथों से कुछ बनाया है? क्या था वह?', bn: 'তুমি কি কখনো নিজের হাতে কিছু বানিয়েছ? সেটা কী ছিল?' },
    ],
    chemistry: [
      { k: 'food', en: 'What is your favourite food at home?', hi: 'घर का कौन-सा खाना तुम्हें सबसे ज़्यादा पसंद है?', bn: 'বাড়ির কোন খাবার তোমার সবচেয়ে প্রিয়?' },
      { k: 'cook', en: 'Who cooks at your home? Do you help sometimes?', hi: 'तुम्हारे घर में खाना कौन बनाता है? क्या तुम्हें भी कभी मदद करने का मौका मिलता है?', bn: 'তোমাদের বাড়িতে কে রান্না করে? তুমি কি কখনো সাহায্য করো?' },
    ],
    biology: [
      { k: 'animals', en: 'Are there any animals or plants at your home?', hi: 'क्या तुम्हारे घर पर कोई जानवर या पौधे हैं?', bn: 'তোমাদের বাড়িতে কি কোনো পশুপাখি বা গাছ আছে?' },
      { k: 'outside', en: 'What do you see on your way to school?', hi: 'स्कूल के रास्ते में तुम्हें क्या-क्या दिखता है?', bn: 'স্কুলে যাওয়ার পথে তুমি কী কী দেখো?' },
    ],
  } as Record<SubjectId, { k: string; en: string; hi: string; bn: string }[]>,
  /**
   * What Mahacharya Ji asks a child who comes back, a few new ones each visit (his call, 25 Dec 2026: a
   * child who had signed in before was taken to "which class?" at once; talk more first). `ok` is what he
   * says to the answer. The answer is kept in the profile (`more`, by `k`); a key shared with `life`
   * is asked once, by whoever comes first. New children are asked `dream` in the opening.
   */
  visit: [
    { k: 'dream', en: 'What would you like to become when you grow up?', hi: 'आगे चलकर तुम्हारा क्या बनने का सपना है?', bn: 'বড় হয়ে তুমি কী হতে চাও?', ok: { en: 'What a beautiful dream! Every big dream begins with learning.', hi: 'कितना सुंदर सपना है! हर बड़ा सपना सीखने से शुरू होता है।', bn: 'কী সুন্দর স্বপ্ন! প্রতিটি বড় স্বপ্ন শেখা থেকেই শুরু হয়।' } },
    { k: 'friends', en: 'Who is your best friend, and what do you do together?', hi: 'तुम्हारा सबसे पक्का दोस्त कौन है, और साथ में तुम्हें क्या करना अच्छा लगता है?', bn: 'তোমার সবচেয়ে প্রিয় বন্ধু কে, আর তোমরা একসঙ্গে কী করো?', ok: { en: 'A good friend is a treasure!', hi: 'अच्छा दोस्त एक खज़ाना होता है!', bn: 'ভালো বন্ধু এক অমূল্য রত্ন!' } },
    { k: 'class', en: 'Which class do you like best at school?', hi: 'स्कूल में कौन-सी क्लास तुम्हें सबसे अच्छी लगती है?', bn: 'স্কুলে কোন ক্লাস তোমার সবচেয়ে ভালো লাগে?', ok: { en: 'When we enjoy something, we learn it quickly!', hi: 'जो अच्छा लगता है, वह जल्दी सीख में आता है!', bn: 'যা ভালো লাগে, তা তাড়াতাড়ি শেখা যায়!' } },
    { k: 'teacher', en: 'Which teacher do you like the most, and why?', hi: 'तुम्हें कौन-से शिक्षक सबसे अच्छे लगते हैं, और क्यों?', bn: 'কোন শিক্ষককে তোমার সবচেয়ে ভালো লাগে, আর কেন?', ok: { en: 'A good teacher lights a lamp in us. Thank them from me too.', hi: 'अच्छे शिक्षक हमारे अंदर एक दीया जलाते हैं। मेरी तरफ़ से भी उन्हें धन्यवाद कहना।', bn: 'ভালো শিক্ষক আমাদের মনে একটা প্রদীপ জ্বালান। আমার হয়েও তাঁকে ধন্যবাদ দিও।' } },
    { k: 'play', en: 'Which game do you never get tired of playing?', hi: 'कौन-सा खेल खेलते हुए तुम्हारा मन कभी नहीं भरता?', bn: 'কোন খেলা খেলতে তোমার কখনো ক্লান্তি আসে না?', ok: { en: 'Playing keeps the body strong and the mind fresh!', hi: 'खेलने से शरीर मज़बूत और मन ताज़ा रहता है!', bn: 'খেললে শরীর শক্ত থাকে আর মন তাজা থাকে!' } },
    { k: 'tale', en: 'Which story or book do you like the most?', hi: 'तुम्हें कौन-सी कहानी या किताब सबसे ज़्यादा पसंद है?', bn: 'কোন গল্প বা বই তোমার সবচেয়ে প্রিয়?', ok: { en: 'Stories take us to faraway places without a ticket!', hi: 'कहानियाँ हमें बिना टिकट के दूर-दूर तक घुमा लाती हैं!', bn: 'গল্প আমাদের বিনা টিকিটে দূর দেশে নিয়ে যায়!' } },
    { k: 'festival', en: 'Which festival do you like the most, and what do you do that day?', hi: 'तुम्हें कौन-सा त्योहार सबसे अच्छा लगता है, और उस दिन तुम्हारे घर में क्या-क्या होता है?', bn: 'কোন উৎসব তোমার সবচেয়ে ভালো লাগে, আর সেদিন তোমরা কী কী করো?', ok: { en: 'How lovely! Festivals bring everyone together.', hi: 'कितना अच्छा! त्योहार सबको साथ ले आते हैं।', bn: 'কী সুন্দর! উৎসব সবাইকে কাছে আনে।' } },
    { k: 'help', en: 'How do you help at home?', hi: 'घर के कौन-से काम में हाथ बँटाना तुम्हें अच्छा लगता है?', bn: 'বাড়ির কাজে তুমি কীভাবে সাহায্য করো?', ok: { en: 'Good work, done with a good heart. That is Karmyog!', hi: 'अच्छे मन से किया अच्छा काम। यही तो कर्मयोग है!', bn: 'ভালো মনে করা ভালো কাজ। এটাই তো কর্মযোগ!' } },
    { k: 'proud', en: 'What have you done that made you feel proud?', hi: 'ऐसा कौन-सा काम है, जिसे करके तुम्हें खुद पर गर्व हुआ?', bn: 'এমন কোন কাজ আছে, যা করে তোমার নিজের ওপর গর্ব হয়েছে?', ok: { en: 'Wonderful! I am proud of you too.', hi: 'शाबाश! मुझे भी तुम पर गर्व है।', bn: 'শাবাশ! আমিও তোমাকে নিয়ে গর্বিত।' } },
    { k: 'learn', en: 'What new thing would you like to learn this year?', hi: 'इस साल तुम्हें कौन-सी नई चीज़ सीखनी है?', bn: 'এ বছর তুমি নতুন কী শিখতে চাও?', ok: { en: 'Lovely! A little practice every day, and it can be yours.', hi: 'बहुत बढ़िया! रोज़ थोड़ा-थोड़ा अभ्यास, और वह तुम्हें आ सकता है।', bn: 'দারুণ! রোজ একটু একটু অভ্যাস, আর সেটা তোমার হতে পারে।' } },
    { k: 'travel', en: 'If you could go anywhere in the world, where would you go?', hi: 'अगर दुनिया में कहीं भी जा सकें, तो तुम्हारा मन कहाँ जाने का करेगा?', bn: 'পৃথিবীর যেকোনো জায়গায় যেতে পারলে তুমি কোথায় যেতে?', ok: { en: 'What a journey that would be!', hi: 'कितना मज़ेदार सफ़र होगा वह!', bn: 'কী দারুণ যাত্রা হবে সেটা!' } },
    { k: 'song', en: 'Which song do you love to sing or listen to?', hi: 'तुम्हें कौन-सा गाना गाना या सुनना अच्छा लगता है?', bn: 'কোন গান গাইতে বা শুনতে তোমার ভালো লাগে?', ok: { en: 'Music makes every day brighter!', hi: 'संगीत से हर दिन रोशन हो जाता है!', bn: 'গানে প্রতিটি দিন আলো হয়ে ওঠে!' } },
    { k: 'talkto', en: 'Who do you like talking to the most at home?', hi: 'घर में तुम्हें किससे बात करना सबसे अच्छा लगता है?', bn: 'বাড়িতে কার সঙ্গে কথা বলতে তোমার সবচেয়ে ভালো লাগে?', ok: { en: 'How lucky you both are!', hi: 'कितनी अच्छी बात है!', bn: 'কী ভালো কথা!' } },
    { k: 'wonder', en: 'What do you wonder about the most?', hi: 'किस चीज़ के बारे में सोचकर तुम्हें सबसे ज़्यादा हैरानी होती है?', bn: 'কোন জিনিসের কথা ভেবে তুমি সবচেয়ে বেশি অবাক হও?', ok: { en: 'Never stop wondering. Questions open doors!', hi: 'ऐसे ही सोचते रहना। सवाल नए दरवाज़े खोलते हैं!', bn: 'এভাবেই ভাবতে থেকো। প্রশ্ন নতুন দরজা খুলে দেয়!' } },
  ] as { k: string; en: string; hi: string; bn: string; ok: Record<Lang, string> }[],
  /** Before the first of them, after the last, and when the child would rather not say. */
  visitLead: { en: 'Now, let me get to know you a little more.', hi: 'अब मुझे अपने बारे में थोड़ा और बताओ।', bn: 'এবার তোমার কথা আর একটু জানি।' } as Record<Lang, string>,
  visitDone: { en: 'Thank you for telling me!', hi: 'यह सब बताने के लिए धन्यवाद!', bn: 'আমাকে এসব বলার জন্য ধন্যবাদ!' } as Record<Lang, string>,
  visitPass: { en: "That's fine, tell me another day.", hi: 'कोई बात नहीं, फिर कभी बताना।', bn: 'ঠিক আছে, অন্য কোনো দিন বোলো।' } as Record<Lang, string>,
  /** Before a life question: it is not part of the test. */
  lifeLead: { en: "Before the next question, tell me something about you. This one isn't marked.", hi: 'अगले सवाल से पहले, अपने बारे में कुछ बताओ। इसके नंबर नहीं हैं।', bn: 'পরের প্রশ্নের আগে, তোমার কথা একটু বলো। এর কোনো নম্বর নেই।' } as Record<Lang, string>,
  lifeThanks: { en: 'Thank you for telling me! Now, the next question.', hi: 'बताने के लिए धन्यवाद! अब अगला सवाल।', bn: 'বলার জন্য ধন্যবাদ! এবার পরের প্রশ্ন।' } as Record<Lang, string>,
  /** A child Mahacharya Ji has met before: by name, no questions. */
  welcomeName: (lang: Lang, name: string) =>
    ({ en: `Welcome back, ${name}! Your journey goes on.`, hi: `फिर से स्वागत है, ${name}! तुम्हारा सफ़र आगे बढ़ता है।`, bn: `আবার স্বাগত, ${name}! তোমার যাত্রা এগিয়ে চলেছে।` })[lang],

  // ---- the test: Mahacharya Ji opens and closes it; each question is asked by its own subject's Acharya.
  testHello: { en: "Namaste! I'm Mahacharya. Welcome to your test.", hi: 'नमस्ते! मैं महाचार्य हूँ। तुम्हारी परीक्षा में स्वागत है।', bn: 'নমস্কার! আমি মহাচার্য। তোমার পরীক্ষায় স্বাগত।' } as Record<Lang, string>,
  testBrief: (lang: Lang, n: string) =>
    ({
      en: `${n} questions, from all five Acharyas. Answer each one as quickly as you can: your clock runs only while it's your turn. I'll tell you how you did at the end. Grown-ups, please let the child answer alone. Let's begin!`,
      hi: `पाँचों आचार्य मिलकर ${n} सवाल पूछेंगे। हर सवाल का जवाब जल्दी से देना: घड़ी सिर्फ़ तुम्हारी बारी में चलती है। कैसा रहा, यह आख़िर में बताऊँगा। बड़ों से निवेदन है, बच्चे को खुद जवाब देने दें। चलो, शुरू करते हैं!`,
      bn: `পাঁচজন আচার্য মিলে ${n}টা প্রশ্ন করবেন। যত তাড়াতাড়ি পারো উত্তর দিও: ঘড়ি চলে শুধু তোমার পালায়। কেমন হলো, শেষে বলব। বড়রা, অনুগ্রহ করে শিশুকে নিজে উত্তর দিতে দিন। চলো, শুরু করি!`,
    })[lang],
  timeUpQ: { en: "Time's up for this one.", hi: 'इस सवाल का समय पूरा हुआ।', bn: 'এই প্রশ্নের সময় শেষ।' } as Record<Lang, string>,
  testOver: (lang: Lang, right: string, n: string, outOfTime: boolean) =>
    ({
      en: `${outOfTime ? "Time's up! " : ''}That's the end of your test. You got ${right} of ${n} right. Here is how you did.`,
      hi: `${outOfTime ? 'समय पूरा हुआ! ' : ''}तुम्हारी परीक्षा पूरी हुई। ${n} में से ${right} जवाब सही रहे। देखो, कैसा रहा।`,
      bn: `${outOfTime ? 'সময় শেষ! ' : ''}তোমার পরীক্ষা শেষ। ${n}টার মধ্যে ${right}টা ঠিক হয়েছে। দেখো, কেমন হলো।`,
    })[lang],

}
