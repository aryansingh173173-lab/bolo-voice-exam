import type { Grade, Question, QuestionTalk, Tri } from './types'
import { num } from '../lib/i18n'

/**
 * Maths is generated, so every quiz has fresh numbers (siblings and
 * classmates won't get identical questions). Each grade has more generators
 * than a quiz needs; a quiz draws distinct ones.
 */

/** Where the numbers come from: Math.random, or a test paper's own seeded generator (content/quiz.ts). */
let rand: () => number = Math.random
const r = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1))
const pickOne = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)]
const B = (n: number) => num(n, 'bn')
const t = (en: string, hi: string, bn: string): Tri => ({ en, hi, bn })

let seq = 0
const nq = (answer: number, prompt: Tri, explain?: Tri, talk?: QuestionTalk): Question => ({ id: `maths-${++seq}`, kind: 'number', prompt, answer, explain, ...(talk ? { talk } : {}) })
/** How Tapan Acharya talks about a sum (see QuestionTalk): `ask` optional, each part a Tri from t(). */
const talk = (right: Tri, clue: Tri, follow: Tri, topic: Tri, ask?: Tri): QuestionTalk => ({ ...(ask ? { ask } : {}), right, clue, follow, topic })
const pickBigger = (a: number, b: number, prompt: Tri, tk?: QuestionTalk): Question => {
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return {
    id: `maths-${++seq}`,
    kind: 'mcq',
    prompt,
    listed: true,
    answer: 0,
    choices: [hi, lo].map((n) => ({ text: t(String(n), String(n), B(n)), alt: [] })),
    ...(tk ? { talk: tk } : {}),
  }
}

type Gen = () => Question

// Class 2 adds a one-digit number (tamarind seeds), class 3 a two-digit one, class 4 hundreds.
const add = (a: number, b: number) => {
  const s = a + b
  const seeds = b < 10, big = b >= 100
  return nq(s, t(`What is ${a} plus ${b}?`, `${a} में ${b} जोड़ें तो कितना होगा?`, `${B(a)}-এর সঙ্গে ${B(b)} যোগ করলে কত হয়?`),
    t(`${a} plus ${b} is ${a + b}.`, `${a} जमा ${b} बराबर ${a + b}।`, `${B(a)} যোগ ${B(b)} সমান ${B(a + b)}।`),
    talk(
      seeds ? t(`Yes, ${s} seeds! Well counted.`, `हाँ, ${s} बीज! बढ़िया गिना।`, `হ্যাঁ, ${B(s)}টা বিচি! দারুণ গুনেছ।`)
        : t(`Yes, ${s}! Well added.`, `हाँ, ${s}! बढ़िया जोड़ा।`, `হ্যাঁ, ${B(s)}! চমৎকার যোগ করেছ।`),
      seeds ? t(`Start from ${a} and count on ${b} more seeds on your fingers, one by one. Which number do you stop at?`,
        `${a} से शुरू करो और उँगलियों पर एक-एक करके ${b} बीज और गिनो। आख़िर में कौन सी संख्या आई?`,
        `${B(a)} থেকে শুরু করে আঙুলে একে একে আরও ${B(b)}টা বিচি গোনো। শেষে কোন সংখ্যায় থামলে?`)
        : big ? t(`Add ${a} and ${b} like counting rupee notes: hundreds first, then tens, then ones. What do you get?`,
          `${a} और ${b} को रुपये के नोटों की तरह जोड़ो: पहले सैकड़े, फिर दहाई, फिर इकाई। कितना हुआ?`,
          `${B(a)} আর ${B(b)} টাকার নোটের মতো যোগ করো: আগে শতক, তারপর দশক, তারপর একক। কত হলো?`)
        : t(`Break ${b} into tens and ones. Add the tens to ${a} first, then the ones. What do you get?`,
          `${b} को दहाई और इकाई में तोड़ो। पहले दहाइयाँ ${a} में जोड़ो, फिर इकाइयाँ। कितना हुआ?`,
          `${B(b)}-কে দশক আর এককে ভাঙো। আগে দশকগুলো ${B(a)}-এর সঙ্গে যোগ করো, তারপর এককগুলো। কত হলো?`),
      seeds ? t('Did you count on your fingers, or in your head?', 'तुमने उँगलियों पर गिना या मन में?', 'আঙুলে গুনলে, না মনে মনে?')
        : big ? t('Where at the market would you add big numbers like these?', 'बाज़ार में इतनी बड़ी संख्याएँ कहाँ जोड़नी पड़ती हैं?', 'বাজারে এত বড় সংখ্যা কোথায় যোগ করতে হয়?')
        : t('Did you add the tens first, or the ones?', 'तुमने पहले दहाई जोड़ी या इकाई?', 'তুমি আগে দশক যোগ করলে, না একক?'),
      big ? t('adding big numbers', 'बड़ी संख्याएँ जोड़ना', 'বড় সংখ্যার যোগ') : t('adding two numbers', 'दो संख्याएँ जोड़ना', 'দুটো সংখ্যা যোগ'),
      seeds ? t(`I put ${a} tamarind seeds on the table, then ${b} more. How many seeds now?`,
        `मैं मेज़ पर ${a} इमली के बीज रखता हूँ, फिर ${b} और। अब कितने बीज हुए?`,
        `টেবিলে ${B(a)}টা তেঁতুলের বিচি রাখলাম, তারপর আরও ${B(b)}টা। সব মিলিয়ে কত হলো?`) : undefined))
}
// Class 2 takes away a one-digit number (seeds again), class 3 a two-digit one.
const sub = (a: number, b: number) => {
  const d = a - b
  const seeds = b < 10
  return nq(a - b, t(`What is ${a} minus ${b}?`, `${a} में से ${b} घटाएँ तो कितना बचेगा?`, `${B(a)} থেকে ${B(b)} বাদ দিলে কত থাকে?`),
    t(`${a} minus ${b} is ${a - b}.`, `${a} घटा ${b} बराबर ${a - b}।`, `${B(a)} বিয়োগ ${B(b)} সমান ${B(a - b)}।`),
    talk(
      seeds ? t(`Yes, ${d} seeds left with me!`, `हाँ, मेरे पास ${d} बीज बचे!`, `হ্যাঁ, আমার কাছে ${B(d)}টা বিচি রইল!`)
        : t(`Yes, ${d}! Neatly taken away.`, `हाँ, ${d}! बढ़िया घटाया।`, `হ্যাঁ, ${B(d)}! সুন্দর বিয়োগ করেছ।`),
      seeds ? t(`Start at ${a} and count back ${b} steps, one finger for each step. Which number do you stop at?`,
        `${a} से शुरू करो और हर कदम पर एक उँगली मोड़कर ${b} कदम पीछे गिनो। आख़िर में कौन सी संख्या आई?`,
        `${B(a)} থেকে শুরু করে ${B(b)} পা পিছনে গোনো, প্রতি পায়ে একটা আঙুল। শেষে কোন সংখ্যায় থামলে?`)
        // When the number taken away equals what is left (60 − 30), it isn't named.
        : b !== d ? t(`Take ${b} away in two steps: first its tens from ${a}, then its ones. What is left?`,
          `${b} को दो बार में घटाओ: पहले ${a} में से उसकी दहाइयाँ, फिर इकाइयाँ। कितना बचा?`,
          `${B(b)}-কে দুবারে বাদ দাও: আগে ${B(a)} থেকে দশকগুলো, তারপর এককগুলো। কত থাকল?`)
        : t(`Take it away in two steps: first the tens from ${a}, then the ones. What is left?`,
          `दो बार में घटाओ: पहले ${a} में से दहाइयाँ, फिर इकाइयाँ। कितना बचा?`,
          `দুবারে বাদ দাও: আগে ${B(a)} থেকে দশকগুলো, তারপর এককগুলো। কত থাকল?`),
      seeds ? t('Did you count back on your fingers, or in your head?', 'तुमने उँगलियों पर उल्टा गिना या मन में?', 'আঙুলে উল্টো গুনলে, না মনে মনে?')
        : t('Which was harder for you, the tens or the ones?', 'तुम्हें क्या ज़्यादा मुश्किल लगा, दहाई या इकाई?', 'তোমার কোনটা বেশি কঠিন লাগল, দশক না একক?'),
      t('taking away', 'घटाना', 'বিয়োগ করা'),
      seeds ? t(`I have ${a} tamarind seeds and give ${b} to a friend. How many are left with me?`,
        `मेरे पास ${a} इमली के बीज हैं। ${b} मैं दोस्त को दे देता हूँ। मेरे पास कितने बचे?`,
        `আমার কাছে ${B(a)}টা তেঁতুলের বিচি। ${B(b)}টা বন্ধুকে দিয়ে দিলাম। আমার কাছে আর কত রইল?`) : undefined))
}
// Class 3 is the times tables; classes 4–5 multiply a two-digit number (by 5, 11 and 25 in class 5).
const mul = (a: number, b: number) => {
  const p = a * b
  const tables = a <= 10
  return nq(a * b, t(`What is ${a} times ${b}?`, `${a} गुणा ${b} कितना होता है?`, `${B(a)} গুণ ${B(b)} কত?`),
    t(`${a} times ${b} is ${a * b}.`, `${a} गुणा ${b} बराबर ${a * b}।`, `${B(a)} গুণ ${B(b)} সমান ${B(a * b)}।`),
    talk(
      tables ? t(`Yes, ${p}! You know your tables.`, `हाँ, ${p}! तुम्हें तो पहाड़ा आता है।`, `হ্যাঁ, ${B(p)}! নামতা তো তোমার জানা।`)
        : t(`Yes, ${p}! A big one, and you got it.`, `हाँ, ${p}! इतना बड़ा गुणा, शाबाश!`, `হ্যাঁ, ${B(p)}! এত বড় গুণ, শাবাশ!`),
      tables ? t(`Make ${b} little piles of ${a} tamarind seeds each. Now count all the seeds, in ${a}s.`,
        `${a}-${a} इमली के बीजों की ${b} ढेरियाँ बनाओ। अब सारे बीज ${a}-${a} करके गिनो।`,
        `${B(a)}টা করে তেঁতুলের বিচির ${B(b)}টা ছোট গাদা বানাও। এবার ${B(a)} করে সব বিচি গোনো।`)
        : b === 5 ? t(`Five is half of ten. Find ${a} times ten, then take half of it. What do you get?`,
          `5 तो 10 का आधा है। पहले ${a} गुणा 10 करो, फिर उसका आधा लो। कितना हुआ?`,
          `৫ হলো ১০-এর অর্ধেক। আগে ${B(a)} গুণ ১০ করো, তারপর তার অর্ধেক নাও। কত হলো?`)
        : b === 11 ? t(`Eleven is ten and one more. Find ${a} times ten, then add one more ${a}. What do you get?`,
          `11 मतलब 10 और 1। पहले ${a} गुणा 10 करो, फिर उसमें एक ${a} और जोड़ो। कितना हुआ?`,
          `১১ মানে ১০ আর ১। আগে ${B(a)} গুণ ১০ করো, তারপর আরও একটা ${B(a)} যোগ করো। কত হলো?`)
        : b === 25 ? t(`Four 25s make 100. Find ${a} times 100, then take a quarter of it. What do you get?`,
          `चार पच्चीस मिलकर 100 बनते हैं। पहले ${a} गुणा 100 करो, फिर उसका एक-चौथाई लो। कितना हुआ?`,
          `চারটে ২৫ মিলে ১০০। আগে ${B(a)} গুণ ১০০ করো, তারপর তার এক-চতুর্থাংশ নাও। কত হলো?`)
        : t(`Break ${a} into tens and ones. Multiply each part by ${b}, then add the two. What do you get?`,
          `${a} को दहाई और इकाई में तोड़ो। दोनों को ${b} से गुणा करके जोड़ो। कितना हुआ?`,
          `${B(a)}-কে দশক আর এককে ভাঙো। দুটোকেই ${B(b)} দিয়ে গুণ করে যোগ করো। কত হলো?`),
      tables ? t('Which times table do you find easiest?', 'तुम्हें कौन सा पहाड़ा सबसे आसान लगता है?', 'কোন নামতাটা তোমার সবচেয়ে সহজ লাগে?')
        : t('How did you break it up?', 'तुमने इसे कैसे तोड़कर किया?', 'তুমি এটা কীভাবে ভেঙে করলে?'),
      tables ? t('times tables', 'पहाड़े', 'নামতা') : t('multiplying bigger numbers', 'बड़ी संख्याओं का गुणा', 'বড় সংখ্যার গুণ')))
}
const div = (a: number, b: number) => {
  const q = a / b
  return nq(a / b, t(`What is ${a} divided by ${b}?`, `${a} को ${b} से भाग दें तो कितना आएगा?`, `${B(a)}-কে ${B(b)} দিয়ে ভাগ করলে কত হয়?`),
    t(`${b} times ${a / b} is ${a}, so the answer is ${a / b}.`, `${b} गुणा ${a / b} बराबर ${a} होता है, इसलिए जवाब ${a / b} है।`, `${B(b)} গুণ ${B(a / b)} সমান ${B(a)}, তাই উত্তর ${B(a / b)}।`),
    talk(
      t(`Yes, ${q}! Shared out perfectly.`, `हाँ, ${q}! बिलकुल ठीक बाँटा।`, `হ্যাঁ, ${B(q)}! একদম ঠিক ভাগ করেছ।`),
      t(`Think: ${b} times what makes ${a}? Start with ${b} times 10, then see how much is left.`,
        `सोचो: ${b} गुणा कितना करने पर ${a} बनता है? पहले ${b} गुणा 10 लो, फिर देखो कितना बचा।`,
        `ভাবো: ${B(b)} গুণ কত করলে ${B(a)} হয়? আগে ${B(b)} গুণ ১০ নাও, তারপর দেখো কত বাকি।`),
      t('When do you share things equally at home?', 'घर पर चीज़ें बराबर कब बाँटनी पड़ती हैं?', 'বাড়িতে কখন জিনিস সমান ভাগ করতে হয়?'),
      t('dividing', 'भाग देना', 'ভাগ করা')))
}

