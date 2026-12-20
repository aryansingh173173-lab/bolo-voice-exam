import type { SubjectId, Tri } from './types'

/**
 * One fascinating fact per subject, said by that subject's Acharya right after the child
 * picks it (lib/runner.ts meet()): true, short, and the kind of thing a child of 7–11 will
 * want to tell someone at dinner. A random one each time.
 */
export const WONDERS: Record<SubjectId, Tri[]> = {
  maths: [
    {
      en: 'Did you know? Zero was first used as a number in India. Without zero, we could not write 10, 100 or 1000 the way we do!',
      hi: 'क्या तुम्हें पता है? शून्य को एक संख्या की तरह सबसे पहले भारत में इस्तेमाल किया गया। शून्य के बिना 10, 100 या 1000 ऐसे लिखना मुमकिन ही नहीं था!',
      bn: 'জানো কি? শূন্যকে একটা সংখ্যা হিসেবে প্রথম ব্যবহার করা হয়েছিল ভারতে। শূন্য ছাড়া ১০, ১০০ বা ১০০০ এভাবে লেখাই যেত না!',
    },
    {
      en: 'Did you know? Our way of writing every number with just ten digits, 0 to 9, began in India and then travelled all over the world.',
      hi: 'क्या तुम्हें पता है? 0 से 9 तक, सिर्फ़ दस अंकों से हर संख्या लिखने का तरीका भारत में शुरू हुआ, और फिर पूरी दुनिया में फैल गया।',
      bn: 'জানো কি? ০ থেকে ৯, মাত্র দশটা অঙ্ক দিয়ে সব সংখ্যা লেখার নিয়ম শুরু হয়েছিল ভারতে, তারপর তা ছড়িয়ে পড়ে সারা পৃথিবীতে।',
    },
    {
      en: 'Bees build their honeycomb out of six-sided shapes called hexagons. They fit together perfectly, with no gaps in between.',
      hi: 'मधुमक्खियाँ अपना छत्ता छह भुजाओं वाली आकृतियों से बनाती हैं, जिन्हें षट्भुज कहते हैं। ये आपस में ऐसे जुड़ती हैं कि बीच में कोई जगह खाली नहीं रहती।',
      bn: 'মৌমাছিরা ছয় বাহুওয়ালা আকার দিয়ে মৌচাক বানায়, এদের বলে ষড়ভুজ। এগুলো এমনভাবে জুড়ে থাকে যে মাঝে একটুও ফাঁক থাকে না।',
    },
    {
      en: 'Here is a magic pattern: 11 times 11 is 121, and 111 times 111 is 12321. The digits climb up and come back down, like a little hill!',
      hi: 'एक जादुई क्रम सुनो: 11 गुणा 11 होता है 121, और 111 गुणा 111 होता है 12321। अंक ऊपर चढ़ते हैं और फिर नीचे उतरते हैं, एक छोटी पहाड़ी की तरह!',
      bn: 'একটা মজার নকশা শোনো: ১১ গুণ ১১ হয় ১২১, আর ১১১ গুণ ১১১ হয় ১২৩২১। অঙ্কগুলো উপরে ওঠে আবার নেমে আসে, ঠিক একটা ছোট্ট পাহাড়ের মতো!',
    },
    {
      en: 'Did you know? Add all the numbers from 1 to 100 and you get 5050. The trick: 1 plus 100, 2 plus 99, and so on, each pair makes 101!',
      hi: 'क्या तुम्हें पता है? 1 से 100 तक की सारी संख्याएँ जोड़ो तो 5050 आता है। तरकीब यह है: 1 और 100, 2 और 99, ऐसे हर जोड़ी का जोड़ 101 है!',
      bn: 'জানো কি? ১ থেকে ১০০ পর্যন্ত সব সংখ্যা যোগ করলে হয় ৫০৫০। কৌশলটা হল: ১ আর ১০০, ২ আর ৯৯, এভাবে প্রতিটা জোড়ার যোগফল ১০১!',
    },
    {
      en: 'A snowflake almost always has six arms. Look closely, and the pattern on each arm is nearly the same, like a careful drawing!',
      hi: 'बर्फ़ के फाहे में लगभग हमेशा छह भुजाएँ होती हैं। ध्यान से देखो तो हर भुजा का नमूना लगभग एक जैसा होता है, जैसे किसी ने सँभालकर बनाया हो!',
      bn: 'তুষারকণার প্রায় সবসময় ছটা বাহু থাকে। ভালো করে দেখলে প্রতিটা বাহুর নকশা প্রায় একই রকম, যেন কেউ যত্ন করে এঁকেছে!',
    },
    {
      en: 'Multiply 9 by any number from 1 to 10, then add the digits of the answer. You always get 9! Like 9 times 7 is 63, and 6 plus 3 is 9.',
      hi: '9 को 1 से 10 तक की किसी भी संख्या से गुणा करो, फिर जवाब के अंक जोड़ो। हमेशा 9 ही आएगा! जैसे 9 गुणा 7 है 63, और 6 और 3 मिलकर 9।',
      bn: '৯-কে ১ থেকে ১০-এর যে কোনো সংখ্যা দিয়ে গুণ করো, তারপর উত্তরের অঙ্কগুলো যোগ করো। সবসময় ৯ হবে! যেমন ৯ গুণ ৭ হয় ৬৩, আর ৬ যোগ ৩ হয় ৯।',
    },
    {
      en: 'Srinivasa Ramanujan from India could see secrets in numbers. He spotted that 1729 is the smallest number made by adding two cubes in two ways!',
      hi: 'भारत के श्रीनिवास रामानुजन को संख्याओं में छिपे राज़ दिख जाते थे। उन्होंने देखा कि 1729 सबसे छोटी संख्या है जो दो घनों को जोड़कर दो अलग तरीकों से बनती है!',
      bn: 'ভারতের শ্রীনিবাস রামানুজন সংখ্যার মধ্যে লুকোনো রহস্য দেখতে পেতেন। তিনি দেখেছিলেন, ১৭২৯ হল সবচেয়ে ছোট সংখ্যা যা দুটো ঘন যোগ করে দুভাবে তৈরি করা যায়!',
    },
    {
      en: 'Did you know? There is no biggest number. Think of any number at all, and you can always add one more!',
      hi: 'क्या तुम्हें पता है? सबसे बड़ी संख्या जैसी कोई चीज़ है ही नहीं। कोई भी संख्या सोचो, उसमें हमेशा एक और जोड़ा जा सकता है!',
      bn: 'জানো কি? সবচেয়ে বড় সংখ্যা বলে কিছু নেই। যে কোনো সংখ্যা ভাবো, তার সঙ্গে সবসময় আরও এক যোগ করা যায়!',
    },
    {
      en: 'Did you know? The distance around any circle is a little more than three times the distance across it. That is true for every circle, big or small!',
      hi: 'क्या तुम्हें पता है? किसी भी गोल घेरे के चारों ओर की लंबाई, उसके आर-पार की लंबाई के तीन गुने से थोड़ी ज़्यादा होती है। घेरा छोटा हो या बड़ा, यह हमेशा सच है!',
      bn: 'জানো কি? যে কোনো বৃত্তের চারপাশের মাপ তার এপার-ওপারের মাপের তিন গুণের একটু বেশি। বৃত্ত ছোট হোক বা বড়, এটা সবসময় সত্যি!',
    },
  ],
  physics: [
    {
      en: 'Did you know? A bolt of lightning is hotter than the surface of the Sun!',
      hi: 'क्या तुम्हें पता है? आसमान में चमकने वाली बिजली सूरज की सतह से भी ज़्यादा गर्म होती है!',
      bn: 'জানো কি? আকাশের বাজ সূর্যের উপরিভাগের চেয়েও বেশি গরম!',
    },
    {
      en: 'Space is completely silent. Sound needs air or water to travel through, and space has no air to carry it.',
      hi: 'अंतरिक्ष में बिल्कुल सन्नाटा होता है। आवाज़ को चलने के लिए हवा या पानी चाहिए, और अंतरिक्ष में हवा है ही नहीं।',
      bn: 'মহাকাশ একদম নিস্তব্ধ। শব্দকে চলতে হলে বাতাস বা জল লাগে, আর মহাকাশে বাতাসই নেই।',
    },
    {
      en: 'Did you know? Sunlight takes about eight minutes to reach us. The sunshine on your face left the Sun eight minutes ago!',
      hi: 'क्या तुम्हें पता है? सूरज की रोशनी को हम तक पहुँचने में लगभग आठ मिनट लगते हैं। चेहरे पर पड़ती धूप आठ मिनट पहले सूरज से चली थी!',
      bn: 'জানো কি? সূর্যের আলো আমাদের কাছে পৌঁছতে প্রায় আট মিনিট লাগে। মুখে যে রোদ পড়ছে, তা আট মিনিট আগে সূর্য থেকে রওনা দিয়েছিল!',
    },
    {
      en: 'Light is the fastest thing there is. In just one second, it could go around the Earth more than seven times!',
      hi: 'रोशनी से तेज़ कुछ भी नहीं चलता। सिर्फ़ एक सेकंड में वह धरती के सात से ज़्यादा चक्कर लगा सकती है!',
      bn: 'আলোর চেয়ে জোরে কিছুই চলে না। মাত্র এক সেকেন্ডে আলো পৃথিবীকে সাতবারেরও বেশি পাক দিতে পারে!',
    },
    {
      en: 'On the Moon, everyone weighs only about one sixth of what they weigh on Earth. You could jump much higher there!',
      hi: 'चाँद पर हर किसी का वज़न धरती के वज़न का बस छठा हिस्सा रह जाता है। वहाँ बहुत ऊँची छलाँग लगाई जा सकती है!',
      bn: 'চাঁদে সবার ওজন পৃথিবীর ওজনের মাত্র ছয় ভাগের এক ভাগ। সেখানে অনেক উঁচুতে লাফানো যায়!',
    },
    {
      en: 'Sunlight looks white, but it is really a mix of many colours. When it passes through raindrops, the colours spread out into a rainbow.',
      hi: 'धूप सफ़ेद दिखती है, पर असल में उसमें बहुत सारे रंग मिले हुए हैं। बारिश की बूँदों से गुज़रकर यही रंग फैलकर इंद्रधनुष बन जाते हैं।',
      bn: 'রোদ সাদা দেখায়, কিন্তু আসলে তাতে অনেক রং মিশে থাকে। বৃষ্টির ফোঁটার মধ্যে দিয়ে গেলে সেই রংগুলোই ছড়িয়ে রামধনু হয়ে যায়।',
    },
    {
      en: 'Did you know? The Earth itself is a giant magnet. That is why a compass needle always turns to point north.',
      hi: 'क्या तुम्हें पता है? हमारी धरती खुद एक बहुत बड़ा चुंबक है। इसीलिए दिशा बताने वाले यंत्र की सुई हमेशा उत्तर की ओर घूम जाती है।',
      bn: 'জানো কি? আমাদের পৃথিবী নিজেই একটা বিশাল চুম্বক। তাই কম্পাসের কাঁটা সবসময় উত্তর দিকে ঘুরে যায়।',
    },
    {
      en: 'Most things shrink when they freeze, but water grows bigger. That is why ice floats, and fish can live under a frozen lake.',
      hi: 'ज़्यादातर चीज़ें जमने पर सिकुड़ती हैं, पर पानी जमकर फैल जाता है। इसीलिए बर्फ़ पानी पर तैरती है, और जमी हुई झील के नीचे मछलियाँ ज़िंदा रहती हैं।',
      bn: 'বেশিরভাগ জিনিস জমে গেলে ছোট হয়, কিন্তু জল জমলে বেড়ে যায়। তাই বরফ জলে ভাসে, আর জমে যাওয়া হ্রদের নিচে মাছেরা বেঁচে থাকে।',
    },
    {
      en: 'Did you know? Lightning and thunder happen together, but we see the flash first, because light travels much faster than sound.',
      hi: 'क्या तुम्हें पता है? बिजली का चमकना और बादल का गरजना एक साथ होता है, पर चमक पहले दिखती है, क्योंकि रोशनी आवाज़ से कहीं ज़्यादा तेज़ चलती है।',
      bn: 'জানো কি? বিদ্যুৎ চমকানো আর মেঘ ডাকা একসঙ্গেই হয়, কিন্তু ঝলকটা আগে দেখা যায়, কারণ আলো শব্দের চেয়ে অনেক জোরে চলে।',
    },
    {
      en: 'Did you know? The footprints astronauts left on the Moon are still there. With no wind or rain to wipe them away, they can last a very long time.',
      hi: 'क्या तुम्हें पता है? अंतरिक्ष यात्रियों के चाँद पर छोड़े पैरों के निशान आज भी वहीं हैं। वहाँ न हवा है न बारिश, जो उन्हें मिटा सके।',
      bn: 'জানো কি? মহাকাশচারীদের চাঁদে রেখে আসা পায়ের ছাপ আজও সেখানে আছে। সেখানে হাওয়া বা বৃষ্টি নেই যে মুছে দেবে।',
    },
  ],
  chemistry: [
    {
      en: 'Did you know? Honey never goes bad if the jar is kept closed. Honey thousands of years old has been found in ancient Egyptian tombs!',
      hi: 'क्या तुम्हें पता है? शहद को बंद करके रखा जाए तो वह कभी खराब नहीं होता। मिस्र के पुराने मक़बरों में हज़ारों साल पुराना शहद मिला है!',
      bn: 'জানো কি? মুখ বন্ধ করে রাখলে মধু কখনো নষ্ট হয় না। মিশরের প্রাচীন সমাধিতে হাজার হাজার বছরের পুরনো মধু পাওয়া গেছে!',
    },
    {
      en: 'Did you know? Water is made of two gases joined together, hydrogen and oxygen. Two invisible gases make something we can drink!',
      hi: 'क्या तुम्हें पता है? पानी दो गैसों से मिलकर बना है, हाइड्रोजन और ऑक्सीजन। आँख से न दिखने वाली दो गैसें मिलकर पीने का पानी बना देती हैं!',
      bn: 'জানো কি? জল তৈরি হয় দুটো গ্যাস মিলে, হাইড্রোজেন আর অক্সিজেন। চোখে দেখা যায় না এমন দুটো গ্যাস মিলে তৈরি হয় খাওয়ার জল!',
    },
    {
      en: 'A shining diamond and the black graphite inside your pencil are made of the very same thing: carbon!',
      hi: 'चमकता हीरा और पेंसिल के अंदर का काला ग्रेफ़ाइट, दोनों एक ही चीज़ से बने हैं: कार्बन से!',
      bn: 'ঝকঝকে হীরে আর পেনসিলের ভেতরের কালো গ্রাফাইট, দুটোই একই জিনিসে তৈরি: কার্বন!',
    },
    {
      en: 'Iron slowly turns into reddish-brown rust when air and water touch it. That is why a bicycle left out in the rain gets rusty.',
      hi: 'हवा और पानी लगने से लोहा धीरे-धीरे लाल-भूरे जंग में बदल जाता है। इसीलिए बारिश में छूटी साइकिल पर जंग लग जाती है।',
      bn: 'বাতাস আর জলের ছোঁয়ায় লোহা আস্তে আস্তে লালচে-বাদামি মরচেতে বদলে যায়। তাই বৃষ্টিতে পড়ে থাকা সাইকেলে মরচে ধরে।',
    },
    {
      en: 'Did you know? The air around us is not mostly oxygen. Most of it is a gas called nitrogen!',
      hi: 'क्या तुम्हें पता है? हमारे चारों ओर की हवा में सबसे ज़्यादा ऑक्सीजन नहीं है। सबसे ज़्यादा है नाइट्रोजन नाम की गैस!',
      bn: 'জানো কি? আমাদের চারপাশের বাতাসের বেশিরভাগটা অক্সিজেন নয়। বেশিরভাগটাই নাইট্রোজেন নামের একটা গ্যাস!',
    },
    {
      en: 'Gold never rusts and never loses its shine. That is why gold ornaments made long, long ago still glitter today.',
      hi: 'सोने पर कभी जंग नहीं लगता और उसकी चमक कभी नहीं जाती। इसीलिए बहुत पुराने ज़माने के सोने के गहने आज भी चमकते हैं।',
      bn: 'সোনায় কখনো মরচে ধরে না, তার চমকও যায় না। তাই অনেক অনেক কাল আগের সোনার গয়না আজও ঝলমল করে।',
    },
    {
      en: 'Did you know? Rub a little soap on a turmeric stain and it turns red! Turmeric changes colour when it meets soap.',
      hi: 'क्या तुम्हें पता है? हल्दी के दाग पर थोड़ा साबुन लगाओ तो वह लाल हो जाता है! साबुन मिलते ही हल्दी का रंग बदल जाता है।',
      bn: 'জানো কি? হলুদের দাগে একটু সাবান ঘষলে দাগটা লাল হয়ে যায়! সাবানের ছোঁয়ায় হলুদের রং বদলে যায়।',
    },
    {
      en: 'A lot of our salt comes from the sea. Seawater is kept in the hot sun until the water dries up, and only the salt is left.',
      hi: 'हमारा बहुत सारा नमक समुद्र से आता है। समुद्र का पानी तेज़ धूप में रखा जाता है, पानी सूख जाता है और बस नमक बचता है।',
      bn: 'আমাদের অনেকটা নুন আসে সমুদ্র থেকে। সমুদ্রের জল কড়া রোদে রেখে দেওয়া হয়, জল শুকিয়ে যায়, পড়ে থাকে শুধু নুন।',
    },
    {
      en: 'The bright colours in fireworks come from metals. Different metals burn with different colours, like red, green and blue.',
      hi: 'आतिशबाज़ी के चमकीले रंग धातुओं से आते हैं। अलग-अलग धातुएँ जलने पर अलग-अलग रंग देती हैं, जैसे लाल, हरा और नीला।',
      bn: 'আতশবাজির ঝলমলে রংগুলো আসে ধাতু থেকে। আলাদা আলাদা ধাতু পুড়লে আলাদা রং হয়, যেমন লাল, সবুজ আর নীল।',
    },
    {
      en: 'Did you know? Everything around you, even your own body, is made of tiny bits called atoms. They are too small to see under an ordinary microscope.',
      hi: 'क्या तुम्हें पता है? हमारे आस-पास की हर चीज़ परमाणु नाम के बहुत छोटे कणों से बनी है, हमारा शरीर भी। ये इतने छोटे हैं कि आम सूक्ष्मदर्शी से भी नहीं दिखते।',
      bn: 'জানো কি? আমাদের চারপাশের সবকিছু, এমনকি আমাদের শরীরও, পরমাণু নামের খুব ছোট্ট কণা দিয়ে তৈরি। এগুলো এত ছোট যে সাধারণ অণুবীক্ষণ যন্ত্রেও দেখা যায় না।',
    },
  ],
  biology: [
    {
      en: 'Did you know? An octopus has three hearts, and its blood is blue!',
      hi: 'क्या तुम्हें पता है? ऑक्टोपस के तीन दिल होते हैं, और उसका खून नीला होता है!',
      bn: 'জানো কি? অক্টোপাসের তিনটে হৃৎপিণ্ড, আর ওর রক্ত নীল!',
    },
    {
      en: 'A giraffe has just seven bones in its neck, the same number as you! Each of its neck bones is simply very, very long.',
      hi: 'जिराफ़ की गर्दन में बस सात हड्डियाँ होती हैं, उतनी ही जितनी हमारी गर्दन में! बस उसकी हर हड्डी बहुत लंबी होती है।',
      bn: 'জিরাফের গলায় মাত্র সাতটা হাড়, ঠিক আমাদের গলার মতোই! শুধু ওর প্রতিটা হাড় খুব খুব লম্বা।',
    },
    {
      en: 'An elephant’s trunk has no bones at all, just lots and lots of muscles. It can lift a heavy log and also pick up a single peanut!',
      hi: 'हाथी की सूँड में एक भी हड्डी नहीं होती, बस ढेर सारी माँसपेशियाँ होती हैं। सूँड से वह भारी लट्ठा भी उठा लेता है और एक मूँगफली भी!',
      bn: 'হাতির শুঁড়ে একটাও হাড় নেই, আছে অনেক অনেক পেশি। শুঁড় দিয়ে হাতি ভারী গুঁড়িও তোলে, আবার একটা চিনেবাদামও!',
    },
    {
      en: 'Plants make their own food from sunlight, air and water. And while they do it, they give out the fresh oxygen we breathe.',
      hi: 'पेड़-पौधे धूप, हवा और पानी से अपना खाना खुद बनाते हैं। और ऐसा करते हुए वे वह ऑक्सीजन छोड़ते हैं जिसमें हम साँस लेते हैं।',
      bn: 'গাছ রোদ, বাতাস আর জল দিয়ে নিজের খাবার নিজেই তৈরি করে। আর তা করতে গিয়ে ছেড়ে দেয় সেই অক্সিজেন, যা আমরা নিঃশ্বাসে নিই।',
    },
    {
      en: 'Did you know? A newborn baby has more bones than a grown-up! As the baby grows, some of those bones join together.',
      hi: 'क्या तुम्हें पता है? नए जन्मे बच्चे में बड़ों से ज़्यादा हड्डियाँ होती हैं! बच्चा जैसे-जैसे बढ़ता है, कुछ हड्डियाँ आपस में जुड़ जाती हैं।',
      bn: 'জানো কি? সদ্যোজাত শিশুর হাড় বড়দের চেয়ে বেশি! শিশু বড় হতে হতে কিছু হাড় একসঙ্গে জুড়ে যায়।',
    },
    {
      en: 'Did you know? Butterflies taste their food with their feet!',
      hi: 'क्या तुम्हें पता है? तितलियाँ अपने पैरों से खाने का स्वाद लेती हैं!',
      bn: 'জানো কি? প্রজাপতি পা দিয়ে খাবারের স্বাদ নেয়!',
    },
    {
      en: 'Did you know? No two people in the whole world have the same fingerprints, not even twins who look exactly alike!',
      hi: 'क्या तुम्हें पता है? पूरी दुनिया में किन्हीं भी दो लोगों की उँगलियों के निशान एक जैसे नहीं होते, हूबहू एक जैसे दिखने वाले जुड़वाँ बच्चों के भी नहीं!',
      bn: 'জানো কি? সারা পৃথিবীতে কোনো দুজন মানুষের আঙুলের ছাপ এক রকম হয় না, একদম একই রকম দেখতে যমজদেরও না!',
    },
    {
      en: 'A banyan tree sends roots down from its branches. The Great Banyan near Kolkata is just one tree, but it looks like a whole forest!',
      hi: 'बरगद का पेड़ अपनी डालियों से नीचे की ओर जड़ें भेजता है। कोलकाता के पास हावड़ा में एक बरगद अकेला पेड़ है, पर पूरे जंगल जैसा दिखता है!',
      bn: 'বটগাছ ডাল থেকে মাটির দিকে ঝুরি নামায়। কলকাতার কাছে, হাওড়ার শিবপুরের বিশাল বটগাছটা একটাই গাছ, অথচ দেখতে গোটা একটা জঙ্গলের মতো!',
    },
    {
      en: 'Did you know? The blue whale is the biggest animal that has ever lived on Earth, bigger than any dinosaur!',
      hi: 'क्या तुम्हें पता है? नीली व्हेल धरती पर अब तक का सबसे बड़ा जानवर है, किसी भी डायनासोर से भी बड़ा!',
      bn: 'জানো কি? নীল তিমি পৃথিবীতে এখনও পর্যন্ত সবচেয়ে বড় প্রাণী, যে কোনো ডাইনোসরের চেয়েও বড়!',
    },
    {
      en: 'Honeybees dance to talk to each other! With a special waggle dance, a bee shows the others which way to fly to find flowers.',
      hi: 'मधुमक्खियाँ नाचकर आपस में बात करती हैं! एक खास तरह के मटकते नाच से एक मधुमक्खी बाकी मधुमक्खियों को बताती है कि फूल किस तरफ़ हैं।',
      bn: 'মৌমাছিরা নেচে নেচে একে অপরের সঙ্গে কথা বলে! একটা বিশেষ দুলুনি-নাচে একটা মৌমাছি বাকিদের দেখিয়ে দেয় কোন দিকে ফুল আছে।',
    },
  ],
  gk: [
    {
      en: 'The mighty Ganga begins as melting ice from the Gangotri glacier, high up in the Himalayas.',
      hi: 'विशाल गंगा नदी हिमालय में बहुत ऊँचाई पर, गंगोत्री हिमनद की पिघलती बर्फ़ से शुरू होती है।',
      bn: 'বিশাল গঙ্গা নদীর শুরু হিমালয়ের অনেক উঁচুতে, গঙ্গোত্রী হিমবাহের গলা বরফ থেকে।',
    },
    {
      en: 'Did you know? Mawsynram, a village in Meghalaya, is one of the rainiest places on Earth!',
      hi: 'क्या तुम्हें पता है? मेघालय का एक गाँव, मौसिनराम, धरती की सबसे ज़्यादा बारिश वाली जगहों में से एक है!',
      bn: 'জানো কি? মেঘালয়ের একটা গ্রাম, মৌসিনরাম, পৃথিবীর সবচেয়ে বেশি বৃষ্টির জায়গাগুলোর একটা!',
    },
    {
      en: 'Did you know? The game of chess was born in India, long ago, as a game called chaturanga.',
      hi: 'क्या तुम्हें पता है? शतरंज का खेल बहुत पहले भारत में शुरू हुआ था, चतुरंग नाम से।',
      bn: 'জানো কি? দাবা খেলার জন্ম হয়েছিল ভারতে, অনেক কাল আগে, চতুরঙ্গ নামে।',
    },
    {
      en: 'In 2023, India’s Chandrayaan-3 became the first spacecraft ever to land near the south pole of the Moon.',
      hi: '2023 में भारत का चंद्रयान-3 चाँद के दक्षिणी ध्रुव के पास उतरने वाला दुनिया का पहला यान बना।',
      bn: '২০২৩ সালে ভারতের চন্দ্রযান-৩ প্রথম মহাকাশযান হিসেবে চাঁদের দক্ষিণ মেরুর কাছে নামল।',
    },
    {
      en: 'The Sundarbans, shared by India and Bangladesh, is the largest mangrove forest in the world, and the home of the Royal Bengal tiger.',
      hi: 'भारत और बांग्लादेश में फैला सुंदरबन दुनिया का सबसे बड़ा मैंग्रोव जंगल है, और रॉयल बंगाल टाइगर का घर भी।',
      bn: 'ভারত আর বাংলাদেশ জুড়ে থাকা সুন্দরবন পৃথিবীর সবচেয়ে বড় ম্যানগ্রোভ অরণ্য, আর রয়েল বেঙ্গল টাইগারের বাড়ি।',
    },
    {
      en: 'Did you know? Rabindranath Tagore wrote the national anthems of two countries: India’s Jana Gana Mana and Bangladesh’s Amar Shonar Bangla.',
      hi: 'क्या तुम्हें पता है? रवींद्रनाथ टैगोर ने दो देशों के राष्ट्रगान लिखे: भारत का जन गण मन और बांग्लादेश का आमार सोनार बांग्ला।',
      bn: 'জানো কি? রবীন্দ্রনাথ ঠাকুর দুটো দেশের জাতীয় সংগীত লিখেছেন: ভারতের জনগণমন আর বাংলাদেশের আমার সোনার বাংলা।',
    },
    {
      en: 'In Meghalaya, people grow bridges! They guide the roots of rubber trees across streams until the roots become strong living bridges.',
      hi: 'मेघालय में लोग पुल उगाते हैं! वे रबर के पेड़ों की जड़ों को नदी-नालों के पार ले जाते हैं, और जड़ें बढ़कर मज़बूत, जीते-जागते पुल बन जाती हैं।',
      bn: 'মেঘালয়ে সেতু গাছের মতো বেড়ে ওঠে! লোকে রবার গাছের শিকড় ঝরনার ওপারে টেনে নিয়ে যায়, আর শিকড় বেড়ে বেড়ে মজবুত জীবন্ত সেতু হয়ে যায়।',
    },
    {
      en: 'Did you know? Loktak Lake in Manipur has floating islands, and on them is the only floating national park in the world, Keibul Lamjao.',
      hi: 'क्या तुम्हें पता है? मणिपुर की लोकटक झील में तैरते हुए टापू हैं, और उन पर दुनिया का इकलौता तैरता राष्ट्रीय उद्यान है, केइबुल लामजाओ।',
      bn: 'জানো কি? মণিপুরের লোকটাক হ্রদে ভাসমান দ্বীপ আছে, আর তার উপরেই পৃথিবীর একমাত্র ভাসমান জাতীয় উদ্যান, কেইবুল লামজাও।',
    },
    {
      en: 'Did you know? Kaziranga in Assam is home to more one-horned rhinos than any other place in the world.',
      hi: 'क्या तुम्हें पता है? असम के काज़ीरंगा में दुनिया की किसी भी और जगह से ज़्यादा एक सींग वाले गैंडे रहते हैं।',
      bn: 'জানো কি? পৃথিবীর অন্য যে কোনো জায়গার চেয়ে বেশি একশৃঙ্গ গন্ডার থাকে অসমের কাজিরাঙায়।',
    },
    {
      en: 'When Rakesh Sharma, the first Indian in space, was asked how India looked from up there, he said: Saare Jahan Se Achha!',
      hi: 'जब अंतरिक्ष में जाने वाले पहले भारतीय, राकेश शर्मा, से पूछा गया कि ऊपर से भारत कैसा दिखता है, तो उन्होंने कहा: सारे जहाँ से अच्छा!',
      bn: 'মহাকাশে যাওয়া প্রথম ভারতীয় রাকেশ শর্মাকে যখন জিজ্ঞেস করা হয়েছিল উপর থেকে ভারতকে কেমন দেখায়, তিনি বলেছিলেন: সারে জাহাঁ সে আচ্ছা!',
    },
  ],
}
