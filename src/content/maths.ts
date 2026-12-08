import type { Grade, Question, Tri } from './types'
import { num } from '../lib/i18n'

/**
 * Maths is generated, so every quiz has fresh numbers (siblings and
 * classmates won't get identical questions). Each grade has more generators
 * than a quiz needs; a quiz draws distinct ones.
 */

const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
const pickOne = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const B = (n: number) => num(n, 'bn')
const t = (en: string, hi: string, bn: string): Tri => ({ en, hi, bn })

let seq = 0
const nq = (answer: number, prompt: Tri, explain?: Tri): Question => ({ id: `maths-${++seq}`, kind: 'number', prompt, answer, explain })
const pickBigger = (a: number, b: number, prompt: Tri): Question => {
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return {
    id: `maths-${++seq}`,
    kind: 'mcq',
    prompt,
    listed: true,
    answer: 0,
    choices: [hi, lo].map((n) => ({ text: t(String(n), String(n), B(n)), alt: [] })),
  }
}

type Gen = () => Question

const add = (a: number, b: number) =>
  nq(a + b, t(`What is ${a} plus ${b}?`, `${a} में ${b} जोड़ें तो कितना होगा?`, `${B(a)}-এর সঙ্গে ${B(b)} যোগ করলে কত হয়?`),
    t(`${a} plus ${b} is ${a + b}.`, `${a} जमा ${b} बराबर ${a + b}।`, `${B(a)} যোগ ${B(b)} সমান ${B(a + b)}।`))
const sub = (a: number, b: number) =>
  nq(a - b, t(`What is ${a} minus ${b}?`, `${a} में से ${b} घटाएँ तो कितना बचेगा?`, `${B(a)} থেকে ${B(b)} বাদ দিলে কত থাকে?`),
    t(`${a} minus ${b} is ${a - b}.`, `${a} घटा ${b} बराबर ${a - b}।`, `${B(a)} বিয়োগ ${B(b)} সমান ${B(a - b)}।`))
const mul = (a: number, b: number) =>
  nq(a * b, t(`What is ${a} times ${b}?`, `${a} गुणा ${b} कितना होता है?`, `${B(a)} গুণ ${B(b)} কত?`),
    t(`${a} times ${b} is ${a * b}.`, `${a} गुणा ${b} बराबर ${a * b}।`, `${B(a)} গুণ ${B(b)} সমান ${B(a * b)}।`))
const div = (a: number, b: number) =>
  nq(a / b, t(`What is ${a} divided by ${b}?`, `${a} को ${b} से भाग दें तो कितना आएगा?`, `${B(a)}-কে ${B(b)} দিয়ে ভাগ করলে কত হয়?`),
    t(`${b} times ${a / b} is ${a}, so the answer is ${a / b}.`, `${b} गुणा ${a / b} बराबर ${a} होता है, इसलिए जवाब ${a / b} है।`, `${B(b)} গুণ ${B(a / b)} সমান ${B(a)}, তাই উত্তর ${B(a / b)}।`))