const GENERATORS: Record<Grade, Gen[]> = {
  2: [
    () => add(r(11, 40), r(2, 9)),
    () => sub(r(20, 60), r(2, 9)),
    () => {
      const n = r(19, 98)
      return nq(n + 1, t(`Which number comes just after ${n}?`, `${n} के ठीक बाद कौन सी संख्या आती है?`, `${B(n)}-এর ঠিক পরের সংখ্যা কোনটি?`),
        t(`After ${n} comes ${n + 1}.`, `${n} के बाद ${n + 1} आता है।`, `${B(n)}-এর পরে আসে ${B(n + 1)}।`),
        talk(
          t(`Yes, ${n + 1} comes next!`, `हाँ, ${n} के बाद ${n + 1}!`, `হ্যাঁ, ${B(n)}-এর পরে ${B(n + 1)}!`),
          t(`Start at ${n} and count one more, like adding one seed to the pile. Which number is it?`,
            `${n} से एक आगे गिनो, जैसे ढेरी में एक बीज और डाला। कौन सी संख्या आई?`,
            `${B(n)} থেকে এক পা এগিয়ে গোনো, যেন গাদায় আর একটা বিচি দিলাম। কোন সংখ্যা এল?`),
          t('And how old will you be on your next birthday?', 'और अगले जन्मदिन पर तुम्हारी उम्र कितनी होगी?', 'আর পরের জন্মদিনে তোমার বয়স কত হবে?'),
          t('the number after', 'बाद वाली संख्या', 'পরের সংখ্যা')))
    },
    () => {
      const n = r(21, 99)
      return nq(n - 1, t(`Which number comes just before ${n}?`, `${n} से ठीक पहले कौन सी संख्या आती है?`, `${B(n)}-এর ঠিক আগের সংখ্যা কোনটি?`),
        t(`Just before ${n} is ${n - 1}.`, `${n} से पहले ${n - 1} आता है।`, `${B(n)}-এর আগে আসে ${B(n - 1)}।`),
        talk(
          t(`Yes, ${n - 1} comes just before ${n}!`, `हाँ, ${n} से ठीक पहले ${n - 1}!`, `হ্যাঁ, ${B(n)}-এর ঠিক আগে ${B(n - 1)}!`),
          t(`Count one step back from ${n}, like taking one seed off the pile. Which number is it?`,
            `${n} से एक कदम पीछे गिनो, जैसे ढेरी से एक बीज उठा लिया। कौन सी संख्या आई?`,
            `${B(n)} থেকে এক পা পিছনে গোনো, যেন গাদা থেকে একটা বিচি তুলে নিলাম। কোন সংখ্যা এল?`),
          t('How old were you last year?', 'पिछले साल तुम्हारी उम्र कितनी थी?', 'গত বছর তোমার বয়স কত ছিল?'),
          t('the number before', 'पहले वाली संख्या', 'আগের সংখ্যা')))
    },
    () => {
      const s = pickOne([2, 5, 10])
      const a = s * r(1, 5)
      const xs = [a, a + s, a + 2 * s]
      return nq(a + 3 * s,
        t(`Count with me: ${xs.join(', ')}. What comes next?`, `मेरे साथ गिनो: ${xs.join(', ')}। आगे क्या आएगा?`, `আমার সঙ্গে গোনো: ${xs.map(B).join(', ')}। এরপর কী আসবে?`),
        t(`We add ${s} each time, so next is ${a + 3 * s}.`, `हर बार ${s} जुड़ रहा है, तो अगला ${a + 3 * s} है।`, `প্রতিবার ${B(s)} করে বাড়ছে, তাই পরেরটা ${B(a + 3 * s)}।`),
        talk(
          t(`Yes, ${a + 3 * s}! You found the jump.`, `हाँ, ${a + 3 * s}! तुमने छलाँग पकड़ ली।`, `হ্যাঁ, ${B(a + 3 * s)}! লাফটা ধরে ফেলেছ।`),
          t(`How much does it grow from ${xs[0]} to ${xs[1]}? Make the same jump from ${xs[2]}.`,
            `${xs[0]} से ${xs[1]} तक कितना बढ़ा? वैसी ही छलाँग ${xs[2]} से लगाओ।`,
            `${B(xs[0])} থেকে ${B(xs[1])}, কতটা বাড়ল? ${B(xs[2])} থেকে ঠিক ততটাই লাফ দাও।`),
          t(`And what comes after ${a + 3 * s} in the same jumps?`, `और इसी तरह ${a + 3 * s} के बाद क्या आएगा?`, `আর এভাবে ${B(a + 3 * s)}-এর পরে কী আসবে?`),
          t('counting in jumps', 'छलाँग वाली गिनती', 'লাফিয়ে লাফিয়ে গোনা')))
    },
    () => {
      const a = r(3, 9), b = r(2, 9)
      return nq(a + b,
        t(`Riya has ${a} mangoes. Her friend gives her ${b} more. How many mangoes does Riya have now?`,
          `रिया के पास ${a} आम हैं। उसकी सहेली ने उसे ${b} आम और दिए। अब रिया के पास कितने आम हैं?`,
          `রিয়ার কাছে ${B(a)}টা আম আছে। ওর বন্ধু আরও ${B(b)}টা আম দিল। এখন রিয়ার কাছে কটা আম?`),
        t(`${a} plus ${b} is ${a + b}.`, `${a} जमा ${b} बराबर ${a + b}।`, `${B(a)} যোগ ${B(b)} সমান ${B(a + b)}।`),
        talk(
          t(`Yes, ${a + b} mangoes! Lucky Riya.`, `हाँ, ${a + b} आम! रिया के तो मज़े हैं।`, `হ্যাঁ, ${B(a + b)}টা আম! রিয়ার তো মজা।`),
          t(`Start from the bigger number, ${Math.max(a, b)}, and count on ${Math.min(a, b)} more on your fingers. How many mangoes?`,
            `बड़ी संख्या ${Math.max(a, b)} से शुरू करो और उँगलियों पर ${Math.min(a, b)} और गिनो। कितने आम हुए?`,
            `বড় সংখ্যা ${B(Math.max(a, b))} থেকে শুরু করো, আঙুলে আরও ${B(Math.min(a, b))} গোনো। সব মিলিয়ে কত হলো?`),
          t('And which fruit do you like best?', 'और तुम्हें कौन सा फल सबसे अच्छा लगता है?', 'আর তোমার সবচেয়ে প্রিয় ফল কোনটা?'),
          t('adding in a story', 'कहानी वाले जोड़', 'গল্পের যোগ')))
    },
    () => {
      const n = r(5, 25)
      return nq(2 * n, t(`What is double ${n}?`, `${n} का दोगुना कितना होता है?`, `${B(n)}-এর দ্বিগুণ কত?`),
        t(`Double means two times: ${n} plus ${n} is ${2 * n}.`, `दोगुना मतलब दो बार: ${n} जमा ${n} बराबर ${2 * n}।`, `দ্বিগুণ মানে দুবার: ${B(n)} যোগ ${B(n)} সমান ${B(2 * n)}।`),
        talk(
          t(`Yes, ${2 * n}! Doubled.`, `हाँ, ${2 * n}! दोगुना हो गया।`, `হ্যাঁ, ${B(2 * n)}! দ্বিগুণ হয়ে গেল।`),
          n < 10
            ? t(`Put ${n} seeds in one pile and ${n} in another. Now count both piles together.`,
              `एक ढेरी में ${n} बीज रखो, दूसरी में भी ${n}। अब दोनों ढेरियाँ मिलाकर गिनो।`,
              `এক গাদায় ${B(n)}টা বিচি রাখো, আরেক গাদায় আরও ${B(n)}টা। এবার দুটো গাদা মিলিয়ে গোনো।`)
            : t(`Double means ${n} and ${n} again. Double the tens, double the ones, then put them together.`,
              `दोगुना मतलब ${n} और फिर ${n}। दहाई को दोगुना करो, इकाई को भी, फिर दोनों मिलाओ।`,
              `দ্বিগুণ মানে ${B(n)} আর আবার ${B(n)}। দশককে দ্বিগুণ করো, এককেও, তারপর দুটো মেলাও।`),
          t('What else comes in twos, like your two eyes?', 'तुम्हारी दो आँखों की तरह और क्या-क्या जोड़ी में होता है?', 'তোমার দুটো চোখের মতো আর কী কী জোড়ায় থাকে?'),
          t('doubling', 'दोगुना करना', 'দ্বিগুণ করা')))
    },
    () => {
      const a = r(11, 99)
      let b = r(11, 99)
      while (b === a || Math.floor(b / 10) === Math.floor(a / 10)) b = r(11, 99)
      const big = Math.max(a, b)
      return pickBigger(a, b, t(`Which number is bigger: ${a} or ${b}?`, `कौन सी संख्या बड़ी है: ${a} या ${b}?`, `কোন সংখ্যাটা বড়: ${B(a)} নাকি ${B(b)}?`),
        talk(
          t(`Yes, ${big} is the bigger score! Good eye.`, `हाँ, ${big} बड़ा स्कोर है! बढ़िया नज़र।`, `হ্যাঁ, ${B(big)} বড় স্কোর! চোখ তো খুব ভালো।`),
          t('Look at the tens digit of each score first. Which one has more tens?',
            'पहले दोनों स्कोर का दहाई वाला अंक देखो। किसमें ज़्यादा दहाइयाँ हैं?',
            'আগে দুটো স্কোরের দশকের অঙ্কটা দেখো। কোনটায় দশক বেশি?'),
          t('Which do you like more, batting or bowling?', 'तुम्हें क्या ज़्यादा पसंद है, बैटिंग या बॉलिंग?', 'তোমার কোনটা বেশি ভালো লাগে, ব্যাটিং না বোলিং?'),
          t('bigger and smaller numbers', 'बड़ी और छोटी संख्याएँ', 'বড় আর ছোট সংখ্যা'),
          t(`One player scored ${a} runs, another ${b}. Which score is bigger?`,
            `एक खिलाड़ी ने ${a} रन बनाए, दूसरे ने ${b}। कौन सा स्कोर बड़ा है?`,
            `একজন খেলোয়াড় ${B(a)} রান করল, আরেকজন ${B(b)}। কোন স্কোরটা বড়?`)))
    },
  ],
  3: [
    () => mul(r(2, 10), r(2, 10)),
    () => add(r(15, 60), r(15, 39)),
    () => {
      const a = r(40, 99)
      return sub(a, r(11, a - 10))
    },
    () => {
      const b = r(2, 9), q = r(2, 10)
      return nq(q, t(`${b * q} sweets are shared equally among ${b} children. How many sweets does each child get?`,
        `${b * q} मिठाइयाँ ${b} बच्चों में बराबर बाँटी गईं। हर बच्चे को कितनी मिठाइयाँ मिलेंगी?`,
        `${B(b * q)}টা মিষ্টি ${B(b)}জন শিশুর মধ্যে সমান ভাগ করা হলো। প্রত্যেকে কটা মিষ্টি পাবে?`),
        t(`${b * q} divided by ${b} is ${q}.`, `${b * q} भाग ${b} बराबर ${q}।`, `${B(b * q)} ভাগ ${B(b)} সমান ${B(q)}।`),
        talk(
          t(`Yes, ${q} sweets each! Fair and square.`, `हाँ, हर एक को ${q}! बिलकुल बराबर।`, `হ্যাঁ, প্রত্যেকে ${B(q)}টা! একদম সমান সমান।`),
          // The number of children can equal the answer (3 children, 3 each), so the clue names only the sweets.
          t(`Hand out the ${b * q} sweets one at a time to each child, round and round, till none are left. How many does each get?`,
            `${b * q} मिठाइयाँ हर बच्चे को एक-एक करके बाँटो, बार-बार, जब तक ख़त्म न हों। हर एक को कितनी मिलीं?`,
            `${B(b * q)}টা মিষ্টি একে একে প্রত্যেককে দাও, বারবার, যতক্ষণ না ফুরোয়। প্রত্যেকে কত পেল?`),
          t('Which sweet is your favourite?', 'तुम्हारी पसंदीदा मिठाई कौन सी है?', 'তোমার প্রিয় মিষ্টি কোনটা?'),
          t('sharing equally', 'बराबर बाँटना', 'সমান ভাগ করা')))
    },
    () => {
      const p = r(5, 15), k = r(2, 5)
      return nq(p * k, t(`One pencil costs ${p} rupees. How much do ${k} pencils cost?`,
        `एक पेंसिल ${p} रुपये की है। ${k} पेंसिलें कितने रुपये की होंगी?`,
        `একটা পেন্সিলের দাম ${B(p)} টাকা। ${B(k)}টা পেন্সিলের দাম কত?`),
        t(`${p} times ${k} is ${p * k} rupees.`, `${p} गुणा ${k} बराबर ${p * k} रुपये।`, `${B(p)} গুণ ${B(k)} সমান ${B(p * k)} টাকা।`),
        talk(
          t(`Yes, ${p * k} rupees! Your market sums are sharp.`, `हाँ, ${p * k} रुपये! बाज़ार का हिसाब पक्का।`, `হ্যাঁ, ${B(p * k)} টাকা! বাজারের হিসেব একদম পাকা।`),
          t(`One pencil is ${p} rupees. Add ${p} once for each of the ${k} pencils. What does it come to?`,
            `एक पेंसिल ${p} रुपये की। ${k} पेंसिलों में से हर एक के लिए ${p} जोड़ो। कितना हुआ?`,
            `একটা পেন্সিল ${B(p)} টাকা। ${B(k)}টা পেন্সিলের প্রতিটার জন্য ${B(p)} করে যোগ করো। কত হলো?`),
          t('If you had ten rupees, what would you buy?', 'दस रुपये हों, तो बाज़ार से क्या लेने का मन है?', 'দশ টাকা পেলে বাজার থেকে কী কিনবে?'),
          t('shopping sums', 'बाज़ार का हिसाब', 'বাজারের হিসেব')))
    },
    () => {
      const n = 2 * r(5, 40)
      return nq(n / 2, t(`What is half of ${n}?`, `${n} का आधा कितना है?`, `${B(n)}-এর অর্ধেক কত?`),
        t(`Half of ${n} is ${n / 2}.`, `${n} का आधा ${n / 2} है।`, `${B(n)}-এর অর্ধেক ${B(n / 2)}।`),
        talk(
          t(`Yes, ${n / 2}! A perfect half.`, `हाँ, ${n / 2}! एकदम ठीक आधा।`, `হ্যাঁ, ${B(n / 2)}! একদম ঠিক অর্ধেক।`),
          t(`Share ${n} tamarind seeds into two equal piles. Which number, added to itself, makes ${n}?`,
            `${n} इमली के बीजों की दो बराबर ढेरियाँ बनाओ। कौन सी संख्या खुद में जुड़कर ${n} बनती है?`,
            `${B(n)}টা তেঁতুলের বিচি দুটো সমান গাদায় ভাগ করো। কোন সংখ্যা নিজের সঙ্গে যোগ করলে ${B(n)} হয়?`),
          t('What gets shared half and half at your home?', 'घर पर कौन सी चीज़ आधी-आधी बँटती है?', 'বাড়িতে কোন জিনিস আধাআধি ভাগ হয়?'),
          t('finding half', 'आधा निकालना', 'অর্ধেক বের করা')))
    },
    () => {
      const k = r(2, 4)
      return nq(7 * k, t(`How many days are there in ${k} weeks?`, `${k} हफ़्तों में कितने दिन होते हैं?`, `${B(k)} সপ্তাহে কত দিন?`),
        t(`A week has 7 days, so ${k} weeks have ${7 * k} days.`, `एक हफ़्ते में 7 दिन, तो ${k} हफ़्तों में ${7 * k} दिन।`, `এক সপ্তাহে ৭ দিন, তাই ${B(k)} সপ্তাহে ${B(7 * k)} দিন।`),
        talk(
          t(`Yes, ${7 * k} days! What a long holiday that would be.`, `हाँ, ${7 * k} दिन! इतनी लंबी छुट्टी हो तो मज़ा आ जाए।`, `হ্যাঁ, ${B(7 * k)} দিন! এত লম্বা ছুটি হলে দারুণ হতো।`),
          t(`Count the days from Monday to Sunday. Then add that many once for each of the ${k} weeks.`,
            `सोमवार से रविवार तक दिन गिनो। फिर ${k} हफ़्तों में से हर हफ़्ते के लिए उतने दिन जोड़ो।`,
            `সোমবার থেকে রবিবার অবধি দিন গোনো। তারপর ${B(k)} সপ্তাহের প্রতিটার জন্য ততগুলো দিন যোগ করো।`),
          t('Which day of the week do you like best?', 'हफ़्ते का कौन सा दिन तुम्हें सबसे अच्छा लगता है?', 'সপ্তাহের কোন দিনটা তোমার সবচেয়ে ভালো লাগে?'),
          t('days and weeks', 'दिन और हफ़्ते', 'দিন আর সপ্তাহ')))
    },
    () => {
      const d = [r(1, 9), r(0, 9), r(0, 9)]
      while (d[1] === d[0] || d[1] === d[2] || d[0] === d[2]) { d[1] = r(0, 9); d[2] = r(0, 9) }
      const n = d[0] * 100 + d[1] * 10 + d[2]
      return nq(d[1], t(`In the number ${n}, which digit is in the tens place?`, `संख्या ${n} में दहाई के स्थान पर कौन सा अंक है?`, `${B(n)} সংখ্যাটিতে দশকের ঘরে কোন অঙ্ক আছে?`),
        t(`${n} is ${d[0]} hundreds, ${d[1]} tens and ${d[2]} ones.`, `${n} में ${d[0]} सैकड़ा, ${d[1]} दहाई और ${d[2]} इकाई है।`, `${B(n)}-এ ${B(d[0])} শতক, ${B(d[1])} দশক আর ${B(d[2])} একক।`),
        talk(
          t(`Yes, ${d[1]}! It sits in the tens house.`, `हाँ, ${d[1]}! वह दहाई के घर में बैठा है।`, `হ্যাঁ, ${B(d[1])}! ও দশকের ঘরে বসে আছে।`),
          t(`In ${n}, the last digit is the ones. The tens live just to its left. Which digit is that?`,
            `${n} में आख़िरी अंक इकाई है। दहाई उसके ठीक बाएँ रहती है। वह कौन सा अंक है?`,
            `${B(n)}-এ শেষ অঙ্কটা একক। দশক থাকে তার ঠিক বাঁ দিকে। সেটা কোন অঙ্ক?`),
          t('Then which digit is in the hundreds place?', 'तो सैकड़े के स्थान पर कौन सा अंक है?', 'তাহলে শতকের ঘরে কোন অঙ্ক?'),
          t('place value', 'स्थानीय मान', 'স্থানীয় মান')))
    },
  ],
  4: [
    () => mul(r(12, 49), r(3, 9)),
    () => {
      const b = r(3, 9)
      return div(b * r(11, 25), b)
    },
    () => {
      const h = r(2, 5)
      return nq(60 * h, t(`How many minutes are there in ${h} hours?`, `${h} घंटों में कितने मिनट होते हैं?`, `${B(h)} ঘণ্টায় কত মিনিট?`),
        t(`One hour has 60 minutes, so ${h} hours have ${60 * h}.`, `एक घंटे में 60 मिनट, तो ${h} घंटों में ${60 * h} मिनट।`, `এক ঘণ্টায় ৬০ মিনিট, তাই ${B(h)} ঘণ্টায় ${B(60 * h)} মিনিট।`),
        talk(
          t(`Yes, ${60 * h} minutes! Time well counted.`, `हाँ, ${60 * h} मिनट! समय का हिसाब पक्का।`, `হ্যাঁ, ${B(60 * h)} মিনিট! সময়ের হিসেব একদম ঠিক।`),
          t(`One hour has 60 minutes. Add 60 once for each of the ${h} hours. Or: ${h} times 6, then put a zero after it.`,
            `एक घंटे में 60 मिनट होते हैं। ${h} घंटों के लिए 60 को ${h} बार जोड़ो। या ${h} गुणा 6 करके पीछे एक शून्य लगा दो।`,
            `এক ঘণ্টায় ৬০ মিনিট। ${B(h)} ঘণ্টার জন্য ৬০-কে ${B(h)} বার যোগ করো। কিংবা ${B(h)} গুণ ৬ করে পিছনে একটা শূন্য বসাও।`),
          t('How many minutes long is your school lunch break?', 'तुम्हारे स्कूल में खाने की छुट्टी कितने मिनट की होती है?', 'তোমার স্কুলের টিফিনের ছুটি কত মিনিটের?'),
          t('hours and minutes', 'घंटे और मिनट', 'ঘণ্টা আর মিনিট')))
    },
    () => {
      const s = r(3, 15)
      return nq(4 * s, t(`Each side of a square is ${s} centimetres. What is its perimeter in centimetres?`,
        `एक वर्ग की हर भुजा ${s} सेंटीमीटर है। उसका परिमाप कितने सेंटीमीटर है?`,
        `একটি বর্গক্ষেত্রের প্রতিটি বাহু ${B(s)} সেন্টিমিটার। তার পরিসীমা কত সেন্টিমিটার?`),
        t(`A square has 4 equal sides: 4 times ${s} is ${4 * s}.`, `वर्ग की 4 बराबर भुजाएँ: 4 गुणा ${s} बराबर ${4 * s}।`, `বর্গক্ষেত্রের ৪টি সমান বাহু: ৪ গুণ ${B(s)} সমান ${B(4 * s)}।`),
        talk(
          t(`Yes, ${4 * s} centimetres all the way round!`, `हाँ, चारों ओर ${4 * s} सेंटीमीटर!`, `হ্যাঁ, চারপাশে ${B(4 * s)} সেন্টিমিটার!`),
          t(`Walk round the square in your mind: every side is ${s}. How many sides? Double ${s}, then double again.`,
            `मन में वर्ग के चारों ओर घूमो: हर भुजा ${s} की है। भुजाएँ कितनी हैं? ${s} को दोगुना करो, फिर दोबारा दोगुना।`,
            `মনে মনে বর্গক্ষেত্রের চারপাশে হাঁটো: প্রতিটা বাহু ${B(s)}। বাহু কটা? ${B(s)}-কে দ্বিগুণ করো, তারপর আবার দ্বিগুণ।`),
          t('What square things can you see around you?', 'तुम्हारे आस-पास कौन सी चीज़ें वर्ग जैसी हैं?', 'তোমার আশেপাশে কোন জিনিসগুলো বর্গের মতো?'),
          t('perimeter of a square', 'वर्ग का परिमाप', 'বর্গক্ষেত্রের পরিসীমা')))
    },
    () => {
      const n = 4 * r(3, 20)
      return nq(n / 4, t(`What is one quarter of ${n}?`, `${n} का एक-चौथाई कितना है?`, `${B(n)}-এর এক-চতুর্থাংশ কত?`),
        t(`Split ${n} into 4 equal parts: each part is ${n / 4}.`, `${n} के 4 बराबर हिस्से: हर हिस्सा ${n / 4}।`, `${B(n)}-কে ৪ সমান ভাগে ভাগ করলে প্রতিটি ${B(n / 4)}।`),
        talk(
          t(`Yes, ${n / 4}! Half of a half, done.`, `हाँ, ${n / 4}! आधे का आधा, हो गया।`, `হ্যাঁ, ${B(n / 4)}! অর্ধেকের অর্ধেক, হয়ে গেল।`),
          t(`A quarter is half of a half. Find half of ${n}, then take half of that.`,
            `एक-चौथाई मतलब आधे का आधा। ${n} का आधा करो, फिर उसका भी आधा।`,
            `এক-চতুর্থাংশ মানে অর্ধেকের অর্ধেক। ${B(n)}-এর অর্ধেক করো, তারপর তারও অর্ধেক।`),
          t('What at home gets cut into four equal pieces?', 'घर पर किस चीज़ के चार बराबर टुकड़े होते हैं?', 'বাড়িতে কোন জিনিস চার সমান টুকরো করা হয়?'),
          t('one quarter', 'एक-चौथाई', 'এক-চতুর্থাংশ')))
    },
    () => add(r(101, 499), 100 * r(1, 4) + 10 * r(1, 9)),
    () => {
      const rows = r(4, 9), seats = r(3, 8)
      return nq(rows * seats, t(`A bus has ${rows} rows with ${seats} seats in each row. How many seats are there in all?`,
        `एक बस में ${rows} कतारें हैं और हर कतार में ${seats} सीटें हैं। कुल कितनी सीटें हैं?`,
        `একটা বাসে ${B(rows)}টা সারি, প্রতি সারিতে ${B(seats)}টা আসন। মোট কটা আসন?`),
        t(`${rows} times ${seats} is ${rows * seats}.`, `${rows} गुणा ${seats} बराबर ${rows * seats}।`, `${B(rows)} গুণ ${B(seats)} সমান ${B(rows * seats)}।`),
        talk(
          t(`Yes, ${rows * seats} seats! Everyone gets one.`, `हाँ, ${rows * seats} सीटें! सबको जगह मिल गई।`, `হ্যাঁ, ${B(rows * seats)}টা আসন! সবার জায়গা হয়ে গেল।`),
          t(`Count row by row: ${seats} in the first row, ${seats} more in the next, and on for all ${rows} rows.`,
            `कतार-कतार गिनो: पहली कतार में ${seats}, अगली में ${seats} और, ऐसे सारी ${rows} कतारों तक।`,
            `সারি ধরে গোনো: প্রথম সারিতে ${B(seats)}, পরের সারিতে আরও ${B(seats)}, এভাবে ${B(rows)}টা সারি অবধি।`),
          t('Where do you like to sit on a bus?', 'बस में तुम्हें कहाँ बैठना अच्छा लगता है?', 'বাসে তোমার কোথায় বসতে ভালো লাগে?'),
          t('counting in rows', 'कतारों में गिनती', 'সারি ধরে গোনা')))
    },
    () => {
      const k = r(3, 9)
      return nq(4 * k, t(`How many legs do ${k} cows have altogether?`, `${k} गायों के कुल कितने पैर होते हैं?`, `${B(k)}টা গরুর মোট কটা পা?`),
        t(`Each cow has 4 legs: 4 times ${k} is ${4 * k}.`, `हर गाय के 4 पैर: 4 गुणा ${k} बराबर ${4 * k}।`, `প্রতিটি গরুর ৪টি পা: ৪ গুণ ${B(k)} সমান ${B(4 * k)}।`),
        talk(
          t(`Yes, ${4 * k} legs! That is a busy cowshed.`, `हाँ, ${4 * k} पैर! गौशाला तो भरी हुई है।`, `হ্যাঁ, ${B(4 * k)}টা পা! গোয়ালঘর তো ভরা।`),
          t(`Each cow stands on four legs. Count in fours for ${k} cows, or double ${k} and double again.`,
            `हर गाय चार पैरों पर खड़ी है। ${k} गायों के लिए चार-चार करके गिनो, या ${k} को दोगुना करके फिर दोगुना करो।`,
            `প্রতিটা গরু চার পায়ে দাঁড়িয়ে। ${B(k)}টা গরুর জন্য চার চার করে গোনো, কিংবা ${B(k)}-কে দ্বিগুণ করে আবার দ্বিগুণ করো।`),
          t('Which animals have you seen near your home?', 'तुमने अपने घर के पास कौन से जानवर देखे हैं?', 'তোমার বাড়ির কাছে কোন কোন জন্তু দেখেছ?'),
          t('counting in fours', 'चार-चार की गिनती', 'চার চার করে গোনা')))
    },
  ],
  5: [
    () => {
      const p = pickOne([10, 20, 25, 50])
      const n = pickOne(p === 25 ? [40, 80, 120, 200, 360] : [30, 60, 80, 150, 240, 400])
      const a = (p * n) / 100
      return nq(a, t(`What is ${p} percent of ${n}?`, `${n} का ${p} प्रतिशत कितना है?`, `${B(n)}-এর ${B(p)} শতাংশ কত?`),
        t(`${p} percent means ${p} out of every 100, so it is ${a}.`, `${p} प्रतिशत मतलब हर 100 में ${p}, तो जवाब ${a}।`, `${B(p)} শতাংশ মানে প্রতি ১০০-তে ${B(p)}, তাই উত্তর ${B(a)}।`),
        talk(
          t(`Yes, ${a}! Percent is easy for you.`, `हाँ, ${a}! प्रतिशत तो तुम्हारे बाएँ हाथ का खेल है।`, `হ্যাঁ, ${B(a)}! শতাংশ তো তোমার বাঁ হাতের খেল।`),
          // Only 10, 25, 50 and the number itself are named; none of them is ever the answer.
          p === 10 ? t(`Ten percent is one part in ten. Divide ${n} by 10: just drop the last zero.`,
            `10 प्रतिशत मतलब दस में एक हिस्सा। ${n} को 10 से भाग दो: बस आख़िरी शून्य हटा दो।`,
            `১০ শতাংশ মানে দশ ভাগের এক ভাগ। ${B(n)}-কে ১০ দিয়ে ভাগ করো: শুধু শেষের শূন্যটা সরিয়ে দাও।`)
            : p === 20 ? t(`First find 10 percent of ${n} by dropping the last zero. Then double it.`,
              `पहले ${n} का 10 प्रतिशत निकालो: आख़िरी शून्य हटा दो। फिर उसे दोगुना करो।`,
              `আগে ${B(n)}-এর ১০ শতাংশ বের করো: শেষের শূন্যটা সরিয়ে দাও। তারপর সেটা দ্বিগুণ করো।`)
            : p === 25 ? t(`25 percent is one quarter. Take half of ${n}, then half again.`,
              `25 प्रतिशत मतलब एक-चौथाई। ${n} का आधा करो, फिर उसका भी आधा।`,
              `২৫ শতাংশ মানে এক-চতুর্থাংশ। ${B(n)}-এর অর্ধেক করো, তারপর আবার অর্ধেক।`)
            : t(`50 percent is just half. Share ${n} into two equal parts. How big is one part?`,
              `50 प्रतिशत मतलब आधा। ${n} के दो बराबर हिस्से करो। एक हिस्सा कितना है?`,
              `৫০ শতাংশ মানে অর্ধেক। ${B(n)}-কে দুটো সমান ভাগ করো। একটা ভাগ কত?`),
          t('Where have you seen the percent sign?', 'तुमने प्रतिशत का निशान कहाँ देखा है?', 'শতাংশের চিহ্ন তুমি কোথায় দেখেছ?'),
          t('percentages', 'प्रतिशत', 'শতাংশ')))
    },
    () => {
      const l = r(4, 15), w = r(3, 10)
      return nq(l * w, t(`A rectangle is ${l} metres long and ${w} metres wide. What is its area in square metres?`,
        `एक आयत ${l} मीटर लंबा और ${w} मीटर चौड़ा है। उसका क्षेत्रफल कितने वर्ग मीटर है?`,
        `একটি আয়তক্ষেত্র ${B(l)} মিটার লম্বা আর ${B(w)} মিটার চওড়া। তার ক্ষেত্রফল কত বর্গমিটার?`),
        t(`Area is length times width: ${l} times ${w} is ${l * w}.`, `क्षेत्रफल = लंबाई गुणा चौड़ाई: ${l} गुणा ${w} बराबर ${l * w}।`, `ক্ষেত্রফল = দৈর্ঘ্য গুণ প্রস্থ: ${B(l)} গুণ ${B(w)} সমান ${B(l * w)}।`),
        talk(
          t(`Yes, ${l * w} square metres! Well measured.`, `हाँ, ${l * w} वर्ग मीटर! बढ़िया नापा।`, `হ্যাঁ, ${B(l * w)} বর্গমিটার! দারুণ মেপেছ।`),
          t(`Cover it with square tiles, one metre each: ${w} rows, ${l} tiles in every row. How many tiles in all?`,
            `इसे एक-एक मीटर की चौकोर टाइलों से ढको: ${w} कतारें, हर कतार में ${l} टाइलें। कुल कितनी टाइलें?`,
            `এটা এক মিটারের চৌকো টালি দিয়ে ঢাকো: ${B(w)}টা সারি, প্রতি সারিতে ${B(l)}টা টালি। মোট কত টালি?`),
          t('How many steps long do you think your room is?', 'तुम्हारा कमरा कितने कदम लंबा होगा?', 'তোমার ঘরটা কত পা লম্বা হবে বলে মনে হয়?'),
          t('area of a rectangle', 'आयत का क्षेत्रफल', 'আয়তক্ষেত্রের ক্ষেত্রফল')))
    },
    () => {
      const m = r(10, 30), d = r(2, 6)
      const xs = [m - d, m, m + d]
      return nq(m, t(`What is the average of ${xs.join(', ')}?`, `${xs.join(', ')} का औसत कितना है?`, `${xs.map(B).join(', ')}-এর গড় কত?`),
        t(`Add them to get ${3 * m}, then divide by 3: ${m}.`, `इनका जोड़ ${3 * m} है, 3 से भाग देने पर ${m}।`, `যোগফল ${B(3 * m)}, ৩ দিয়ে ভাগ করলে ${B(m)}।`),
        talk(
          t(`Yes, ${m}! The fair middle.`, `हाँ, ${m}! सबका बराबर हिस्सा।`, `হ্যাঁ, ${B(m)}! সবার সমান ভাগ।`),
          // The middle number is the answer, so only the two ends are named.
          t(`Make them fair, like sharing seeds: let ${m + d} give a few to ${m - d} until all three are equal. What is each one then?`,
            `बीजों की तरह बराबर करो: ${m + d} में से कुछ ${m - d} को दे दो, जब तक तीनों बराबर न हो जाएँ। तब हर एक कितना है?`,
            `বিচির মতো সমান করো: ${B(m + d)} থেকে কয়েকটা ${B(m - d)}-কে দাও, যতক্ষণ না তিনটেই সমান হয়। তখন প্রত্যেকটা কত?`),
          t('Did you add them up, or even them out?', 'तुमने जोड़कर निकाला या बराबर करके?', 'তুমি যোগ করে বের করলে, না সমান করে?'),
          t('finding the average', 'औसत निकालना', 'গড় বের করা')))
    },
    () => mul(r(12, 40), pickOne([5, 11, 25])),
    () => {
      const p = r(4, 20), k = r(2, 6)
      let m = r(3, 9)
      while (m === k) m = r(3, 9)
      return nq(p * m, t(`${k} notebooks cost ${p * k} rupees. How much do ${m} notebooks cost?`,
        `${k} कॉपियों की कीमत ${p * k} रुपये है। ${m} कॉपियों की कीमत कितनी होगी?`,
        `${B(k)}টা খাতার দাম ${B(p * k)} টাকা। ${B(m)}টা খাতার দাম কত?`),
        t(`One notebook costs ${p}, so ${m} cost ${p * m}.`, `एक कॉपी ${p} की, तो ${m} कॉपियाँ ${p * m} की।`, `একটা খাতার দাম ${B(p)}, তাই ${B(m)}টার দাম ${B(p * m)}।`),
        talk(
          t(`Yes, ${p * m} rupees! A real shopkeeper's answer.`, `हाँ, ${p * m} रुपये! पक्के दुकानदार वाला हिसाब।`, `হ্যাঁ, ${B(p * m)} টাকা! পাকা দোকানির মতো হিসেব।`),
          t(`First find what one notebook costs: share ${p * k} rupees among ${k}. Then multiply by ${m}.`,
            `पहले एक कॉपी का दाम निकालो: ${p * k} रुपये को ${k} से भाग दो। फिर ${m} से गुणा करो।`,
            `আগে একটা খাতার দাম বের করো: ${B(p * k)} টাকাকে ${B(k)} দিয়ে ভাগ করো। তারপর ${B(m)} দিয়ে গুণ করো।`),
          t('How many notebooks do you use in a school year?', 'एक साल में तुम्हारी कितनी कॉपियाँ लग जाती हैं?', 'এক বছরে তোমার কটা খাতা লাগে?'),
          t('finding the price of one', 'एक का दाम निकालना', 'একটার দাম বের করা')))
    },
    () => {
      const n = r(4, 15)
      return nq(n * n, t(`What is ${n} squared, that is ${n} times ${n}?`, `${n} का वर्ग, यानी ${n} गुणा ${n}, कितना होता है?`, `${B(n)}-এর বর্গ, মানে ${B(n)} গুণ ${B(n)}, কত?`),
        t(`${n} times ${n} is ${n * n}.`, `${n} गुणा ${n} बराबर ${n * n}।`, `${B(n)} গুণ ${B(n)} সমান ${B(n * n)}।`),
        talk(
          t(`Yes, ${n * n}! A perfect square.`, `हाँ, ${n * n}! पूरा वर्ग बन गया।`, `হ্যাঁ, ${B(n * n)}! পুরো বর্গ হয়ে গেল।`),
          n <= 10
            ? t(`Lay out tamarind seeds in a square: ${n} rows, ${n} seeds in each. Count them in ${n}s.`,
              `इमली के बीजों का वर्ग बनाओ: ${n} कतारें, हर कतार में ${n} बीज। ${n}-${n} करके गिनो।`,
              `তেঁতুলের বিচি দিয়ে বর্গ বানাও: ${B(n)}টা সারি, প্রতিটায় ${B(n)}টা বিচি। ${B(n)} করে গোনো।`)
            : t(`Do ${n} times 10 first, then add ${n} times ${n - 10}. What do you get?`,
              `पहले ${n} गुणा 10 करो, फिर उसमें ${n} गुणा ${n - 10} जोड़ो। कितना हुआ?`,
              `আগে ${B(n)} গুণ ১০ করো, তারপর তার সঙ্গে ${B(n)} গুণ ${B(n - 10)} যোগ করো। কত হলো?`),
          t('Which square number do you know by heart?', 'तुम्हें कौन सी वर्ग संख्या ज़ुबानी याद है?', 'কোন বর্গসংখ্যাটা তোমার মুখস্থ?'),
          t('square numbers', 'वर्ग संख्याएँ', 'বর্গসংখ্যা')))
    },
    () => {
      const k = r(2, 4)
      return nq(24 * k, t(`How many hours are there in ${k} days?`, `${k} दिनों में कितने घंटे होते हैं?`, `${B(k)} দিনে কত ঘণ্টা?`),
        t(`A day has 24 hours: 24 times ${k} is ${24 * k}.`, `एक दिन में 24 घंटे: 24 गुणा ${k} बराबर ${24 * k}।`, `এক দিনে ২৪ ঘণ্টা: ২৪ গুণ ${B(k)} সমান ${B(24 * k)}।`),
        talk(
          t(`Yes, ${24 * k} hours! Days and nights, all counted.`, `हाँ, ${24 * k} घंटे! दिन-रात सब गिन लिए।`, `হ্যাঁ, ${B(24 * k)} ঘণ্টা! দিনরাত সব গোনা হয়ে গেল।`),
          t(`A day has 24 hours. Add 24 once for each of the ${k} days: the twenties first, then the fours.`,
            `एक दिन में 24 घंटे। ${k} दिनों के लिए 24 को ${k} बार जोड़ो: पहले बीस-बीस, फिर चार-चार।`,
            `এক দিনে ২৪ ঘণ্টা। ${B(k)} দিনের জন্য ২৪-কে ${B(k)} বার যোগ করো: আগে কুড়ি কুড়ি, তারপর চার চার।`),
          t('How many hours do you sleep at night?', 'रात में तुम्हारी नींद कितने घंटे की होती है?', 'রাতে তুমি কত ঘণ্টা ঘুমোও?'),
          t('days and hours', 'दिन और घंटे', 'দিন আর ঘণ্টা')))
    },
    () => {
      const a = r(2, 5)
      const xs = [a, a * 2, a * 4, a * 8]
      return nq(a * 16, t(`Find the pattern: ${xs.join(', ')}. What comes next?`, `पैटर्न पहचानो: ${xs.join(', ')}। आगे क्या आएगा?`, `ধারাটা খোঁজো: ${xs.map(B).join(', ')}। এরপর কী?`),
        t(`Each number doubles, so next is ${a * 16}.`, `हर संख्या दोगुनी हो रही है, तो अगली ${a * 16}।`, `প্রতিটি সংখ্যা দ্বিগুণ হচ্ছে, তাই পরেরটা ${B(a * 16)}।`),
        talk(
          t(`Yes, ${a * 16}! You caught the pattern.`, `हाँ, ${a * 16}! तुमने पैटर्न पकड़ लिया।`, `হ্যাঁ, ${B(a * 16)}! ধারাটা ধরে ফেলেছ।`),
          t(`Compare ${a} and ${2 * a}, then ${2 * a} and ${4 * a}. Is it adding the same, or something else? Do that to ${8 * a}.`,
            `${a} और ${2 * a}, फिर ${2 * a} और ${4 * a} को मिलाकर देखो। हर बार उतना ही जुड़ रहा है या कुछ और? वही ${8 * a} के साथ करो।`,
            `${B(a)} আর ${B(2 * a)}, তারপর ${B(2 * a)} আর ${B(4 * a)} মিলিয়ে দেখো। প্রতিবার সমান যোগ হচ্ছে, না অন্য কিছু? ${B(8 * a)}-এর সঙ্গেও তাই করো।`),
          t('How did you spot the pattern?', 'तुमने पैटर्न कैसे पहचाना?', 'ধারাটা কীভাবে চিনলে?'),
          t('number patterns', 'संख्याओं के पैटर्न', 'সংখ্যার ধারা')))
    },
  ],
  6: [
    () => {
      const x = r(2, 9), b = r(3, 15)
      const a = b - x
      return nq(a, t(`What is minus ${x} plus ${b}?`, `माइनस ${x} में ${b} जोड़ें तो कितना होगा?`, `মাইনাস ${B(x)}-এর সঙ্গে ${B(b)} যোগ করলে কত হয়?`),
        t(`Start at minus ${x} and move ${b} steps up: ${a}.`, `माइनस ${x} से ${b} कदम आगे जाएँ: ${a < 0 ? 'माइनस ' + -a : a}।`, `মাইনাস ${B(x)} থেকে ${B(b)} ধাপ এগোলে: ${a < 0 ? 'মাইনাস ' + B(-a) : B(a)}।`),
        talk(
          t(`Yes, ${a < 0 ? 'minus ' + -a : a}! Right along the number line.`, `हाँ, ${a < 0 ? 'माइनस ' + -a : a}! संख्या रेखा पर चाल एकदम सही।`, `হ্যাঁ, ${a < 0 ? 'মাইনাস ' + B(-a) : B(a)}! সংখ্যারেখায় একদম ঠিক হেঁটেছ।`),
          // Minus 3 plus 6 is 3 and minus 6 plus 3 is minus 3: then the numbers can't be named in the clue.
          x !== Math.abs(a) && b !== Math.abs(a)
            ? t(`On a number line, start at minus ${x} and take ${b} steps to the right, one at a time. Where do you stop?`,
              `संख्या रेखा पर माइनस ${x} से शुरू करो और एक-एक करके ${b} कदम दाएँ चलो। आख़िर में कौन सी संख्या आई?`,
              `সংখ্যারেখায় মাইনাস ${B(x)} থেকে শুরু করে একে একে ${B(b)} পা ডান দিকে যাও। কোথায় থামলে?`)
            : t('On a number line, start at the minus number and step right once for each in the number you add. Where do you stop?',
              'संख्या रेखा पर माइनस वाली संख्या से शुरू करो, और जितना जोड़ना है उतने कदम दाएँ चलो। आख़िर में कौन सी संख्या आई?',
              'সংখ্যারেখায় মাইনাস সংখ্যাটা থেকে শুরু করো, যত যোগ করতে হবে তত পা ডানে যাও। কোথায় থামলে?'),
          t('Where have you seen numbers below zero?', 'तुमने शून्य से नीचे की संख्याएँ कहाँ देखी हैं?', 'শূন্যের নিচের সংখ্যা তুমি কোথায় দেখেছ?'),
          t('numbers below zero', 'शून्य से छोटी संख्याएँ', 'শূন্যের চেয়ে ছোট সংখ্যা')))
    },
    () => {
      const [a, b, h] = pickOne([[12, 18, 6], [16, 24, 8], [15, 25, 5], [14, 21, 7], [18, 27, 9], [20, 30, 10], [24, 36, 12], [9, 12, 3]])
      return nq(h, t(`What is the HCF of ${a} and ${b}?`, `${a} और ${b} का महत्तम समापवर्तक, यानी HCF, क्या है?`, `${B(a)} আর ${B(b)}-এর গসাগু কত?`),
        t(`${h} is the biggest number that divides both ${a} and ${b}.`, `${h} वह सबसे बड़ी संख्या है जो ${a} और ${b} दोनों को पूरा बाँटती है।`, `${B(h)} হলো সবচেয়ে বড় সংখ্যা যা ${B(a)} আর ${B(b)} দুটোকেই ভাগ করে।`),
        talk(
          t(`Yes, ${h}! Nicely hunted down.`, `हाँ, ${h}! बढ़िया ढूँढ निकाला।`, `হ্যাঁ, ${B(h)}! দারুণ খুঁজে বের করেছ।`),
          t(`Think of the numbers that divide ${a} exactly. Which is the biggest one that divides ${b} too?`,
            `वे संख्याएँ सोचो जो ${a} को पूरा बाँटती हैं। उनमें सबसे बड़ी कौन सी है जो ${b} को भी बाँटे?`,
            `যে সংখ্যাগুলো ${B(a)}-কে পুরো ভাগ করে, সেগুলো ভাবো। তার মধ্যে সবচেয়ে বড় কোনটা ${B(b)}-কেও ভাগ করে?`),
          t('Which number did you try first?', 'तुमने पहले कौन सी संख्या आज़माई?', 'তুমি প্রথমে কোন সংখ্যাটা দিয়ে চেষ্টা করলে?'),
          t('HCF', 'महत्तम समापवर्तक (HCF)', 'গসাগু')))
    },
    () => {
      const [a, b, l] = pickOne([[4, 6, 12], [6, 8, 24], [3, 5, 15], [6, 9, 18], [4, 10, 20], [8, 12, 24], [5, 6, 30]])
      return nq(l, t(`What is the LCM of ${a} and ${b}?`, `${a} और ${b} का लघुत्तम समापवर्त्य, यानी LCM, क्या है?`, `${B(a)} আর ${B(b)}-এর লসাগু কত?`),
        t(`${l} is the smallest number in both the ${a} and ${b} tables.`, `${l} वह सबसे छोटी संख्या है जो ${a} और ${b} दोनों के पहाड़े में आती है।`, `${B(l)} হলো সবচেয়ে ছোট সংখ্যা যা ${B(a)} আর ${B(b)} দুটোর নামতাতেই আছে।`),
        talk(
          t(`Yes, ${l}! Spot on.`, `हाँ, ${l}! एकदम सही।`, `হ্যাঁ, ${B(l)}! একদম ঠিক।`),
          t(`Two frogs hop from zero: one jumps ${a} at a time, the other ${b}. Where do they first land together?`,
            `दो मेंढक शून्य से कूदते हैं: एक ${a}-${a} की छलाँग लगाता है, दूसरा ${b}-${b} की। पहली बार दोनों एक साथ कहाँ पहुँचते हैं?`,
            `দুটো ব্যাঙ শূন্য থেকে লাফায়: একটা ${B(a)} করে, অন্যটা ${B(b)} করে। প্রথম কোথায় দুটো একসঙ্গে নামে?`),
          t('Did you say the tables, or did you just know it?', 'तुमने पहाड़े बोलकर देखे, या सीधे पता था?', 'তুমি নামতা বলে দেখলে, না সোজা জানতে?'),
          t('LCM', 'लघुत्तम समापवर्त्य (LCM)', 'লসাগু')))
    },
    () => {
      const n = r(4, 15)
      return nq(n, t(`What is the square root of ${n * n}?`, `${n * n} का वर्गमूल कितना है?`, `${B(n * n)}-এর বর্গমূল কত?`),
        t(`${n} times ${n} is ${n * n}.`, `${n} गुणा ${n} बराबर ${n * n}।`, `${B(n)} গুণ ${B(n)} সমান ${B(n * n)}।`),
        talk(
          t(`Yes, ${n}! You found the root.`, `हाँ, ${n}! जड़ मिल गई।`, `হ্যাঁ, ${B(n)}! মূলটা পেয়ে গেলে।`),
          t(`Which number, times itself, makes ${n * n}? Pick a number, multiply it by itself, and check.`,
            `कौन सी संख्या खुद से गुणा होकर ${n * n} बनती है? कोई संख्या लेकर खुद से गुणा करो और जाँचो।`,
            `কোন সংখ্যাকে নিজেকে দিয়ে গুণ করলে ${B(n * n)} হয়? একটা সংখ্যা নিয়ে নিজেকে দিয়ে গুণ করে মিলিয়ে দেখো।`),
          t('How did you find it, by trying numbers?', 'तुमने इसे कैसे ढूँढा, संख्याएँ आज़माकर?', 'কীভাবে খুঁজলে, সংখ্যা মিলিয়ে মিলিয়ে?'),
          t('square roots', 'वर्गमूल', 'বর্গমূল')))
    },
    () => {
      const [p, q] = pickOne([[1, 2], [2, 3], [3, 2], [1, 3], [3, 4]])
      const k = r(3, 8)
      const total = (p + q) * k
      return nq(p * k, t(`Share ${total} sweets between two friends in the ratio ${p} to ${q}. How many sweets does the first friend get?`,
        `${total} मिठाइयाँ दो दोस्तों में ${p} और ${q} के अनुपात में बाँटनी हैं। पहले दोस्त को कितनी मिलेंगी?`,
        `${B(total)}টা মিষ্টি দুই বন্ধুর মধ্যে ${B(p)} আর ${B(q)} অনুপাতে ভাগ করতে হবে। প্রথম বন্ধু কটা পাবে?`),
        t(`There are ${p + q} parts of ${k} each, so the first friend gets ${p * k}.`, `कुल ${p + q} हिस्से, हर हिस्सा ${k}, तो पहले को ${p * k}।`, `মোট ${B(p + q)} ভাগ, প্রতি ভাগে ${B(k)}, তাই প্রথম জন পাবে ${B(p * k)}।`),
        talk(
          t(`Yes, ${p * k} sweets for the first friend!`, `हाँ, पहले दोस्त को ${p * k} मिठाइयाँ!`, `হ্যাঁ, প্রথম বন্ধু পাবে ${B(p * k)}টা মিষ্টি!`),
          // The second number of the ratio (and the number of parts) can equal the answer, so only the first is named.
          t(`First count the parts: add the two numbers of the ratio. Share ${total} into that many equal parts. The first friend takes ${p === 1 ? 'one part' : p + ' parts'}.`,
            `पहले हिस्से गिनो: अनुपात की दोनों संख्याएँ जोड़ो। ${total} को उतने बराबर हिस्सों में बाँटो। पहले दोस्त को ${p === 1 ? 'एक हिस्सा मिलेगा' : p + ' हिस्से मिलेंगे'}।`,
            `আগে ভাগ গোনো: অনুপাতের দুটো সংখ্যা যোগ করো। ${B(total)}-কে ততগুলো সমান ভাগে ভাগ করো। প্রথম বন্ধু পাবে ${p === 1 ? 'এক ভাগ' : B(p) + ' ভাগ'}।`),
          t('Then how many would the second friend get?', 'तो दूसरे दोस्त को कितनी मिलेंगी?', 'তাহলে দ্বিতীয় বন্ধু কটা পাবে?'),
          t('sharing in a ratio', 'अनुपात में बाँटना', 'অনুপাতে ভাগ করা')))
    },
    () => {
      const a = r(2, 9), b = r(2, 6), c = r(2, 6)
      return nq(a + b * c, t(`What is ${a} plus ${b} times ${c}? Remember, multiply first.`, `${a} जमा ${b} गुणा ${c} कितना होगा? याद रहे, पहले गुणा।`, `${B(a)} যোগ ${B(b)} গুণ ${B(c)} কত? মনে রেখো, আগে গুণ।`),
        t(`${b} times ${c} is ${b * c}, plus ${a} is ${a + b * c}.`, `${b} गुणा ${c} बराबर ${b * c}, उसमें ${a} जोड़ें तो ${a + b * c}।`, `${B(b)} গুণ ${B(c)} সমান ${B(b * c)}, তার সঙ্গে ${B(a)} যোগ করলে ${B(a + b * c)}।`),
        talk(
          t(`Yes, ${a + b * c}! You did the multiplying first.`, `हाँ, ${a + b * c}! तुमने गुणा पहले किया।`, `হ্যাঁ, ${B(a + b * c)}! তুমি আগে গুণটা করেছ।`),
          t(`Think of the market: ${b} bags with ${c} mangoes in each, and ${a} loose mangoes. How many mangoes in all?`,
            `बाज़ार सोचो: ${b} थैले, हर थैले में ${c} आम, और ${a} खुले आम। कुल कितने आम?`,
            `বাজারের কথা ভাবো: ${B(b)}টা থলি, প্রতিটায় ${B(c)}টা আম, আর ${B(a)}টা আলগা আম। সব মিলিয়ে কত আম?`),
          t('Did you work it out in your head, or on paper?', 'तुमने इसे मन में निकाला या काग़ज़ पर?', 'তুমি মনে মনে করলে, না কাগজে?'),
          t('multiply before you add', 'पहले गुणा, फिर जोड़', 'আগে গুণ, পরে যোগ')))
    },
    () => {
      const price = 100 * r(2, 9), p = pickOne([10, 20, 25, 50])
      const a = price - (price * p) / 100
      return nq(a, t(`A toy costs ${price} rupees. There is ${p} percent off. What is the new price in rupees?`,
        `एक खिलौने की कीमत ${price} रुपये है। उस पर ${p} प्रतिशत छूट है। अब कितने रुपये देने होंगे?`,
        `একটা খেলনার দাম ${B(price)} টাকা। তাতে ${B(p)} শতাংশ ছাড়। এখন দাম কত টাকা?`),
        t(`${p} percent of ${price} is ${price - a}, so the price is ${a}.`, `${price} का ${p} प्रतिशत ${price - a} है, तो कीमत ${a}।`, `${B(price)}-এর ${B(p)} শতাংশ ${B(price - a)}, তাই দাম ${B(a)}।`),
        talk(
          t(`Yes, ${a} rupees! A good bargain.`, `हाँ, ${a} रुपये! बढ़िया सौदा।`, `হ্যাঁ, ${B(a)} টাকা! বেশ সস্তা হলো।`),
          t(`First find ${p} percent of ${price}: how many rupees come off? Then take that away from ${price}.`,
            `पहले ${price} का ${p} प्रतिशत निकालो: कितने रुपये कम होंगे? फिर उसे ${price} में से घटाओ।`,
            `আগে ${B(price)}-এর ${B(p)} শতাংশ বের করো: কত টাকা কমবে? তারপর সেটা ${B(price)} থেকে বাদ দাও।`),
          t('Which toy would you pick in a sale?', 'सेल लगी हो तो कौन सा खिलौना लेने का मन होगा?', 'সেলে কোন খেলনাটা কিনতে চাইবে?'),
          t('price after a discount', 'छूट के बाद की कीमत', 'ছাড়ের পরে দাম')))
    },
    () => {
      const prime = pickOne([13, 17, 19, 23, 29, 31])
      const others = [15, 21, 27, 33, 35, 39, 49, 51].sort(() => rand() - 0.5).slice(0, 2)
      return {
        id: `maths-${++seq}`,
        kind: 'mcq',
        listed: true,
        prompt: t(`Which of these is a prime number: ${[prime, ...others].sort((x, y) => x - y).join(', ')}?`,
          `इनमें से अभाज्य संख्या कौन सी है: ${[prime, ...others].sort((x, y) => x - y).join(', ')}?`,
          `এগুলোর মধ্যে মৌলিক সংখ্যা কোনটি: ${[prime, ...others].sort((x, y) => x - y).map(B).join(', ')}?`),
        answer: 0,
        choices: [prime, ...others].map((n) => ({ text: t(String(n), String(n), B(n)), alt: [] })),
        explain: t(`${prime} can only be divided by 1 and itself.`, `${prime} सिर्फ़ 1 और खुद से ही बँटता है।`, `${B(prime)} শুধু ১ আর নিজেকে দিয়েই ভাগ যায়।`),
        // Every other number here splits by 3, 5 or 7; no prime here does.
        talk: talk(
          t(`Yes, ${prime}! You caught the prime.`, `हाँ, ${prime}! अभाज्य संख्या पकड़ ली।`, `হ্যাঁ, ${B(prime)}! মৌলিক সংখ্যাটা ধরে ফেলেছ।`),
          t('Try dividing each number by 3, 5 and 7. The prime one will not divide exactly by any of them. Which is it?',
            'हर संख्या को 3, 5 और 7 से भाग देकर देखो। अभाज्य संख्या इनमें से किसी से पूरी नहीं बँटेगी। वह कौन सी है?',
            'প্রতিটা সংখ্যাকে ৩, ৫ আর ৭ দিয়ে ভাগ করে দেখো। মৌলিক সংখ্যাটা এদের কোনোটা দিয়েই পুরো ভাগ যাবে না। সেটা কোনটা?'),
          t('Can you tell me another prime number?', 'कोई और अभाज्य संख्या बताओ तो?', 'আর একটা মৌলিক সংখ্যা বলতে পারো?'),
          t('prime numbers', 'अभाज्य संख्याएँ', 'মৌলিক সংখ্যা')),
      }
    },
    () => {
      const l = r(5, 15), w = r(3, 9)
      return nq(2 * (l + w), t(`A garden is ${l} metres long and ${w} metres wide. How many metres of fence go all around it?`,
        `एक बगीचा ${l} मीटर लंबा और ${w} मीटर चौड़ा है। उसके चारों ओर कितने मीटर बाड़ लगेगी?`,
        `একটা বাগান ${B(l)} মিটার লম্বা আর ${B(w)} মিটার চওড়া। চারপাশে কত মিটার বেড়া লাগবে?`),
        t(`Perimeter is 2 times (${l} plus ${w}), which is ${2 * (l + w)}.`, `परिमाप = 2 गुणा (${l} जमा ${w}) = ${2 * (l + w)}।`, `পরিসীমা = ২ গুণ (${B(l)} যোগ ${B(w)}) = ${B(2 * (l + w))}।`),
        talk(
          t(`Yes, ${2 * (l + w)} metres of fence! No goat gets in now.`, `हाँ, ${2 * (l + w)} मीटर बाड़! अब कोई बकरी अंदर नहीं आएगी।`, `হ্যাঁ, ${B(2 * (l + w))} মিটার বেড়া! এবার আর কোনো ছাগল ঢুকবে না।`),
          t(`Walk round the garden: ${l} metres, then ${w}, then ${l} again, then ${w} again. Add the four sides. How much fence?`,
            `बगीचे के चारों ओर चलो: ${l} मीटर, फिर ${w}, फिर ${l}, फिर ${w}। चारों भुजाएँ जोड़ो। कितनी बाड़?`,
            `বাগানের চারপাশে হাঁটো: ${B(l)} মিটার, তারপর ${B(w)}, আবার ${B(l)}, আবার ${B(w)}। চার দিক যোগ করো। কত বেড়া?`),
          t('What would you grow in your garden?', 'तुम्हारे बगीचे में क्या उगाने का मन है?', 'তোমার বাগানে কী লাগাতে চাও?'),
          t('perimeter of a rectangle', 'आयत का परिमाप', 'আয়তক্ষেত্রের পরিসীমা')))
    },
  ],
}

/** `rng` makes the numbers repeatable (a test paper is the same every time it is sat). */
export function mathsQuestions(grade: Grade, count: number, rng: () => number = Math.random): Question[] {
  rand = rng
  try {
    const gens = [...GENERATORS[grade]].sort(() => rand() - 0.5)
    const out: Question[] = []
    for (let i = 0; i < count; i++) out.push(gens[i % gens.length]())
    return out
  } finally {
    rand = Math.random
  }
}