const GENERATORS: Record<Grade, Gen[]> = {
  2: [
    () => add(r(11, 40), r(2, 9)),
    () => sub(r(20, 60), r(2, 9)),
    () => {
      const n = r(19, 98)
      return nq(n + 1, t(`Which number comes just after ${n}?`, `${n} के ठीक बाद कौन सी संख्या आती है?`, `${B(n)}-এর ঠিক পরের সংখ্যা কোনটি?`),
        t(`After ${n} comes ${n + 1}.`, `${n} के बाद ${n + 1} आता है।`, `${B(n)}-এর পরে আসে ${B(n + 1)}।`))
    },
    () => {
      const n = r(21, 99)
      return nq(n - 1, t(`Which number comes just before ${n}?`, `${n} से ठीक पहले कौन सी संख्या आती है?`, `${B(n)}-এর ঠিক আগের সংখ্যা কোনটি?`),
        t(`Just before ${n} is ${n - 1}.`, `${n} से पहले ${n - 1} आता है।`, `${B(n)}-এর আগে আসে ${B(n - 1)}।`))
    },
    () => {
      const s = pickOne([2, 5, 10])
      const a = s * r(1, 5)
      const xs = [a, a + s, a + 2 * s]
      return nq(a + 3 * s,
        t(`Count with me: ${xs.join(', ')}. What comes next?`, `मेरे साथ गिनो: ${xs.join(', ')}। आगे क्या आएगा?`, `আমার সঙ্গে গোনো: ${xs.map(B).join(', ')}। এরপর কী আসবে?`),
        t(`We add ${s} each time, so next is ${a + 3 * s}.`, `हर बार ${s} जुड़ रहा है, तो अगला ${a + 3 * s} है।`, `প্রতিবার ${B(s)} করে বাড়ছে, তাই পরেরটা ${B(a + 3 * s)}।`))
    },
    () => {
      const a = r(3, 9), b = r(2, 9)
      return nq(a + b,
        t(`Riya has ${a} mangoes. Her friend gives her ${b} more. How many mangoes does Riya have now?`,
          `रिया के पास ${a} आम हैं। उसकी सहेली ने उसे ${b} आम और दिए। अब रिया के पास कितने आम हैं?`,
          `রিয়ার কাছে ${B(a)}টা আম আছে। ওর বন্ধু আরও ${B(b)}টা আম দিল। এখন রিয়ার কাছে কটা আম?`),
        t(`${a} plus ${b} is ${a + b}.`, `${a} जमा ${b} बराबर ${a + b}।`, `${B(a)} যোগ ${B(b)} সমান ${B(a + b)}।`))
    },
    () => {
      const n = r(5, 25)
      return nq(2 * n, t(`What is double ${n}?`, `${n} का दोगुना कितना होता है?`, `${B(n)}-এর দ্বিগুণ কত?`),
        t(`Double means two times: ${n} plus ${n} is ${2 * n}.`, `दोगुना मतलब दो बार: ${n} जमा ${n} बराबर ${2 * n}।`, `দ্বিগুণ মানে দুবার: ${B(n)} যোগ ${B(n)} সমান ${B(2 * n)}।`))
    },
    () => {
      const a = r(11, 99)
      let b = r(11, 99)
      while (b === a || Math.floor(b / 10) === Math.floor(a / 10)) b = r(11, 99)
      return pickBigger(a, b, t(`Which number is bigger: ${a} or ${b}?`, `कौन सी संख्या बड़ी है: ${a} या ${b}?`, `কোন সংখ্যাটা বড়: ${B(a)} নাকি ${B(b)}?`))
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
        t(`${b * q} divided by ${b} is ${q}.`, `${b * q} भाग ${b} बराबर ${q}।`, `${B(b * q)} ভাগ ${B(b)} সমান ${B(q)}।`))
    },
    () => {
      const p = r(5, 15), k = r(2, 5)
      return nq(p * k, t(`One pencil costs ${p} rupees. How much do ${k} pencils cost?`,
        `एक पेंसिल ${p} रुपये की है। ${k} पेंसिलें कितने रुपये की होंगी?`,
        `একটা পেন্সিলের দাম ${B(p)} টাকা। ${B(k)}টা পেন্সিলের দাম কত?`),
        t(`${p} times ${k} is ${p * k} rupees.`, `${p} गुणा ${k} बराबर ${p * k} रुपये।`, `${B(p)} গুণ ${B(k)} সমান ${B(p * k)} টাকা।`))
    },
    () => {
      const n = 2 * r(5, 40)
      return nq(n / 2, t(`What is half of ${n}?`, `${n} का आधा कितना है?`, `${B(n)}-এর অর্ধেক কত?`),
        t(`Half of ${n} is ${n / 2}.`, `${n} का आधा ${n / 2} है।`, `${B(n)}-এর অর্ধেক ${B(n / 2)}।`))
    },
    () => {
      const k = r(2, 4)
      return nq(7 * k, t(`How many days are there in ${k} weeks?`, `${k} हफ़्तों में कितने दिन होते हैं?`, `${B(k)} সপ্তাহে কত দিন?`),
        t(`A week has 7 days, so ${k} weeks have ${7 * k} days.`, `एक हफ़्ते में 7 दिन, तो ${k} हफ़्तों में ${7 * k} दिन।`, `এক সপ্তাহে ৭ দিন, তাই ${B(k)} সপ্তাহে ${B(7 * k)} দিন।`))
    },
    () => {
      const d = [r(1, 9), r(0, 9), r(0, 9)]
      while (d[1] === d[0] || d[1] === d[2] || d[0] === d[2]) { d[1] = r(0, 9); d[2] = r(0, 9) }
      const n = d[0] * 100 + d[1] * 10 + d[2]
      return nq(d[1], t(`In the number ${n}, which digit is in the tens place?`, `संख्या ${n} में दहाई के स्थान पर कौन सा अंक है?`, `${B(n)} সংখ্যাটিতে দশকের ঘরে কোন অঙ্ক আছে?`),
        t(`${n} is ${d[0]} hundreds, ${d[1]} tens and ${d[2]} ones.`, `${n} में ${d[0]} सैकड़ा, ${d[1]} दहाई और ${d[2]} इकाई है।`, `${B(n)}-এ ${B(d[0])} শতক, ${B(d[1])} দশক আর ${B(d[2])} একক।`))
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
        t(`One hour has 60 minutes, so ${h} hours have ${60 * h}.`, `एक घंटे में 60 मिनट, तो ${h} घंटों में ${60 * h} मिनट।`, `এক ঘণ্টায় ৬০ মিনিট, তাই ${B(h)} ঘণ্টায় ${B(60 * h)} মিনিট।`))
    },
    () => {
      const s = r(3, 15)
      return nq(4 * s, t(`Each side of a square is ${s} centimetres. What is its perimeter in centimetres?`,
        `एक वर्ग की हर भुजा ${s} सेंटीमीटर है। उसका परिमाप कितने सेंटीमीटर है?`,
        `একটি বর্গক্ষেত্রের প্রতিটি বাহু ${B(s)} সেন্টিমিটার। তার পরিসীমা কত সেন্টিমিটার?`),
        t(`A square has 4 equal sides: 4 times ${s} is ${4 * s}.`, `वर्ग की 4 बराबर भुजाएँ: 4 गुणा ${s} बराबर ${4 * s}।`, `বর্গক্ষেত্রের ৪টি সমান বাহু: ৪ গুণ ${B(s)} সমান ${B(4 * s)}।`))
    },
    () => {
      const n = 4 * r(3, 20)
      return nq(n / 4, t(`What is one quarter of ${n}?`, `${n} का एक-चौथाई कितना है?`, `${B(n)}-এর এক-চতুর্থাংশ কত?`),
        t(`Split ${n} into 4 equal parts: each part is ${n / 4}.`, `${n} के 4 बराबर हिस्से: हर हिस्सा ${n / 4}।`, `${B(n)}-কে ৪ সমান ভাগে ভাগ করলে প্রতিটি ${B(n / 4)}।`))
    },
    () => add(r(101, 499), 100 * r(1, 4) + 10 * r(1, 9)),
    () => {
      const rows = r(4, 9), seats = r(3, 8)
      return nq(rows * seats, t(`A bus has ${rows} rows with ${seats} seats in each row. How many seats are there in all?`,
        `एक बस में ${rows} कतारें हैं और हर कतार में ${seats} सीटें हैं। कुल कितनी सीटें हैं?`,
        `একটা বাসে ${B(rows)}টা সারি, প্রতি সারিতে ${B(seats)}টা আসন। মোট কটা আসন?`),
        t(`${rows} times ${seats} is ${rows * seats}.`, `${rows} गुणा ${seats} बराबर ${rows * seats}।`, `${B(rows)} গুণ ${B(seats)} সমান ${B(rows * seats)}।`))
    },
    () => {
      const k = r(3, 9)
      return nq(4 * k, t(`How many legs do ${k} cows have altogether?`, `${k} गायों के कुल कितने पैर होते हैं?`, `${B(k)}টা গরুর মোট কটা পা?`),
        t(`Each cow has 4 legs: 4 times ${k} is ${4 * k}.`, `हर गाय के 4 पैर: 4 गुणा ${k} बराबर ${4 * k}।`, `প্রতিটি গরুর ৪টি পা: ৪ গুণ ${B(k)} সমান ${B(4 * k)}।`))
    },
  ],
  5: [
    () => {
      const p = pickOne([10, 20, 25, 50])
      const n = pickOne(p === 25 ? [40, 80, 120, 200, 360] : [30, 60, 80, 150, 240, 400])
      const a = (p * n) / 100
      return nq(a, t(`What is ${p} percent of ${n}?`, `${n} का ${p} प्रतिशत कितना है?`, `${B(n)}-এর ${B(p)} শতাংশ কত?`),
        t(`${p} percent means ${p} out of every 100, so it is ${a}.`, `${p} प्रतिशत मतलब हर 100 में ${p}, तो जवाब ${a}।`, `${B(p)} শতাংশ মানে প্রতি ১০০-তে ${B(p)}, তাই উত্তর ${B(a)}।`))
    },
    () => {
      const l = r(4, 15), w = r(3, 10)
      return nq(l * w, t(`A rectangle is ${l} metres long and ${w} metres wide. What is its area in square metres?`,
        `एक आयत ${l} मीटर लंबा और ${w} मीटर चौड़ा है। उसका क्षेत्रफल कितने वर्ग मीटर है?`,
        `একটি আয়তক্ষেত্র ${B(l)} মিটার লম্বা আর ${B(w)} মিটার চওড়া। তার ক্ষেত্রফল কত বর্গমিটার?`),
        t(`Area is length times width: ${l} times ${w} is ${l * w}.`, `क्षेत्रफल = लंबाई गुणा चौड़ाई: ${l} गुणा ${w} बराबर ${l * w}।`, `ক্ষেত্রফল = দৈর্ঘ্য গুণ প্রস্থ: ${B(l)} গুণ ${B(w)} সমান ${B(l * w)}।`))
    },
    () => {
      const m = r(10, 30), d = r(2, 6)
      const xs = [m - d, m, m + d]
      return nq(m, t(`What is the average of ${xs.join(', ')}?`, `${xs.join(', ')} का औसत कितना है?`, `${xs.map(B).join(', ')}-এর গড় কত?`),
        t(`Add them to get ${3 * m}, then divide by 3: ${m}.`, `इनका जोड़ ${3 * m} है, 3 से भाग देने पर ${m}।`, `যোগফল ${B(3 * m)}, ৩ দিয়ে ভাগ করলে ${B(m)}।`))
    },
    () => mul(r(12, 40), pickOne([5, 11, 25])),
    () => {
      const p = r(4, 20), k = r(2, 6)
      let m = r(3, 9)
      while (m === k) m = r(3, 9)
      return nq(p * m, t(`${k} notebooks cost ${p * k} rupees. How much do ${m} notebooks cost?`,
        `${k} कॉपियों की कीमत ${p * k} रुपये है। ${m} कॉपियों की कीमत कितनी होगी?`,
        `${B(k)}টা খাতার দাম ${B(p * k)} টাকা। ${B(m)}টা খাতার দাম কত?`),
        t(`One notebook costs ${p}, so ${m} cost ${p * m}.`, `एक कॉपी ${p} की, तो ${m} कॉपियाँ ${p * m} की।`, `একটা খাতার দাম ${B(p)}, তাই ${B(m)}টার দাম ${B(p * m)}।`))
    },
    () => {
      const n = r(4, 15)
      return nq(n * n, t(`What is ${n} squared, that is ${n} times ${n}?`, `${n} का वर्ग, यानी ${n} गुणा ${n}, कितना होता है?`, `${B(n)}-এর বর্গ, মানে ${B(n)} গুণ ${B(n)}, কত?`),
        t(`${n} times ${n} is ${n * n}.`, `${n} गुणा ${n} बराबर ${n * n}।`, `${B(n)} গুণ ${B(n)} সমান ${B(n * n)}।`))
    },
    () => {
      const k = r(2, 4)
      return nq(24 * k, t(`How many hours are there in ${k} days?`, `${k} दिनों में कितने घंटे होते हैं?`, `${B(k)} দিনে কত ঘণ্টা?`),
        t(`A day has 24 hours: 24 times ${k} is ${24 * k}.`, `एक दिन में 24 घंटे: 24 गुणा ${k} बराबर ${24 * k}।`, `এক দিনে ২৪ ঘণ্টা: ২৪ গুণ ${B(k)} সমান ${B(24 * k)}।`))
    },
    () => {
      const a = r(2, 5)
      const xs = [a, a * 2, a * 4, a * 8]
      return nq(a * 16, t(`Find the pattern: ${xs.join(', ')}. What comes next?`, `पैटर्न पहचानो: ${xs.join(', ')}। आगे क्या आएगा?`, `ধারাটা খোঁজো: ${xs.map(B).join(', ')}। এরপর কী?`),
        t(`Each number doubles, so next is ${a * 16}.`, `हर संख्या दोगुनी हो रही है, तो अगली ${a * 16}।`, `প্রতিটি সংখ্যা দ্বিগুণ হচ্ছে, তাই পরেরটা ${B(a * 16)}।`))
    },
  ],
  6: [
    () => {
      const x = r(2, 9), b = r(3, 15)
      const a = b - x
      return nq(a, t(`What is minus ${x} plus ${b}?`, `माइनस ${x} में ${b} जोड़ें तो कितना होगा?`, `মাইনাস ${B(x)}-এর সঙ্গে ${B(b)} যোগ করলে কত হয়?`),
        t(`Start at minus ${x} and move ${b} steps up: ${a}.`, `माइनस ${x} से ${b} कदम आगे जाएँ: ${a < 0 ? 'माइनस ' + -a : a}।`, `মাইনাস ${B(x)} থেকে ${B(b)} ধাপ এগোলে: ${a < 0 ? 'মাইনাস ' + B(-a) : B(a)}।`))
    },
    () => {
      const [a, b, h] = pickOne([[12, 18, 6], [16, 24, 8], [15, 25, 5], [14, 21, 7], [18, 27, 9], [20, 30, 10], [24, 36, 12], [9, 12, 3]])
      return nq(h, t(`What is the HCF of ${a} and ${b}?`, `${a} और ${b} का महत्तम समापवर्तक, यानी HCF, क्या है?`, `${B(a)} আর ${B(b)}-এর গসাগু কত?`),
        t(`${h} is the biggest number that divides both ${a} and ${b}.`, `${h} वह सबसे बड़ी संख्या है जो ${a} और ${b} दोनों को पूरा बाँटती है।`, `${B(h)} হলো সবচেয়ে বড় সংখ্যা যা ${B(a)} আর ${B(b)} দুটোকেই ভাগ করে।`))
    },
    () => {
      const [a, b, l] = pickOne([[4, 6, 12], [6, 8, 24], [3, 5, 15], [6, 9, 18], [4, 10, 20], [8, 12, 24], [5, 6, 30]])
      return nq(l, t(`What is the LCM of ${a} and ${b}?`, `${a} और ${b} का लघुत्तम समापवर्त्य, यानी LCM, क्या है?`, `${B(a)} আর ${B(b)}-এর লসাগু কত?`),
        t(`${l} is the smallest number in both the ${a} and ${b} tables.`, `${l} वह सबसे छोटी संख्या है जो ${a} और ${b} दोनों के पहाड़े में आती है।`, `${B(l)} হলো সবচেয়ে ছোট সংখ্যা যা ${B(a)} আর ${B(b)} দুটোর নামতাতেই আছে।`))
    },
    () => {
      const n = r(4, 15)
      return nq(n, t(`What is the square root of ${n * n}?`, `${n * n} का वर्गमूल कितना है?`, `${B(n * n)}-এর বর্গমূল কত?`),
        t(`${n} times ${n} is ${n * n}.`, `${n} गुणा ${n} बराबर ${n * n}।`, `${B(n)} গুণ ${B(n)} সমান ${B(n * n)}।`))
    },
    () => {
      const [p, q] = pickOne([[1, 2], [2, 3], [3, 2], [1, 3], [3, 4]])
      const k = r(3, 8)
      const total = (p + q) * k
      return nq(p * k, t(`Share ${total} sweets between two friends in the ratio ${p} to ${q}. How many sweets does the first friend get?`,
        `${total} मिठाइयाँ दो दोस्तों में ${p} और ${q} के अनुपात में बाँटनी हैं। पहले दोस्त को कितनी मिलेंगी?`,
        `${B(total)}টা মিষ্টি দুই বন্ধুর মধ্যে ${B(p)} আর ${B(q)} অনুপাতে ভাগ করতে হবে। প্রথম বন্ধু কটা পাবে?`),
        t(`There are ${p + q} parts of ${k} each, so the first friend gets ${p * k}.`, `कुल ${p + q} हिस्से, हर हिस्सा ${k}, तो पहले को ${p * k}।`, `মোট ${B(p + q)} ভাগ, প্রতি ভাগে ${B(k)}, তাই প্রথম জন পাবে ${B(p * k)}।`))
    },
    () => {
      const a = r(2, 9), b = r(2, 6), c = r(2, 6)
      return nq(a + b * c, t(`What is ${a} plus ${b} times ${c}? Remember, multiply first.`, `${a} जमा ${b} गुणा ${c} कितना होगा? याद रहे, पहले गुणा।`, `${B(a)} যোগ ${B(b)} গুণ ${B(c)} কত? মনে রেখো, আগে গুণ।`),
        t(`${b} times ${c} is ${b * c}, plus ${a} is ${a + b * c}.`, `${b} गुणा ${c} बराबर ${b * c}, उसमें ${a} जोड़ें तो ${a + b * c}।`, `${B(b)} গুণ ${B(c)} সমান ${B(b * c)}, তার সঙ্গে ${B(a)} যোগ করলে ${B(a + b * c)}।`))
    },
    () => {
      const price = 100 * r(2, 9), p = pickOne([10, 20, 25, 50])
      const a = price - (price * p) / 100
      return nq(a, t(`A toy costs ${price} rupees. There is ${p} percent off. What is the new price in rupees?`,
        `एक खिलौने की कीमत ${price} रुपये है। उस पर ${p} प्रतिशत छूट है। अब कितने रुपये देने होंगे?`,
        `একটা খেলনার দাম ${B(price)} টাকা। তাতে ${B(p)} শতাংশ ছাড়। এখন দাম কত টাকা?`),
        t(`${p} percent of ${price} is ${price - a}, so the price is ${a}.`, `${price} का ${p} प्रतिशत ${price - a} है, तो कीमत ${a}।`, `${B(price)}-এর ${B(p)} শতাংশ ${B(price - a)}, তাই দাম ${B(a)}।`))
    },
    () => {
      const prime = pickOne([13, 17, 19, 23, 29, 31])
      const others = [15, 21, 27, 33, 35, 39, 49, 51].sort(() => Math.random() - 0.5).slice(0, 2)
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
      }
    },
    () => {
      const l = r(5, 15), w = r(3, 9)
      return nq(2 * (l + w), t(`A garden is ${l} metres long and ${w} metres wide. How many metres of fence go all around it?`,
        `एक बगीचा ${l} मीटर लंबा और ${w} मीटर चौड़ा है। उसके चारों ओर कितने मीटर बाड़ लगेगी?`,
        `একটা বাগান ${B(l)} মিটার লম্বা আর ${B(w)} মিটার চওড়া। চারপাশে কত মিটার বেড়া লাগবে?`),
        t(`Perimeter is 2 times (${l} plus ${w}), which is ${2 * (l + w)}.`, `परिमाप = 2 गुणा (${l} जमा ${w}) = ${2 * (l + w)}।`, `পরিসীমা = ২ গুণ (${B(l)} যোগ ${B(w)}) = ${B(2 * (l + w))}।`))
    },
  ],
}

export function mathsQuestions(grade: Grade, count: number): Question[] {
  const gens = [...GENERATORS[grade]].sort(() => Math.random() - 0.5)
  const out: Question[] = []
  for (let i = 0; i < count; i++) out.push(gens[i % gens.length]())
  return out
}
