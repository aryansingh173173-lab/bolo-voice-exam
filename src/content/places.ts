import type { Tri } from './types'

/**
 * Places Mahacharya Ji already knows: when a child says where they live, he says one or
 * two of these facts (lib/places.ts matches the name). Each fact is short, true, and the
 * kind of thing a child of 7–11 enjoys hearing about their own town. He tells facts about
 * these places only: any other real place is said back by name, with no facts (lib/places.ts).
 */
export interface Place {
  /** Lowercase ascii id, e.g. 'patna'. */
  id: string
  name: Tri
  state: Tri
  /** Other ways a child might say or spell it, in any script: old names, local spellings, Hindi and Bengali spellings not already in `name`. Lowercase for Latin. */
  alt: string[]
  facts: Tri[]
}

const BIHAR: Tri = { en: 'Bihar', hi: 'बिहार', bn: 'বিহার' }
const JHARKHAND: Tri = { en: 'Jharkhand', hi: 'झारखंड', bn: 'ঝাড়খণ্ড' }
const BENGAL: Tri = { en: 'West Bengal', hi: 'पश्चिम बंगाल', bn: 'পশ্চিমবঙ্গ' }
const UP: Tri = { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', bn: 'উত্তরপ্রদেশ' }
const ODISHA: Tri = { en: 'Odisha', hi: 'ओडिशा', bn: 'ওড়িশা' }

export const PLACES: Place[] = [
  // ─── Bihar ────────────────────────────────────────────────────────────────
  {
    id: 'patna',
    name: { en: 'Patna', hi: 'पटना', bn: 'পাটনা' },
    state: BIHAR,
    alt: ['pataliputra', 'patliputra', 'पाटलिपुत्र', 'পাটলিপুত্র', 'azimabad', 'अज़ीमाबाद', 'अजीमाबाद', 'আজিমাবাদ', 'patana'],
    facts: [
      {
        en: 'It is the capital of Bihar, and the huge Gandhi Maidan sits right in its heart.',
        hi: 'यह बिहार की राजधानी है, और इसके बीचोंबीच विशाल गांधी मैदान है।',
        bn: 'এটা বিহারের রাজধানী, আর এর ঠিক মাঝখানে আছে বিশাল গান্ধী ময়দান।',
      },
      {
        en: 'It sits on the southern bank of the holy river Ganga.',
        hi: 'यह पवित्र गंगा नदी के दक्षिणी किनारे पर बसा है।',
        bn: 'শহরটা পবিত্র গঙ্গা নদীর দক্ষিণ তীরে দাঁড়িয়ে আছে।',
      },
      {
        en: 'Long ago it was called Pataliputra, the capital of great kings like Chandragupta Maurya and Ashoka.',
        hi: 'बहुत पहले इसका नाम पाटलिपुत्र था, और यह चंद्रगुप्त मौर्य और अशोक जैसे महान राजाओं की राजधानी थी।',
        bn: 'অনেক কাল আগে এর নাম ছিল পাটলিপুত্র, চন্দ্রগুপ্ত মৌর্য আর অশোকের মতো মহান রাজাদের রাজধানী।',
      },
      {
        en: 'Here stands the Golghar, a giant round grain store, with steps winding all the way up to its top.',
        hi: 'यहाँ गोलघर है, अनाज रखने का एक बहुत बड़ा गोल भवन, जिसकी चोटी तक घुमावदार सीढ़ियाँ जाती हैं।',
        bn: 'এখানে আছে গোলঘর, শস্য রাখার এক বিশাল গোল বাড়ি, যার মাথা পর্যন্ত ঘোরানো সিঁড়ি উঠে গেছে।',
      },
      {
        en: 'Guru Gobind Singh, the tenth Sikh Guru, was born here, and Takht Sri Patna Sahib stands at that spot.',
        hi: 'सिखों के दसवें गुरु, गुरु गोबिंद सिंह जी का जन्म यहीं हुआ था, और उसी जगह तख़्त श्री पटना साहिब है।',
        bn: 'শিখদের দশম গুরু, গুরু গোবিন্দ সিংহ এখানেই জন্মেছিলেন, আর সেই জায়গায় আছে তখত শ্রী পাটনা সাহিব।',
      },
      {
        en: 'The long Mahatma Gandhi Setu crosses the Ganga here, joining it to Hajipur on the other side.',
        hi: 'लंबा महात्मा गांधी सेतु यहाँ गंगा को पार करता है और इसे दूसरी ओर हाजीपुर से जोड़ता है।',
        bn: 'লম্বা মহাত্মা গান্ধী সেতু এখানে গঙ্গা পার হয়ে ওপারের হাজিপুরের সঙ্গে জুড়েছে।',
      },
      {
        en: 'Litti chokha, baked wheat balls stuffed with sattu and eaten with mashed brinjal and potato, is a favourite here.',
        hi: 'लिट्टी चोखा यहाँ सबको भाता है: सत्तू भरी सिकी हुई लिट्टी, और साथ में बैंगन-आलू का चोखा।',
        bn: 'লিট্টি চোখা এখানে সবার প্রিয়: ছাতু ভরা সেঁকা গোল লিট্টি, সঙ্গে বেগুন-আলুর চোখা।',
      },
      {
        en: 'During Chhath Puja, families stand in the river and pray to the setting and the rising Sun.',
        hi: 'छठ पूजा में लोग नदी के पानी में खड़े होकर डूबते और उगते सूरज को अर्घ्य देते हैं।',
        bn: 'ছটপুজোয় মানুষ নদীর জলে দাঁড়িয়ে অস্ত যাওয়া আর উদয় হওয়া সূর্যকে প্রণাম জানায়।',
      },
    ],
  },
  {
    id: 'gaya',
    name: { en: 'Gaya', hi: 'गया', bn: 'গয়া' },
    state: BIHAR,
    alt: ['gaya ji', 'gayaji', 'गयाजी', 'गया जी', 'গয়াজি'],
    facts: [
      {
        en: 'It sits on the banks of the Phalgu river, with small rocky hills around it.',
        hi: 'यह फल्गु नदी के किनारे बसा है, और आसपास छोटी-छोटी पथरीली पहाड़ियाँ हैं।',
        bn: 'শহরটা ফল্গু নদীর তীরে, চারপাশে ছোট ছোট পাথুরে পাহাড়।',
      },
      {
        en: 'In the Vishnupad Temple here, a footprint of Lord Vishnu can be seen pressed into a rock.',
        hi: 'यहाँ के विष्णुपद मंदिर में एक चट्टान पर भगवान विष्णु के पैर का निशान है।',
        bn: 'এখানকার বিষ্ণুপদ মন্দিরে একটা পাথরের উপর ভগবান বিষ্ণুর পায়ের ছাপ আছে।',
      },
      {
        en: 'Every year in Pitru Paksha, families come here from all over India to remember their ancestors.',
        hi: 'हर साल पितृपक्ष में पूरे भारत से परिवार यहाँ अपने पूर्वजों को याद करने आते हैं।',
        bn: 'প্রতি বছর পিতৃপক্ষে সারা ভারত থেকে পরিবারেরা এখানে পূর্বপুরুষদের স্মরণ করতে আসে।',
      },
      {
        en: 'Tilkut, a crunchy sweet made of sesame seeds, is famous here, especially in winter.',
        hi: 'यहाँ का तिलकुट बहुत मशहूर है, तिल से बनी कुरकुरी मिठाई, ख़ासकर सर्दियों में।',
        bn: 'এখানকার তিলকুট খুব বিখ্যাত, তিল দিয়ে তৈরি মুচমুচে মিষ্টি, বিশেষ করে শীতকালে।',
      },
      {
        en: 'Bodh Gaya, where the Buddha found wisdom under the Bodhi tree, is just a short ride away.',
        hi: 'बोधगया, जहाँ बोधि वृक्ष के नीचे बुद्ध को ज्ञान मिला, यहाँ से बस थोड़ी दूर है।',
        bn: 'বোধগয়া, যেখানে বোধিবৃক্ষের নিচে বুদ্ধ জ্ঞান লাভ করেছিলেন, এখান থেকে অল্প দূরে।',
      },
    ],
  },
  {
    id: 'bodh-gaya',
    name: { en: 'Bodh Gaya', hi: 'बोधगया', bn: 'বোধগয়া' },
    state: BIHAR,
    alt: ['bodhgaya', 'bodh-gaya', 'बोध गया', 'বুদ্ধগয়া', 'বোধ গয়া'],
    facts: [
      {
        en: 'Here, sitting under a Bodhi tree, Prince Siddhartha found wisdom and became the Buddha.',
        hi: 'यहीं बोधि वृक्ष के नीचे बैठकर राजकुमार सिद्धार्थ को ज्ञान मिला और वे बुद्ध बने।',
        bn: 'এখানেই বোধিবৃক্ষের নিচে বসে রাজকুমার সিদ্ধার্থ জ্ঞান লাভ করে বুদ্ধ হয়েছিলেন।',
      },
      {
        en: 'The tall Mahabodhi Temple here is a World Heritage Site.',
        hi: 'यहाँ का ऊँचा महाबोधि मंदिर विश्व धरोहर स्थल है।',
        bn: 'এখানকার উঁচু মহাবোধি মন্দির একটি বিশ্ব ঐতিহ্যবাহী স্থান।',
      },
      {
        en: 'A Bodhi tree grows beside the temple, believed to come from the very tree the Buddha sat under.',
        hi: 'मंदिर के पास एक बोधि वृक्ष है, माना जाता है कि यह उसी पेड़ के परिवार का है जिसके नीचे बुद्ध बैठे थे।',
        bn: 'মন্দিরের পাশে একটা বোধিগাছ আছে, মনে করা হয় এটা সেই গাছেরই বংশ, যার নিচে বুদ্ধ বসেছিলেন।',
      },
      {
        en: 'Monks from Japan, Thailand, Bhutan and many other lands have built beautiful monasteries here.',
        hi: 'जापान, थाईलैंड, भूटान और कई दूसरे देशों के भिक्षुओं ने यहाँ सुंदर मठ बनाए हैं।',
        bn: 'জাপান, থাইল্যান্ড, ভুটান আর আরও অনেক দেশের ভিক্ষুরা এখানে সুন্দর বিহার বানিয়েছেন।',
      },
      {
        en: 'A giant stone statue of the Buddha sits here in peace, and visitors look tiny beside it.',
        hi: 'यहाँ बुद्ध की पत्थर की एक विशाल मूर्ति शांति से बैठी है, उसके पास लोग छोटे-छोटे दिखते हैं।',
        bn: 'এখানে পাথরের তৈরি বুদ্ধের এক বিশাল মূর্তি শান্তভাবে বসে আছে, তার পাশে মানুষকে খুব ছোট দেখায়।',
      },
    ],
  },
  {
    id: 'nalanda',
    name: { en: 'Nalanda', hi: 'नालंदा', bn: 'নালন্দা' },
    state: BIHAR,
    alt: ['नालन्दा'],
    facts: [
      {
        en: 'Here stood one of the oldest universities in the world, where students came from faraway lands.',
        hi: 'यहाँ दुनिया के सबसे पुराने विश्वविद्यालयों में से एक था, जहाँ दूर-दूर के देशों से छात्र पढ़ने आते थे।',
        bn: 'এখানে ছিল পৃথিবীর সবচেয়ে পুরোনো বিশ্ববিদ্যালয়গুলোর একটি, দূর দূর দেশ থেকে ছাত্ররা পড়তে আসত।',
      },
      {
        en: 'The traveller Xuanzang came all the way from China to study here.',
        hi: 'यात्री ह्वेनसांग चीन से बहुत लंबी यात्रा करके यहाँ पढ़ने आए थे।',
        bn: 'পর্যটক হিউয়েন সাং অনেক দূরের চিন দেশ থেকে এখানে পড়তে এসেছিলেন।',
      },
      {
        en: 'The red brick ruins of the old university are now a World Heritage Site.',
        hi: 'पुराने विश्वविद्यालय के लाल ईंटों वाले खंडहर अब विश्व धरोहर हैं।',
        bn: 'পুরোনো বিশ্ববিদ্যালয়ের লাল ইটের ধ্বংসাবশেষ এখন বিশ্ব ঐতিহ্যবাহী স্থান।',
      },
      {
        en: 'A new Nalanda University has been built nearby, so students learn here once again.',
        hi: 'पास में एक नया नालंदा विश्वविद्यालय बना है, जहाँ फिर से छात्र पढ़ते हैं।',
        bn: 'কাছেই নতুন নালন্দা বিশ্ববিদ্যালয় তৈরি হয়েছে, সেখানে আবার ছাত্রছাত্রীরা পড়াশোনা করে।',
      },
      {
        en: 'Silao, a small town in this district, is famous for khaja, a crispy sweet with many thin layers.',
        hi: 'इस ज़िले का छोटा सा क़स्बा सिलाव खाजा के लिए मशहूर है, पतली-पतली परतों वाली कुरकुरी मिठाई।',
        bn: 'এই জেলার ছোট্ট শহর সিলাও খাজার জন্য বিখ্যাত, পাতলা পাতলা স্তরের মুচমুচে মিষ্টি।',
      },
    ],
  },
  {
    id: 'rajgir',
    name: { en: 'Rajgir', hi: 'राजगीर', bn: 'রাজগির' },
    state: BIHAR,
    alt: ['rajgriha', 'rajagriha', 'rajgrih', 'राजगृह', 'রাজগৃহ', 'রাজগীর', 'राजगिर'],
    facts: [
      {
        en: 'Long ago it was called Rajagriha, the old capital of the great kingdom of Magadha.',
        hi: 'बहुत पहले इसका नाम राजगृह था, और यह महान मगध राज्य की पुरानी राजधानी थी।',
        bn: 'অনেক কাল আগে এর নাম ছিল রাজগৃহ, মহান মগধ রাজ্যের পুরোনো রাজধানী।',
      },
      {
        en: 'It is surrounded by five green hills.',
        hi: 'यह पाँच हरी-भरी पहाड़ियों से घिरा है।',
        bn: 'পাঁচটা সবুজ পাহাড় একে ঘিরে রেখেছে।',
      },
      {
        en: 'Warm water bubbles up from hot springs here, and people bathe in it at Brahmakund.',
        hi: 'यहाँ ज़मीन से गर्म पानी के सोते फूटते हैं, और लोग ब्रह्मकुंड में उस गर्म पानी से नहाते हैं।',
        bn: 'এখানে মাটির নিচ থেকে গরম জল উঠে আসে, আর মানুষ ব্রহ্মকুণ্ডে সেই গরম জলে স্নান করে।',
      },
      {
        en: 'A ropeway carries visitors up a hill to the white Peace Pagoda, the Vishwa Shanti Stupa.',
        hi: 'एक रोपवे लोगों को पहाड़ी के ऊपर सफ़ेद विश्व शांति स्तूप तक ले जाता है।',
        bn: 'রোপওয়েতে চড়ে মানুষ পাহাড়ের উপরে সাদা বিশ্ব শান্তি স্তূপে পৌঁছয়।',
      },
      {
        en: 'Both Lord Buddha and Lord Mahavira spent many seasons here, teaching people.',
        hi: 'भगवान बुद्ध और भगवान महावीर, दोनों ने यहाँ कई बरस बिताए और लोगों को उपदेश दिया।',
        bn: 'ভগবান বুদ্ধ আর ভগবান মহাবীর, দুজনেই এখানে অনেক সময় কাটিয়ে মানুষকে উপদেশ দিয়েছেন।',
      },
    ],
  },
  {
    id: 'nawada',
    name: { en: 'Nawada', hi: 'नवादा', bn: 'নওয়াদা' },
    state: BIHAR,
    alt: ['nawadah', 'navada', 'নাওয়াদা', 'নবাদা'],
    facts: [
      {
        en: 'The Kakolat waterfall here tumbles down a hill into a cool pool, a favourite picnic spot.',
        hi: 'यहाँ का ककोलत जलप्रपात पहाड़ से नीचे ठंडे कुंड में गिरता है, और लोग वहाँ पिकनिक मनाने आते हैं।',
        bn: 'এখানকার কাকোলত জলপ্রপাত পাহাড় থেকে নেমে ঠান্ডা জলের কুণ্ডে পড়ে, পিকনিকের প্রিয় জায়গা।',
      },
      {
        en: 'It is part of the Magadh region, the land of the great old kingdom of Magadha.',
        hi: 'यह मगध क्षेत्र का हिस्सा है, जो प्राचीन मगध राज्य की धरती है।',
        bn: 'এটা মগধ অঞ্চলের অংশ, প্রাচীন মগধ রাজ্যের মাটি।',
      },
      {
        en: 'Gunawa ji, a peaceful Jain temple, stands close to the town.',
        hi: 'शहर के पास गुणावा जी का शांत जैन मंदिर है।',
        bn: 'শহরের কাছেই আছে গুণাবা জি, একটি শান্ত জৈন মন্দির।',
      },
      {
        en: 'Its southern side has hills and forests, along the border with Jharkhand.',
        hi: 'इसके दक्षिण में, झारखंड की सीमा के पास, पहाड़ियाँ और जंगल हैं।',
        bn: 'এর দক্ষিণে, ঝাড়খণ্ডের সীমানার কাছে, পাহাড় আর জঙ্গল।',
      },
    ],
  },
  {
    id: 'bhagalpur',
    name: { en: 'Bhagalpur', hi: 'भागलपुर', bn: 'ভাগলপুর' },
    state: BIHAR,
    alt: ['bhagalpore', 'bhagal pur'],
    facts: [
      {
        en: 'It is called the Silk City, because beautiful tussar silk is woven here.',
        hi: 'इसे रेशम नगरी कहते हैं, क्योंकि यहाँ सुंदर तसर रेशम बुना जाता है।',
        bn: 'একে রেশম নগরী বলা হয়, কারণ এখানে সুন্দর তসর রেশম বোনা হয়।',
      },
      {
        en: 'It sits on the southern bank of the Ganga.',
        hi: 'यह गंगा के दक्षिणी किनारे पर बसा है।',
        bn: 'শহরটা গঙ্গার দক্ষিণ তীরে।',
      },
      {
        en: 'In a special sanctuary in the Ganga here lives the shy Gangetic dolphin, India’s national aquatic animal.',
        hi: 'यहाँ गंगा के एक ख़ास अभयारण्य में शर्मीली सोंस, यानी गंगा की डॉल्फ़िन, रहती है, जो भारत का राष्ट्रीय जलीय जीव है।',
        bn: 'এখানকার গঙ্গায় একটা বিশেষ অভয়ারণ্যে লাজুক শুশুক থাকে, মানে গাঙ্গেয় ডলফিন, ভারতের জাতীয় জলজ প্রাণী।',
      },
      {
        en: 'The ruins of Vikramshila, a great university of long ago, are in this district.',
        hi: 'प्राचीन काल के महान विक्रमशिला विश्वविद्यालय के खंडहर इसी ज़िले में हैं।',
        bn: 'প্রাচীন কালের বিখ্যাত বিক্রমশিলা বিশ্ববিদ্যালয়ের ধ্বংসাবশেষ এই জেলাতেই।',
      },
      {
        en: 'Manjusha painting, a bright folk art that tells stories with snakes, comes from here.',
        hi: 'मंजूषा चित्रकला, जो साँपों के चित्रों से कहानी कहने वाली चटकीली लोक कला है, यहीं की है।',
        bn: 'মঞ্জুষা চিত্রকলা, সাপের ছবি দিয়ে গল্প বলা উজ্জ্বল রঙের লোকশিল্প, এখান থেকেই এসেছে।',
      },
    ],
  },
  {
    id: 'muzaffarpur',
    name: { en: 'Muzaffarpur', hi: 'मुज़फ़्फ़रपुर', bn: 'মুজফফরপুর' },
    state: BIHAR,
    alt: ['muzzafarpur', 'mujaffarpur', 'muzafarpur', 'मुजफ्फरपुर', 'मुजफरपुर', 'মুজাফফরপুর', 'মজফফরপুর'],
    facts: [
      {
        en: 'It is famous for its sweet, juicy Shahi litchis, and in early summer the trees turn red with fruit.',
        hi: 'यह अपनी मीठी, रसीली शाही लीची के लिए मशहूर है, और गर्मियों में पेड़ लाल फलों से लद जाते हैं।',
        bn: 'এখানকার মিষ্টি, রসালো শাহি লিচু খুব বিখ্যাত, গরমের শুরুতে গাছগুলো লাল ফলে ভরে যায়।',
      },
      {
        en: 'The Burhi Gandak river flows along the city.',
        hi: 'बूढ़ी गंडक नदी इस शहर के किनारे से बहती है।',
        bn: 'বুড়ি গণ্ডক নদী এই শহরের পাশ দিয়ে বয়ে চলে।',
      },
      {
        en: 'The Baba Garib Nath temple here is a famous temple of Lord Shiva.',
        hi: 'यहाँ का बाबा गरीबनाथ मंदिर भगवान शिव का एक प्रसिद्ध मंदिर है।',
        bn: 'এখানকার বাবা গরিবনাথ মন্দির ভগবান শিবের এক বিখ্যাত মন্দির।',
      },
      {
        en: 'It is the main city of the Tirhut region of north Bihar.',
        hi: 'यह उत्तर बिहार के तिरहुत क्षेत्र का मुख्य शहर है।',
        bn: 'এটা উত্তর বিহারের তিরহুত অঞ্চলের প্রধান শহর।',
      },
      {
        en: 'The brave young freedom fighter Khudiram Bose is remembered here with great honour.',
        hi: 'यहाँ वीर युवा स्वतंत्रता सेनानी खुदीराम बोस को बड़े सम्मान से याद किया जाता है।',
        bn: 'এখানে বীর তরুণ বিপ্লবী ক্ষুদিরাম বসুকে খুব শ্রদ্ধার সঙ্গে স্মরণ করা হয়।',
      },
    ],
  },
  {
    id: 'darbhanga',
    name: { en: 'Darbhanga', hi: 'दरभंगा', bn: 'দ্বারভাঙ্গা' },
    state: BIHAR,
    alt: ['darbanga', 'durbhanga', 'দারভাঙ্গা', 'দ্বারভাঙা', 'দারভাঙা'],
    facts: [
      {
        en: 'It is the heart of Mithila, where people speak the sweet Maithili language.',
        hi: 'यह मिथिला का दिल है, जहाँ लोग मीठी मैथिली भाषा बोलते हैं।',
        bn: 'এটা মিথিলার প্রাণকেন্দ্র, এখানে মানুষ মিষ্টি মৈথিলী ভাষায় কথা বলে।',
      },
      {
        en: 'Bright Mithila paintings, full of fish, birds and flowers, are made in this region.',
        hi: 'इस इलाक़े में मछली, चिड़िया और फूलों से भरी रंग-बिरंगी मिथिला चित्रकला बनती है।',
        bn: 'এই অঞ্চলে মাছ, পাখি আর ফুলে ভরা উজ্জ্বল মিথিলা চিত্রকলা আঁকা হয়।',
      },
      {
        en: 'People say Mithila has a pond at every step, full of fish and puffy white makhana.',
        hi: 'कहते हैं मिथिला में पग-पग पर पोखर है, मछली और सफ़ेद फूले-फूले मखानों से भरा।',
        bn: 'লোকে বলে, মিথিলায় পায়ে পায়ে পুকুর, মাছ আর সাদা ফোলা ফোলা মাখানায় ভরা।',
      },
      {
        en: 'The grand old palaces of the Maharajas of Darbhanga still stand here.',
        hi: 'दरभंगा के महाराजाओं के भव्य पुराने महल आज भी यहाँ खड़े हैं।',
        bn: 'দ্বারভাঙ্গার মহারাজাদের বিশাল পুরোনো প্রাসাদ আজও এখানে দাঁড়িয়ে আছে।',
      },
      {
        en: 'The great poet Vidyapati, whose songs are still sung today, came from this land of Mithila.',
        hi: 'महान कवि विद्यापति, जिनके गीत आज भी गाए जाते हैं, इसी मिथिला की धरती के थे।',
        bn: 'মহাকবি বিদ্যাপতি, যাঁর গান আজও গাওয়া হয়, এই মিথিলার মাটির মানুষ ছিলেন।',
      },
    ],
  },
  {
    id: 'begusarai',
    name: { en: 'Begusarai', hi: 'बेगूसराय', bn: 'বেগুসরাই' },
    state: BIHAR,
    alt: ['begusaray', 'बेगुसराय', 'বেগুসরায়'],
    facts: [
      {
        en: 'Ramdhari Singh Dinkar, the great Hindi poet, was born at Simaria in this district.',
        hi: 'राष्ट्रकवि रामधारी सिंह दिनकर का जन्म इसी ज़िले के सिमरिया में हुआ था।',
        bn: 'হিন্দির মহান কবি রামধারী সিংহ দিনকর এই জেলার সিমরিয়ায় জন্মেছিলেন।',
      },
      {
        en: 'Kanwar Lake here is a huge wetland where flocks of birds fly in every winter.',
        hi: 'यहाँ की कावर झील बहुत बड़ी है, और हर सर्दी में वहाँ झुंड के झुंड पक्षी उड़कर आते हैं।',
        bn: 'এখানকার কাবর ঝিল বিরাট বড়, প্রতি শীতে সেখানে ঝাঁকে ঝাঁকে পাখি উড়ে আসে।',
      },
      {
        en: 'Barauni, in this district, has a big oil refinery that turns crude oil into fuel.',
        hi: 'इस ज़िले के बरौनी में तेल का एक बड़ा कारख़ाना है, जहाँ कच्चे तेल से ईंधन बनता है।',
        bn: 'এই জেলার বারাউনিতে একটা বড় তেল শোধনাগার আছে, সেখানে কাঁচা তেল থেকে জ্বালানি তৈরি হয়।',
      },
      {
        en: 'It sits on the northern bank of the Ganga, and many people bathe in the river at Simaria Ghat.',
        hi: 'यह गंगा के उत्तरी किनारे पर है, और सिमरिया घाट पर बहुत लोग गंगा स्नान करते हैं।',
        bn: 'এটা গঙ্গার উত্তর তীরে, আর সিমরিয়া ঘাটে অনেক মানুষ গঙ্গাস্নান করে।',
      },
      {
        en: 'The old Rajendra Setu, a bridge for both trains and cars, crosses the Ganga near here.',
        hi: 'पुराना राजेंद्र सेतु, जिस पर रेल भी चलती है और गाड़ियाँ भी, यहाँ पास में गंगा पार करता है।',
        bn: 'পুরোনো রাজেন্দ্র সেতু, যার উপর দিয়ে ট্রেন আর গাড়ি দুটোই চলে, কাছেই গঙ্গা পার হয়েছে।',
      },
    ],
  },
  {
    id: 'purnia',
    name: { en: 'Purnia', hi: 'पूर्णिया', bn: 'পূর্ণিয়া' },
    state: BIHAR,
    alt: ['purnea', 'purniya', 'poornia', 'पूर्णियाँ', 'पुर्णिया', 'পুর্নিয়া'],
    facts: [
      {
        en: 'It is the main city of Seemanchal, in the north-east corner of Bihar.',
        hi: 'यह बिहार के उत्तर-पूर्वी कोने में बसे सीमांचल का मुख्य शहर है।',
        bn: 'এটা বিহারের উত্তর-পূর্ব কোণে সীমাঞ্চলের প্রধান শহর।',
      },
      {
        en: 'Fields of tall maize, or corn, stretch across the land around it.',
        hi: 'इसके चारों ओर ऊँचे-ऊँचे मक्के के खेत फैले हैं।',
        bn: 'এর চারপাশে লম্বা লম্বা ভুট্টার খেত ছড়িয়ে আছে।',
      },
      {
        en: 'Jute, the golden fibre used to make sacks and ropes, grows in its fields.',
        hi: 'यहाँ के खेतों में जूट उगता है, वह सुनहरा रेशा जिससे बोरे और रस्सियाँ बनती हैं।',
        bn: 'এখানকার খেতে পাট জন্মায়, সেই সোনালি আঁশ, যা দিয়ে বস্তা আর দড়ি তৈরি হয়।',
      },
      {
        en: 'The famous Hindi writer Phanishwar Nath Renu wrote about the villages of this area in his novel Maila Aanchal.',
        hi: 'प्रसिद्ध लेखक फणीश्वरनाथ रेणु ने अपने उपन्यास मैला आँचल में यहीं के गाँवों की कहानी लिखी।',
        bn: 'বিখ্যাত হিন্দি লেখক ফণীশ্বরনাথ রেণু তাঁর উপন্যাস ময়লা আঁচলে এই এলাকার গ্রামের কথা লিখেছেন।',
      },
      {
        en: 'Some say its name comes from the old Puran Devi temple here.',
        hi: 'कुछ लोग कहते हैं कि इसका नाम यहाँ के पुराने पूरन देवी मंदिर से पड़ा।',
        bn: 'কেউ কেউ বলেন, এর নাম এসেছে এখানকার পুরোনো পূরণ দেবী মন্দির থেকে।',
      },
    ],
  },
  {
    id: 'arrah',
    name: { en: 'Arrah', hi: 'आरा', bn: 'আরা' },
    state: BIHAR,
    alt: ['ara', 'aarah', 'bhojpur', 'भोजपुर', 'ভোজপুর'],
    facts: [
      {
        en: 'It is the main town of Bhojpur, the land that gave the Bhojpuri language its name.',
        hi: 'यह भोजपुर का मुख्य शहर है, वही धरती जिसके नाम पर भोजपुरी भाषा का नाम पड़ा।',
        bn: 'এটা ভোজপুরের প্রধান শহর, যে মাটির নামেই ভোজপুরি ভাষার নাম।',
      },
      {
        en: 'Veer Kunwar Singh, a hero of 1857, came from Jagdishpur in this district and fought bravely even when he was very old.',
        hi: 'सन सत्तावन की लड़ाई के नायक वीर कुँवर सिंह इसी ज़िले के जगदीशपुर के थे, और बहुत बूढ़े होने पर भी वे बहादुरी से लड़े।',
        bn: '১৮৫৭ সালের বীর কুনওয়ার সিং এই জেলার জগদীশপুরের মানুষ, অনেক বয়সেও তিনি সাহসের সঙ্গে লড়েছিলেন।',
      },
      {
        en: 'This district lies between two rivers, the Ganga and the Sone.',
        hi: 'यह ज़िला दो नदियों, गंगा और सोन, के बीच बसा है।',
        bn: 'এই জেলা দুই নদী, গঙ্গা আর শোনের মাঝখানে।',
      },
      {
        en: 'The old Aranya Devi temple is here, and some say the town is named after it.',
        hi: 'यहाँ पुराना आरण्य देवी मंदिर है, और कुछ लोग कहते हैं कि शहर का नाम इसी से पड़ा।',
        bn: 'এখানে পুরোনো আরণ্য দেবীর মন্দির আছে, কেউ কেউ বলেন শহরের নাম এই মন্দির থেকেই।',
      },
      {
        en: 'Bhojpuri folk songs ring out here at weddings and festivals, and are loved far and wide.',
        hi: 'यहाँ शादी-ब्याह और त्योहारों पर भोजपुरी लोकगीत गूँजते हैं, जो दूर-दूर तक पसंद किए जाते हैं।',
        bn: 'এখানে বিয়ে আর উৎসবে ভোজপুরি লোকগান বেজে ওঠে, দূর দূরান্তের মানুষও সেই গান ভালোবাসে।',
      },
    ],
  },
  {
    id: 'chhapra',
    name: { en: 'Chhapra', hi: 'छपरा', bn: 'ছাপরা' },
    state: BIHAR,
    alt: ['chapra', 'chhapara', 'saran', 'सारण', 'সারণ', 'ছপরা'],
    facts: [
      {
        en: 'It lies close to where the Ghaghara river joins the Ganga.',
        hi: 'यह उस जगह के पास है जहाँ घाघरा नदी गंगा से मिलती है।',
        bn: 'এটা সেই জায়গার কাছে, যেখানে ঘাঘরা নদী গঙ্গায় মিশেছে।',
      },
      {
        en: 'Sonepur, in this district, holds a huge fair every year, one of the biggest animal fairs in Asia.',
        hi: 'इस ज़िले के सोनपुर में हर साल बहुत बड़ा मेला लगता है, जो एशिया के सबसे बड़े पशु मेलों में से एक है।',
        bn: 'এই জেলার শোনপুরে প্রতি বছর বিরাট মেলা বসে, এশিয়ার সবচেয়ে বড় পশুমেলাগুলোর একটা।',
      },
      {
        en: 'Bhikhari Thakur, the much-loved Bhojpuri playwright and singer, was born in this district.',
        hi: 'भोजपुरी के प्यारे नाटककार और गायक भिखारी ठाकुर का जन्म इसी ज़िले में हुआ था।',
        bn: 'ভোজপুরি ভাষার প্রিয় নাট্যকার ও গায়ক ভিখারি ঠাকুর এই জেলাতেই জন্মেছিলেন।',
      },
      {
        en: 'The university here is named after Jayaprakash Narayan, a great leader born in this district.',
        hi: 'यहाँ का विश्वविद्यालय जयप्रकाश नारायण के नाम पर है, जो इसी ज़िले में जन्मे महान नेता थे।',
        bn: 'এখানকার বিশ্ববিদ্যালয়ের নাম জয়প্রকাশ নারায়ণের নামে, এই জেলায় জন্মানো এক মহান নেতা।',
      },
      {
        en: 'At Chirand, near here, people lived thousands of years ago, and their old stone tools have been found.',
        hi: 'यहाँ पास के चिरांद में हज़ारों साल पहले लोग रहते थे, और उनके पत्थर के पुराने औज़ार मिले हैं।',
        bn: 'কাছেই চিরান্দে হাজার হাজার বছর আগে মানুষ থাকত, সেখানে তাদের পাথরের পুরোনো যন্ত্রপাতি পাওয়া গেছে।',
      },
    ],
  },
  {
    id: 'siwan',
    name: { en: 'Siwan', hi: 'सीवान', bn: 'সিওয়ান' },
    state: BIHAR,
    alt: ['sivan', 'siwaan', 'सिवान', 'শিওয়ান', 'সিবান'],
    facts: [
      {
        en: 'Dr Rajendra Prasad, the first President of India, was born at Ziradei in this district.',
        hi: 'भारत के पहले राष्ट्रपति डॉ. राजेंद्र प्रसाद का जन्म इसी ज़िले के जीरादेई में हुआ था।',
        bn: 'ভারতের প্রথম রাষ্ট্রপতি ড. রাজেন্দ্র প্রসাদ এই জেলার জিরাদেইতে জন্মেছিলেন।',
      },
      {
        en: 'Rajendra Prasad, born here, led the great assembly that wrote India’s Constitution.',
        hi: 'यहीं जन्मे राजेंद्र प्रसाद उस सभा के अध्यक्ष थे, जिसने भारत का संविधान बनाया।',
        bn: 'এখানে জন্মানো রাজেন্দ্র প্রসাদ সেই সভার সভাপতি ছিলেন, যে সভা ভারতের সংবিধান তৈরি করেছিল।',
      },
      {
        en: 'It lies in the west of Bihar, right next to Uttar Pradesh.',
        hi: 'यह बिहार के पश्चिम में है, ठीक उत्तर प्रदेश के पास।',
        bn: 'এটা বিহারের পশ্চিমে, উত্তরপ্রদেশের ঠিক পাশে।',
      },
    ],
  },
  {
    id: 'motihari',
    name: { en: 'Motihari', hi: 'मोतिहारी', bn: 'মোতিহারি' },
    state: BIHAR,
    alt: ['east champaran', 'purvi champaran', 'purbi champaran', 'पूर्वी चंपारण', 'पूर्वी चम्पारण', 'পূর্ব চম্পারণ', 'মোতিহারী'],
    facts: [
      {
        en: 'George Orwell, the famous English writer of Animal Farm, was born here.',
        hi: 'मशहूर अंग्रेज़ी लेखक जॉर्ज ऑरवेल, जिन्होंने एनिमल फ़ार्म लिखी, यहीं पैदा हुए थे।',
        bn: 'বিখ্যাত ইংরেজ লেখক জর্জ অরওয়েল, যিনি অ্যানিমাল ফার্ম লিখেছিলেন, এখানেই জন্মেছিলেন।',
      },
      {
        en: 'In Champaran, Mahatma Gandhi began his first big struggle in India, to help farmers forced to grow indigo.',
        hi: 'चंपारण में ही महात्मा गांधी ने भारत में अपना पहला बड़ा सत्याग्रह शुरू किया, नील की खेती करने को मजबूर किसानों के लिए।',
        bn: 'চম্পারণেই মহাত্মা গান্ধী ভারতে তাঁর প্রথম বড় সত্যাগ্রহ শুরু করেন, নীলচাষে বাধ্য কৃষকদের জন্য।',
      },
      {
        en: 'A lake called Motijheel lies in the middle of the town.',
        hi: 'शहर के बीच में मोतीझील नाम की एक झील है।',
        bn: 'শহরের মাঝখানে মোতিঝিল নামে একটা ঝিল আছে।',
      },
      {
        en: 'The Kesaria Stupa in this district is one of the tallest Buddhist stupas in the world.',
        hi: 'इस ज़िले का केसरिया स्तूप दुनिया के सबसे ऊँचे बौद्ध स्तूपों में से एक है।',
        bn: 'এই জেলার কেশরিয়া স্তূপ পৃথিবীর সবচেয়ে উঁচু বৌদ্ধ স্তূপগুলোর একটি।',
      },
      {
        en: 'Raxaul, in this district, sits right on the border with Nepal.',
        hi: 'इस ज़िले का रक्सौल शहर ठीक नेपाल की सीमा पर है।',
        bn: 'এই জেলার রক্সৌল শহর ঠিক নেপালের সীমান্তে।',
      },
    ],
  },
  {
    id: 'hajipur',
    name: { en: 'Hajipur', hi: 'हाजीपुर', bn: 'হাজিপুর' },
    state: BIHAR,
    alt: ['haajipur', 'vaishali', 'वैशाली', 'বৈশালী', 'हाजिपुर', 'হাজীপুর'],
    facts: [
      {
        en: 'It sits where the Gandak river meets the Ganga, right across from Patna.',
        hi: 'यह वहाँ बसा है जहाँ गंडक नदी गंगा से मिलती है, ठीक पटना के सामने।',
        bn: 'এটা সেখানে, যেখানে গণ্ডক নদী গঙ্গায় মিশেছে, ঠিক পাটনার উল্টো দিকে।',
      },
      {
        en: 'It is famous for its sweet bananas.',
        hi: 'यह अपने मीठे केलों के लिए मशहूर है।',
        bn: 'এখানকার মিষ্টি কলা খুব বিখ্যাত।',
      },
      {
        en: 'Long ago Vaishali, in this district, was one of the world’s first republics, where leaders met to decide things together.',
        hi: 'बहुत पहले इस ज़िले का वैशाली दुनिया के पहले गणराज्यों में से एक था, जहाँ लोग मिलकर फ़ैसले करते थे।',
        bn: 'অনেক কাল আগে এই জেলার বৈশালী ছিল পৃথিবীর প্রথম প্রজাতন্ত্রগুলোর একটি, সেখানে সবাই মিলে সিদ্ধান্ত নিত।',
      },
      {
        en: 'Lord Mahavira was born near Vaishali, in this district.',
        hi: 'भगवान महावीर का जन्म इसी ज़िले में वैशाली के पास हुआ था।',
        bn: 'ভগবান মহাবীর এই জেলায় বৈশালীর কাছে জন্মেছিলেন।',
      },
      {
        en: 'At Vaishali stands a smooth stone pillar from Emperor Ashoka’s time, with a lion sitting on top.',
        hi: 'वैशाली में सम्राट अशोक के समय का एक चिकना पत्थर का स्तंभ है, जिसके ऊपर एक शेर बैठा है।',
        bn: 'বৈশালীতে সম্রাট অশোকের সময়ের একটা মসৃণ পাথরের স্তম্ভ আছে, তার মাথায় বসে আছে একটা সিংহ।',
      },
    ],
  },
  {
    id: 'munger',
    name: { en: 'Munger', hi: 'मुंगेर', bn: 'মুঙ্গের' },
    state: BIHAR,
    alt: ['monghyr', 'mungher', 'मुँगेर', 'মুঙ্গেড়'],
    facts: [
      {
        en: 'It sits on the Ganga, with an old fort standing right by the river.',
        hi: 'यह गंगा के किनारे बसा है, और नदी के पास ही एक पुराना क़िला है।',
        bn: 'শহরটা গঙ্গার তীরে, নদীর ধারেই আছে একটা পুরোনো কেল্লা।',
      },
      {
        en: 'At Sita Kund, near here, the water stays warm all year round.',
        hi: 'पास के सीताकुंड में पानी पूरे साल गर्म रहता है।',
        bn: 'কাছেই সীতাকুণ্ডে সারা বছর জল গরম থাকে।',
      },
      {
        en: 'The Bihar School of Yoga here is known all over the world.',
        hi: 'यहाँ का बिहार योग विद्यालय पूरी दुनिया में जाना जाता है।',
        bn: 'এখানকার বিহার যোগ বিদ্যালয় সারা পৃথিবীতে পরিচিত।',
      },
      {
        en: 'Long ago, the Nawab Mir Qasim made it the capital of Bengal.',
        hi: 'बहुत पहले बंगाल के नवाब मीर क़ासिम ने इसे अपनी राजधानी बनाया था।',
        bn: 'অনেক কাল আগে বাংলার নবাব মীর কাসিম একে তাঁর রাজধানী করেছিলেন।',
      },
      {
        en: 'Jamalpur, in this district, has one of the oldest railway workshops in India.',
        hi: 'इस ज़िले के जमालपुर में भारत के सबसे पुराने रेल कारख़ानों में से एक है।',
        bn: 'এই জেলার জামালপুরে ভারতের সবচেয়ে পুরোনো রেল কারখানাগুলোর একটি আছে।',
      },
    ],
  },
  {
    id: 'sasaram',
    name: { en: 'Sasaram', hi: 'सासाराम', bn: 'সাসারাম' },
    state: BIHAR,
    alt: ['sahsaram', 'sasraam', 'rohtas', 'सहसराम', 'रोहतास', 'রোহতাস'],
    facts: [
      {
        en: 'The great tomb of Sher Shah Suri stands here in the middle of a big lake.',
        hi: 'शेरशाह सूरी का विशाल मक़बरा यहाँ एक बड़ी झील के बीच में खड़ा है।',
        bn: 'শেরশাহ সুরির বিশাল সমাধিসৌধ এখানে একটা বড় দিঘির মাঝখানে দাঁড়িয়ে আছে।',
      },
      {
        en: 'The Grand Trunk Road, improved long ago by Sher Shah Suri, passes right through here.',
        hi: 'ग्रैंड ट्रंक रोड, जिसे बहुत पहले शेरशाह सूरी ने बेहतर बनवाया था, यहीं से होकर गुज़रती है।',
        bn: 'গ্র্যান্ড ট্রাঙ্ক রোড, যা অনেক কাল আগে শেরশাহ সুরি উন্নত করেছিলেন, এখান দিয়েই গেছে।',
      },
      {
        en: 'Rohtasgarh, a huge old fort on a hilltop, is in this district.',
        hi: 'पहाड़ की चोटी पर बना विशाल पुराना रोहतासगढ़ क़िला इसी ज़िले में है।',
        bn: 'পাহাড়ের চূড়ায় বিশাল পুরোনো রোহতাসগড় দুর্গ এই জেলাতেই।',
      },
      {
        en: 'In the rainy season, waterfalls like Manjhar Kund and Dhuan Kund pour down the hills nearby.',
        hi: 'बरसात में पास की पहाड़ियों से मांझर कुंड और धुआँ कुंड जैसे झरने गिरते हैं।',
        bn: 'বর্ষাকালে কাছের পাহাড় থেকে মাঞ্ঝর কুণ্ড আর ধুঁয়া কুণ্ডের মতো ঝরনা নেমে আসে।',
      },
      {
        en: 'It sits at the foot of the Kaimur hills, and lots of rice grows in the green fields around it.',
        hi: 'यह कैमूर की पहाड़ियों की तलहटी में है, और आसपास के हरे खेतों में ख़ूब धान उगता है।',
        bn: 'এটা কাইমুর পাহাড়ের পাদদেশে, আর চারপাশের সবুজ খেতে প্রচুর ধান হয়।',
      },
    ],
  },
  {
    id: 'biharsharif',
    name: { en: 'Biharsharif', hi: 'बिहारशरीफ़', bn: 'বিহারশরিফ' },
    state: BIHAR,
    alt: ['bihar sharif', 'bihar shareef', 'biharshareef', 'बिहार शरीफ', 'बिहारशरीफ', 'बिहार शरीफ़', 'বিহার শরিফ', 'বিহার শরীফ'],
    facts: [
      {
        en: 'It is the main town of Nalanda district.',
        hi: 'यह नालंदा ज़िले का मुख्य शहर है।',
        bn: 'এটা নালন্দা জেলার প্রধান শহর।',
      },
      {
        en: 'Long ago a great Buddhist place of learning called Odantapuri stood here.',
        hi: 'बहुत पहले यहाँ ओदंतपुरी नाम का एक बड़ा बौद्ध शिक्षा केंद्र था।',
        bn: 'অনেক কাল আগে এখানে ওদন্তপুরী নামে এক বড় বৌদ্ধ শিক্ষাকেন্দ্র ছিল।',
      },
      {
        en: 'The word Bihar comes from vihara, a home for Buddhist monks, and this town once had many of them.',
        hi: 'बिहार शब्द विहार से बना है, यानी बौद्ध भिक्षुओं का घर, और इस शहर में कभी बहुत से विहार थे।',
        bn: 'বিহার নামটা এসেছে বৌদ্ধ বিহার থেকে, মানে ভিক্ষুদের থাকার জায়গা, আর এই শহরে একসময় এমন অনেক বিহার ছিল।',
      },
      {
        en: 'The resting place of the Sufi saint Makhdoom Sharfuddin is here, and many people visit it.',
        hi: 'सूफ़ी संत मख़दूम शरफ़ुद्दीन की दरगाह यहीं है, जहाँ बहुत लोग आते हैं।',
        bn: 'সুফি সাধক মখদুম শরফুদ্দিনের দরগা এখানে, অনেক মানুষ সেখানে যান।',
      },
      {
        en: 'The ruins of old Nalanda and the hills of Rajgir are just a short trip away.',
        hi: 'पुराने नालंदा के खंडहर और राजगीर की पहाड़ियाँ यहाँ से थोड़ी ही दूर हैं।',
        bn: 'পুরোনো নালন্দার ধ্বংসাবশেষ আর রাজগিরের পাহাড় এখান থেকে অল্প দূরে।',
      },
    ],
  },

  // ─── Jharkhand ────────────────────────────────────────────────────────────
  {
    id: 'ranchi',
    name: { en: 'Ranchi', hi: 'रांची', bn: 'রাঁচি' },
    state: JHARKHAND,
    alt: ['ranchee', 'राँची', 'রাচি'],
    facts: [
      {
        en: 'It is the capital of Jharkhand.',
        hi: 'यह झारखंड की राजधानी है।',
        bn: 'এটা ঝাড়খণ্ডের রাজধানী।',
      },
      {
        en: 'It is called the City of Waterfalls, with Hundru, Dassam and Jonha falls close by.',
        hi: 'इसे झरनों का शहर कहते हैं, पास में ही हुंडरू, दशम और जोन्हा जलप्रपात हैं।',
        bn: 'একে ঝরনার শহর বলে, কাছেই আছে হুড্রু, দশম আর জোনহা জলপ্রপাত।',
      },
      {
        en: 'Mahendra Singh Dhoni, the famous cricket captain, was born and grew up here.',
        hi: 'मशहूर क्रिकेट कप्तान महेंद्र सिंह धोनी यहीं पैदा हुए और यहीं बड़े हुए।',
        bn: 'বিখ্যাত ক্রিকেট অধিনায়ক মহেন্দ্র সিং ধোনি এখানেই জন্মেছেন আর বড় হয়েছেন।',
      },
      {
        en: 'Its airport is named after Birsa Munda, the brave hero of the tribal people.',
        hi: 'यहाँ का हवाई अड्डा आदिवासियों के वीर नायक बिरसा मुंडा के नाम पर है।',
        bn: 'এখানকার বিমানবন্দরের নাম আদিবাসীদের বীর নায়ক বিরসা মুন্ডার নামে।',
      },
      {
        en: 'It sits high on a plateau, so its weather is cooler than the plains below.',
        hi: 'यह ऊँचे पठार पर बसा है, इसलिए यहाँ का मौसम नीचे के मैदानों से ठंडा रहता है।',
        bn: 'এটা উঁচু মালভূমির উপরে, তাই এখানকার আবহাওয়া নিচের সমতলের চেয়ে ঠান্ডা।',
      },
    ],
  },
  {
    id: 'jamshedpur',
    name: { en: 'Jamshedpur', hi: 'जमशेदपुर', bn: 'জামশেদপুর' },
    state: JHARKHAND,
    alt: ['tatanagar', 'tata nagar', 'टाटानगर', 'টাটানগর', 'jamsedpur'],
    facts: [
      {
        en: 'It is named after Jamsetji Tata, who dreamed of building a steel city here.',
        hi: 'इसका नाम जमशेदजी टाटा के नाम पर है, जिन्होंने यहाँ इस्पात का शहर बनाने का सपना देखा था।',
        bn: 'এর নাম জামশেদজি টাটার নামে, যিনি এখানে ইস্পাতের শহর গড়ার স্বপ্ন দেখেছিলেন।',
      },
      {
        en: 'The big Tata Steel plant here is one of the oldest steel plants in India.',
        hi: 'यहाँ टाटा स्टील का बड़ा कारख़ाना भारत के सबसे पुराने इस्पात कारख़ानों में से एक है।',
        bn: 'এখানকার টাটা স্টিলের বড় কারখানা ভারতের সবচেয়ে পুরোনো ইস্পাত কারখানাগুলোর একটি।',
      },
      {
        en: 'Its railway station is called Tatanagar.',
        hi: 'यहाँ के रेलवे स्टेशन का नाम टाटानगर है।',
        bn: 'এখানকার রেলস্টেশনের নাম টাটানগর।',
      },
      {
        en: 'Jubilee Park, a big green park with a lake and fountains, is loved by families here.',
        hi: 'जुबली पार्क, झील और फव्वारों वाला बड़ा हरा-भरा बाग़, यहाँ के परिवारों को बहुत पसंद है।',
        bn: 'জুবিলি পার্ক, ঝিল আর ফোয়ারায় ভরা বড় সবুজ বাগান, এখানকার পরিবারদের খুব প্রিয়।',
      },
      {
        en: 'Two rivers, the Subarnarekha and the Kharkai, meet here.',
        hi: 'यहाँ दो नदियाँ, स्वर्णरेखा और खरकई, आपस में मिलती हैं।',
        bn: 'এখানে দুটো নদী, সুবর্ণরেখা আর খরকাই, এসে মিশেছে।',
      },
    ],
  },
  {
    id: 'dhanbad',
    name: { en: 'Dhanbad', hi: 'धनबाद', bn: 'ধানবাদ' },
    state: JHARKHAND,
    alt: ['dhanbaad', 'ধনবাদ'],
    facts: [
      {
        en: 'It is called the Coal Capital of India, because so much coal is dug from the ground here.',
        hi: 'इसे भारत की कोयला राजधानी कहते हैं, क्योंकि यहाँ ज़मीन से बहुत सारा कोयला निकाला जाता है।',
        bn: 'একে ভারতের কয়লার রাজধানী বলে, কারণ এখানে মাটির নিচ থেকে প্রচুর কয়লা তোলা হয়।',
      },
      {
        en: 'IIT Dhanbad, once called the Indian School of Mines, is famous for teaching all about mining.',
        hi: 'आईआईटी धनबाद, जिसे पहले इंडियन स्कूल ऑफ़ माइंस कहते थे, खनन की पढ़ाई के लिए मशहूर है।',
        bn: 'আইআইটি ধানবাদ, আগে যার নাম ছিল ইন্ডিয়ান স্কুল অফ মাইনস, খনির পড়াশোনার জন্য বিখ্যাত।',
      },
      {
        en: 'Maithon Dam, on the Barakar river nearby, holds back a big blue lake.',
        hi: 'पास में बराकर नदी पर बने मैथन बाँध के पीछे एक बड़ी नीली झील है।',
        bn: 'কাছেই বরাকর নদীর উপর মাইথন বাঁধ, তার পিছনে বিরাট নীল জলাধার।',
      },
      {
        en: 'In Jharia nearby, coal fires have been burning deep under the ground for many, many years.',
        hi: 'पास के झरिया में ज़मीन के बहुत नीचे कोयले की आग बरसों-बरस से जल रही है।',
        bn: 'কাছের ঝরিয়ায় মাটির অনেক নিচে বহু বহু বছর ধরে কয়লার আগুন জ্বলছে।',
      },
      {
        en: 'It is a big railway junction, with many trains passing through every day.',
        hi: 'यह एक बड़ा रेलवे जंक्शन है, जहाँ से रोज़ बहुत सी रेलगाड़ियाँ गुज़रती हैं।',
        bn: 'এটা একটা বড় রেলওয়ে জংশন, রোজ এখান দিয়ে অনেক ট্রেন যায়।',
      },
    ],
  },
  {
    id: 'bokaro',
    name: { en: 'Bokaro', hi: 'बोकारो', bn: 'বোকারো' },
    state: JHARKHAND,
    alt: ['bokaro steel city', 'बोकारो स्टील सिटी', 'বোকারো স্টিল সিটি'],
    facts: [
      {
        en: 'It is home to Bokaro Steel Plant, one of the biggest steel plants in India.',
        hi: 'यहाँ बोकारो इस्पात कारख़ाना है, जो भारत के सबसे बड़े इस्पात कारख़ानों में से एक है।',
        bn: 'এখানে আছে বোকারো ইস্পাত কারখানা, ভারতের সবচেয়ে বড় ইস্পাত কারখানাগুলোর একটি।',
      },
      {
        en: 'The steel plant was built with help from the Soviet Union, today’s Russia.',
        hi: 'यह कारख़ाना सोवियत संघ, यानी आज के रूस, की मदद से बना था।',
        bn: 'এই কারখানা তৈরি হয়েছিল সোভিয়েত ইউনিয়নের, মানে আজকের রাশিয়ার, সাহায্যে।',
      },
      {
        en: 'It is called Bokaro Steel City, and it was planned with wide roads and neat sectors.',
        hi: 'इसे बोकारो स्टील सिटी कहते हैं, और इसे चौड़ी सड़कों और सेक्टरों के साथ योजना से बसाया गया।',
        bn: 'একে বোকারো স্টিল সিটি বলে, চওড়া রাস্তা আর সাজানো সেক্টর দিয়ে পরিকল্পনা করে গড়া শহর।',
      },
      {
        en: 'The Damodar river flows through this district.',
        hi: 'दामोदर नदी इस ज़िले से होकर बहती है।',
        bn: 'দামোদর নদী এই জেলার মধ্যে দিয়ে বয়ে গেছে।',
      },
    ],
  },
  {
    id: 'deoghar',
    name: { en: 'Deoghar', hi: 'देवघर', bn: 'দেওঘর' },
    state: JHARKHAND,
    alt: ['devghar', 'baidyanath dham', 'baba dham', 'baidyanath', 'बैद्यनाथ धाम', 'बाबा धाम', 'बाबाधाम', 'বৈদ্যনাথ ধাম', 'বাবাধাম', 'বাবা ধাম'],
    facts: [
      {
        en: 'The Baidyanath temple here is one of the twelve Jyotirlingas of Lord Shiva.',
        hi: 'यहाँ का बैद्यनाथ मंदिर भगवान शिव के बारह ज्योतिर्लिंगों में से एक है।',
        bn: 'এখানকার বৈদ্যনাথ মন্দির ভগবান শিবের বারোটি জ্যোতির্লিঙ্গের একটি।',
      },
      {
        en: 'In the month of Shravan, kanwariyas walk all the way from Sultanganj, carrying Ganga water for Lord Shiva.',
        hi: 'सावन के महीने में काँवरिये सुल्तानगंज से पैदल चलकर भगवान शिव के लिए गंगाजल लाते हैं।',
        bn: 'শ্রাবণ মাসে কাঁওয়ারিয়ারা সুলতানগঞ্জ থেকে হেঁটে ভগবান শিবের জন্য গঙ্গাজল নিয়ে আসে।',
      },
      {
        en: 'Its name means home of the gods.',
        hi: 'इसके नाम का मतलब है देवताओं का घर।',
        bn: 'এর নামের মানে দেবতাদের ঘর।',
      },
      {
        en: 'Its peda, a soft milk sweet, is famous far and wide.',
        hi: 'यहाँ का पेड़ा, दूध से बनी नरम मिठाई, दूर-दूर तक मशहूर है।',
        bn: 'এখানকার প্যাঁড়া, দুধের তৈরি নরম মিষ্টি, দূর দূর পর্যন্ত বিখ্যাত।',
      },
      {
        en: 'Long ago, many families from Bengal came here for its fresh, healthy air.',
        hi: 'बहुत पहले बंगाल से कई परिवार यहाँ की साफ़, सेहतमंद हवा के लिए आते थे।',
        bn: 'আগেকার দিনে বাংলা থেকে অনেক পরিবার এখানে হাওয়া বদল করতে আসত।',
      },
    ],
  },
  {
    id: 'hazaribagh',
    name: { en: 'Hazaribagh', hi: 'हज़ारीबाग़', bn: 'হাজারিবাগ' },
    state: JHARKHAND,
    alt: ['hazaribag', 'hajaribagh', 'हजारीबाग', 'हज़ारीबाग', 'হাজারীবাগ'],
    facts: [
      {
        en: 'Its name is said to mean a thousand gardens.',
        hi: 'कहते हैं इसके नाम का मतलब है हज़ार बाग़।',
        bn: 'বলা হয়, এর নামের মানে হাজার বাগান।',
      },
      {
        en: 'The Hazaribagh Wildlife Sanctuary, full of forests, is home to deer and many birds.',
        hi: 'हज़ारीबाग़ वन्यजीव अभयारण्य घने जंगलों से भरा है, जहाँ हिरण और ढेर सारे पक्षी रहते हैं।',
        bn: 'হাজারিবাগ বন্যপ্রাণী অভয়ারণ্য ঘন জঙ্গলে ভরা, সেখানে হরিণ আর অনেক পাখি থাকে।',
      },
      {
        en: 'A pretty lake lies in the middle of the town.',
        hi: 'शहर के बीच में एक सुंदर झील है।',
        bn: 'শহরের মাঝখানে একটা সুন্দর ঝিল আছে।',
      },
      {
        en: 'It sits on the Chota Nagpur plateau, among green hills and forests.',
        hi: 'यह छोटानागपुर पठार पर, हरी पहाड़ियों और जंगलों के बीच बसा है।',
        bn: 'এটা ছোটনাগপুর মালভূমিতে, সবুজ পাহাড় আর জঙ্গলের মাঝে।',
      },
      {
        en: 'From Canary Hill, the whole town can be seen spread out below.',
        hi: 'कैनरी हिल से पूरा शहर नीचे फैला हुआ दिखता है।',
        bn: 'ক্যানারি হিল থেকে নিচে ছড়িয়ে থাকা পুরো শহরটা দেখা যায়।',
      },
    ],
  },

  // ─── West Bengal ──────────────────────────────────────────────────────────
  {
    id: 'kolkata',
    name: { en: 'Kolkata', hi: 'कोलकाता', bn: 'কলকাতা' },
    state: BENGAL,
    alt: ['calcutta', 'kolkatta', 'calcatta', 'kalkatta', 'कलकत्ता', 'কলিকাতা'],
    facts: [
      {
        en: 'The Howrah Bridge here stretches across the Hooghly river with no pillars standing in the water.',
        hi: 'यहाँ का हावड़ा ब्रिज हुगली नदी के ऊपर फैला है, और पानी में उसका एक भी खंभा नहीं है।',
        bn: 'এখানকার হাওড়া ব্রিজ হুগলি নদীর উপর দিয়ে চলে গেছে, অথচ জলে তার একটাও থাম নেই।',
      },
      {
        en: 'The Victoria Memorial, a grand white marble building, sits among wide green gardens.',
        hi: 'विक्टोरिया मेमोरियल, सफ़ेद संगमरमर की भव्य इमारत, बड़े हरे बग़ीचों के बीच खड़ी है।',
        bn: 'ভিক্টোরিয়া মেমোরিয়াল, সাদা মার্বেলের এক বিশাল সুন্দর বাড়ি, চারপাশে সবুজ বাগান।',
      },
      {
        en: 'Rabindranath Tagore, who wrote our national anthem, was born here at Jorasanko.',
        hi: 'हमारा राष्ट्रगान लिखने वाले रवींद्रनाथ टैगोर का जन्म यहीं जोड़ासाँको में हुआ था।',
        bn: 'আমাদের জাতীয় সংগীতের রচয়িতা রবীন্দ্রনাথ ঠাকুর এখানেই জোড়াসাঁকোয় জন্মেছিলেন।',
      },
      {
        en: 'India’s very first metro railway started here.',
        hi: 'भारत की सबसे पहली मेट्रो रेल यहीं शुरू हुई थी।',
        bn: 'ভারতের সবচেয়ে প্রথম মেট্রো রেল এখানেই চালু হয়েছিল।',
      },
      {
        en: 'During Durga Puja the whole city glows, with beautiful pandals on almost every street.',
        hi: 'दुर्गा पूजा में पूरा शहर जगमगा उठता है, लगभग हर गली में सुंदर पंडाल सजते हैं।',
        bn: 'দুর্গাপুজোয় গোটা শহর আলোয় ঝলমল করে, প্রায় প্রতিটা পাড়ায় সুন্দর প্যান্ডেল।',
      },
      {
        en: 'Soft, spongy rosogolla and sweet mishti doi are loved by everyone here.',
        hi: 'रुई जैसे नरम रसगुल्ले और मीठी मिष्टी दोई यहाँ सबको बहुत पसंद हैं।',
        bn: 'নরম তুলতুলে রসগোল্লা আর মিষ্টি দই এখানে সবার প্রিয়।',
      },
      {
        en: 'For many years it was the capital of British India.',
        hi: 'अंग्रेज़ों के राज में कई बरसों तक यह भारत की राजधानी रहा।',
        bn: 'অনেক বছর ধরে এটা ব্রিটিশ ভারতের রাজধানী ছিল।',
      },
      {
        en: 'The Indian Museum here is the oldest museum in India, and it even has an Egyptian mummy.',
        hi: 'यहाँ का भारतीय संग्रहालय भारत का सबसे पुराना संग्रहालय है, और उसमें मिस्र की एक ममी भी है।',
        bn: 'এখানকার ভারতীয় জাদুঘর ভারতের সবচেয়ে পুরোনো জাদুঘর, সেখানে মিশরের একটা মমিও আছে।',
      },
    ],
  },
  {
    id: 'howrah',
    name: { en: 'Howrah', hi: 'हावड़ा', bn: 'হাওড়া' },
    state: BENGAL,
    alt: ['haora', 'howra', 'hawrah', 'हाउड़ा', 'हावडा'],
    facts: [
      {
        en: 'Its railway station is one of the oldest and busiest in India.',
        hi: 'यहाँ का रेलवे स्टेशन भारत के सबसे पुराने और सबसे व्यस्त स्टेशनों में से एक है।',
        bn: 'এখানকার রেলস্টেশন ভারতের সবচেয়ে পুরোনো আর ব্যস্ত স্টেশনগুলোর একটি।',
      },
      {
        en: 'The famous Howrah Bridge joins it to Kolkata across the Hooghly river.',
        hi: 'मशहूर हावड़ा ब्रिज हुगली नदी के ऊपर से इसे कोलकाता से जोड़ता है।',
        bn: 'বিখ্যাত হাওড়া ব্রিজ হুগলি নদীর উপর দিয়ে একে কলকাতার সঙ্গে জুড়েছে।',
      },
      {
        en: 'In the Botanic Garden here grows the Great Banyan Tree, so wide that it looks like a whole forest.',
        hi: 'यहाँ के वनस्पति उद्यान में एक महान बरगद का पेड़ है, जो इतना फैला है कि पूरा जंगल लगता है।',
        bn: 'এখানকার বোটানিক্যাল গার্ডেনে আছে বিশাল এক বটগাছ, এত ছড়ানো যে মনে হয় গোটা একটা জঙ্গল।',
      },
      {
        en: 'Belur Math, the home of the Ramakrishna Mission started by Swami Vivekananda, stands here by the river.',
        hi: 'स्वामी विवेकानंद के शुरू किए रामकृष्ण मिशन का मुख्य केंद्र बेलूर मठ यहीं नदी किनारे है।',
        bn: 'স্বামী বিবেকানন্দের প্রতিষ্ঠিত রামকৃষ্ণ মিশনের প্রধান কেন্দ্র বেলুড় মঠ এখানে গঙ্গার ধারে।',
      },
      {
        en: 'The Vidyasagar Setu, a bridge held up by long steel cables, also joins it to Kolkata.',
        hi: 'विद्यासागर सेतु, जो लंबे लोहे के तारों पर टिका पुल है, भी इसे कोलकाता से जोड़ता है।',
        bn: 'বিদ্যাসাগর সেতু, লম্বা ইস্পাতের তারে ঝোলানো সেতু, এটাকেও কলকাতার সঙ্গে জুড়েছে।',
      },
    ],
  },
  {
    id: 'siliguri',
    name: { en: 'Siliguri', hi: 'सिलीगुड़ी', bn: 'শিলিগুড়ি' },
    state: BENGAL,
    alt: ['shiliguri', 'siligudi', 'सिलिगुड़ी', 'सिलीगुडी', 'সিলিগুড়ি'],
    facts: [
      {
        en: 'It is called the Gateway to the North-East, because roads and trains to the north-eastern states pass through here.',
        hi: 'इसे पूर्वोत्तर का द्वार कहते हैं, क्योंकि पूर्वोत्तर राज्यों की सड़कें और रेलें यहीं से गुज़रती हैं।',
        bn: 'একে উত্তর-পূর্বের প্রবেশদ্বার বলে, কারণ উত্তর-পূর্বের রাজ্যগুলোয় যাওয়ার রাস্তা আর রেল এখান দিয়েই যায়।',
      },
      {
        en: 'It lies close to three countries: Nepal, Bhutan and Bangladesh.',
        hi: 'यह तीन देशों के पास है: नेपाल, भूटान और बांग्लादेश।',
        bn: 'এটা তিনটে দেশের কাছে: নেপাল, ভুটান আর বাংলাদেশ।',
      },
      {
        en: 'The Mahananda river flows through the city.',
        hi: 'महानंदा नदी इस शहर के बीच से बहती है।',
        bn: 'মহানন্দা নদী শহরের মধ্যে দিয়ে বয়ে গেছে।',
      },
      {
        en: 'Green tea gardens spread all around it as far as the eye can see.',
        hi: 'इसके चारों ओर जहाँ तक नज़र जाए, हरे-भरे चाय बागान फैले हैं।',
        bn: 'এর চারপাশে যতদূর চোখ যায় সবুজ চা-বাগান।',
      },
      {
        en: 'The little Darjeeling toy train begins its climb into the hills from near here.',
        hi: 'दार्जिलिंग की छोटी टॉय ट्रेन यहीं पास से पहाड़ों की चढ़ाई शुरू करती है।',
        bn: 'দার্জিলিংয়ের ছোট্ট টয় ট্রেন এখানকার কাছ থেকেই পাহাড়ে ওঠা শুরু করে।',
      },
    ],
  },
  {
    id: 'darjeeling',
    name: { en: 'Darjeeling', hi: 'दार्जिलिंग', bn: 'দার্জিলিং' },
    state: BENGAL,
    alt: ['darjiling', 'darjeling', 'दार्जीलिंग'],
    facts: [
      {
        en: 'Its tea is famous all over the world for its lovely smell.',
        hi: 'यहाँ की चाय अपनी प्यारी ख़ुशबू के लिए पूरी दुनिया में मशहूर है।',
        bn: 'এখানকার চা তার সুন্দর গন্ধের জন্য সারা পৃথিবীতে বিখ্যাত।',
      },
      {
        en: 'On clear mornings, snowy Kanchenjunga, the third highest mountain in the world, shines gold in the sunrise.',
        hi: 'साफ़ सुबह में दुनिया का तीसरा सबसे ऊँचा पहाड़, बर्फ़ से ढका कंचनजंगा, उगते सूरज में सुनहरा चमकता है।',
        bn: 'পরিষ্কার সকালে পৃথিবীর তৃতীয় উচ্চতম শৃঙ্গ, বরফে ঢাকা কাঞ্চনজঙ্ঘা, সূর্যোদয়ে সোনার মতো ঝলমল করে।',
      },
      {
        en: 'Its little toy train puffs up the hills, and it is a World Heritage Site.',
        hi: 'इसकी छोटी टॉय ट्रेन पहाड़ों पर चढ़ती है, और यह विश्व धरोहर है।',
        bn: 'এখানকার ছোট্ট টয় ট্রেন পাহাড় বেয়ে ওঠে, আর এটা বিশ্ব ঐতিহ্যের তালিকায় আছে।',
      },
      {
        en: 'Tenzing Norgay, one of the first two people to climb Mount Everest, made his home here.',
        hi: 'माउंट एवरेस्ट पर सबसे पहले चढ़ने वाले दो लोगों में से एक, तेनज़िंग नोर्गे, यहीं रहते थे।',
        bn: 'মাউন্ট এভারেস্টে প্রথম ওঠা দুজনের একজন, তেনজিং নোরগে, এখানেই থাকতেন।',
      },
      {
        en: 'Its zoo is home to red pandas and snow leopards.',
        hi: 'यहाँ के चिड़ियाघर में लाल पांडा और हिम तेंदुए रहते हैं।',
        bn: 'এখানকার চিড়িয়াখানায় রেড পান্ডা আর তুষার চিতা থাকে।',
      },
    ],
  },
  {
    id: 'durgapur',
    name: { en: 'Durgapur', hi: 'दुर्गापुर', bn: 'দুর্গাপুর' },
    state: BENGAL,
    alt: ['durgapore'],
    facts: [
      {
        en: 'It is a steel city, with a big steel plant.',
        hi: 'यह इस्पात का शहर है, यहाँ इस्पात का एक बड़ा कारख़ाना है।',
        bn: 'এটা ইস্পাতের শহর, এখানে একটা বড় ইস্পাত কারখানা আছে।',
      },
      {
        en: 'The Durgapur Barrage holds back the Damodar river to send water to farmers’ fields.',
        hi: 'दुर्गापुर बराज दामोदर नदी का पानी रोककर किसानों के खेतों तक पहुँचाता है।',
        bn: 'দুর্গাপুর ব্যারেজ দামোদর নদীর জল আটকে চাষিদের খেতে পৌঁছে দেয়।',
      },
      {
        en: 'NIT Durgapur, a well-known engineering college, is here.',
        hi: 'यहाँ एनआईटी दुर्गापुर है, एक जाना-माना इंजीनियरिंग कॉलेज।',
        bn: 'এখানে আছে এনআইটি দুর্গাপুর, একটা নামকরা ইঞ্জিনিয়ারিং কলেজ।',
      },
      {
        en: 'It is a planned city, built with many factories, schools and green spaces.',
        hi: 'यह योजना बनाकर बसाया गया शहर है, जिसमें कई कारख़ाने, स्कूल और हरी-भरी जगहें हैं।',
        bn: 'এটা পরিকল্পনা করে গড়া শহর, এখানে অনেক কারখানা, স্কুল আর সবুজ জায়গা।',
      },
    ],
  },
  {
    id: 'asansol',
    name: { en: 'Asansol', hi: 'आसनसोल', bn: 'আসানসোল' },
    state: BENGAL,
    alt: ['asansole'],
    facts: [
      {
        en: 'Coal has been dug around here for a very long time, in one of India’s oldest coalfields.',
        hi: 'यहाँ आसपास बहुत लंबे समय से कोयला निकाला जाता है, यह भारत के सबसे पुराने कोयला क्षेत्रों में से एक है।',
        bn: 'এখানকার আশেপাশে বহুদিন ধরে কয়লা তোলা হয়, এটা ভারতের সবচেয়ে পুরোনো কয়লাখনি অঞ্চলগুলোর একটি।',
      },
      {
        en: 'Kazi Nazrul Islam, the Rebel Poet, was born at Churulia, close to here.',
        hi: 'विद्रोही कवि काज़ी नज़रुल इस्लाम का जन्म यहाँ पास के चुरुलिया गाँव में हुआ था।',
        bn: 'বিদ্রোহী কবি কাজী নজরুল ইসলাম কাছেই চুরুলিয়া গ্রামে জন্মেছিলেন।',
      },
      {
        en: 'It is a big railway town, with trains running in every direction.',
        hi: 'यह रेल का एक बड़ा शहर है, जहाँ से हर दिशा में रेलगाड़ियाँ जाती हैं।',
        bn: 'এটা রেলের এক বড় শহর, এখান থেকে সব দিকে ট্রেন যায়।',
      },
      {
        en: 'The steel plant at Burnpur, in Asansol, is one of the oldest in India.',
        hi: 'आसनसोल के बर्नपुर का इस्पात कारख़ाना भारत के सबसे पुराने कारख़ानों में से एक है।',
        bn: 'আসানসোলের বার্নপুরের ইস্পাত কারখানা ভারতের সবচেয়ে পুরোনোগুলোর একটি।',
      },
    ],
  },
  {
    id: 'kharagpur',
    name: { en: 'Kharagpur', hi: 'खड़गपुर', bn: 'খড়্গপুর' },
    state: BENGAL,
    alt: ['kharagpore', 'khargpur', 'खड़्गपुर', 'खरगपुर', 'খড়গপুর'],
    facts: [
      {
        en: 'India’s very first IIT was started here.',
        hi: 'भारत का सबसे पहला आईआईटी यहीं शुरू हुआ था।',
        bn: 'ভারতের সবচেয়ে প্রথম আইআইটি এখানেই শুরু হয়েছিল।',
      },
      {
        en: 'Its railway platform is one of the longest in the world.',
        hi: 'यहाँ का रेलवे प्लेटफ़ॉर्म दुनिया के सबसे लंबे प्लेटफ़ॉर्मों में से एक है।',
        bn: 'এখানকার রেলের প্ল্যাটফর্ম পৃথিবীর সবচেয়ে লম্বা প্ল্যাটফর্মগুলোর একটি।',
      },
      {
        en: 'The IIT began in an old prison building at Hijli, which is now a museum.',
        hi: 'आईआईटी की शुरुआत हिजली की एक पुरानी जेल की इमारत में हुई थी, जो अब संग्रहालय है।',
        bn: 'আইআইটি শুরু হয়েছিল হিজলির একটা পুরোনো জেলখানার বাড়িতে, সেটা এখন জাদুঘর।',
      },
      {
        en: 'It has a big railway workshop where engines and coaches are repaired.',
        hi: 'यहाँ एक बड़ा रेल कारख़ाना है, जहाँ इंजन और डिब्बों की मरम्मत होती है।',
        bn: 'এখানে রেলের একটা বড় কারখানা আছে, যেখানে ইঞ্জিন আর কামরা সারানো হয়।',
      },
    ],
  },
  {
    id: 'murshidabad',
    name: { en: 'Murshidabad', hi: 'मुर्शिदाबाद', bn: 'মুর্শিদাবাদ' },
    state: BENGAL,
    alt: ['murshidabaad', 'murshidbad', 'मुर्शीदाबाद'],
    facts: [
      {
        en: 'It was once the capital of the Nawabs of Bengal.',
        hi: 'यह कभी बंगाल के नवाबों की राजधानी था।',
        bn: 'এটা একসময় বাংলার নবাবদের রাজধানী ছিল।',
      },
      {
        en: 'Hazarduari Palace here is named for its thousand doors, and some of them are only pretend doors.',
        hi: 'यहाँ का हज़ारद्वारी महल अपने हज़ार दरवाज़ों के लिए जाना जाता है, और उनमें से कुछ दरवाज़े नकली हैं।',
        bn: 'এখানকার হাজারদুয়ারি প্রাসাদের নাম তার হাজারটা দরজার জন্য, আর তার কিছু দরজা আসলে নকল।',
      },
      {
        en: 'It sits on the banks of the Bhagirathi river.',
        hi: 'यह भागीरथी नदी के किनारे बसा है।',
        bn: 'শহরটা ভাগীরথী নদীর তীরে।',
      },
      {
        en: 'Its silk and its sweet mangoes are famous all over Bengal.',
        hi: 'यहाँ का रेशम और मीठे आम पूरे बंगाल में मशहूर हैं।',
        bn: 'এখানকার রেশম আর মিষ্টি আম গোটা বাংলায় বিখ্যাত।',
      },
      {
        en: 'The famous Battle of Plassey was fought at Palashi, in this district.',
        hi: 'प्रसिद्ध प्लासी का युद्ध इसी ज़िले के पलाशी में हुआ था।',
        bn: 'বিখ্যাত পলাশীর যুদ্ধ এই জেলার পলাশীতেই হয়েছিল।',
      },
    ],
  },
  {
    id: 'shantiniketan',
    name: { en: 'Shantiniketan', hi: 'शांतिनिकेतन', bn: 'শান্তিনিকেতন' },
    state: BENGAL,
    alt: ['santiniketan', 'shanti niketan', 'bolpur', 'शान्तिनिकेतन', 'बोलपुर', 'বোলপুর'],
    facts: [
      {
        en: 'Rabindranath Tagore started a school here where children study outdoors, under the trees.',
        hi: 'रवींद्रनाथ टैगोर ने यहाँ एक स्कूल शुरू किया, जहाँ बच्चे खुले में पेड़ों के नीचे पढ़ते हैं।',
        bn: 'রবীন্দ্রনাথ ঠাকুর এখানে একটা স্কুল শুরু করেন, যেখানে ছেলেমেয়েরা খোলা আকাশের নিচে গাছতলায় পড়ে।',
      },
      {
        en: 'Tagore also founded Visva-Bharati University here.',
        hi: 'टैगोर ने यहीं विश्वभारती विश्वविद्यालय की स्थापना भी की।',
        bn: 'রবীন্দ্রনাথ এখানেই বিশ্বভারতী বিশ্ববিদ্যালয় প্রতিষ্ঠা করেন।',
      },
      {
        en: 'It is a World Heritage Site, treasured for its art and its open, peaceful way of learning.',
        hi: 'यह विश्व धरोहर है, अपनी कला और खुली, शांत पढ़ाई के लिए।',
        bn: 'এটা বিশ্ব ঐতিহ্যবাহী স্থান, এর শিল্প আর খোলামেলা, শান্ত শিক্ষার জন্য।',
      },
      {
        en: 'In winter, the big Poush Mela fair fills it with Baul songs and handmade crafts.',
        hi: 'सर्दियों में यहाँ बड़ा पौष मेला लगता है, जिसमें बाउल गीत गूँजते हैं और हाथ से बनी चीज़ें बिकती हैं।',
        bn: 'শীতকালে বড় পৌষমেলা বসে, বাউল গান আর হাতের কাজের জিনিসে ভরে ওঠে।',
      },
      {
        en: 'In spring, Basanta Utsav is celebrated with songs, dances and bright colours.',
        hi: 'वसंत में यहाँ बसंत उत्सव गीत, नाच और रंगों के साथ मनाया जाता है।',
        bn: 'বসন্তে এখানে গান, নাচ আর রঙে বসন্ত উৎসব হয়।',
      },
    ],
  },

  // ─── Uttar Pradesh ────────────────────────────────────────────────────────
  {
    id: 'varanasi',
    name: { en: 'Varanasi', hi: 'वाराणसी', bn: 'বারাণসী' },
    state: UP,
    alt: ['banaras', 'benares', 'benaras', 'kashi', 'बनारस', 'काशी', 'বেনারস', 'কাশী'],
    facts: [
      {
        en: 'It is one of the oldest living cities in the world, on the banks of the Ganga.',
        hi: 'यह गंगा के किनारे बसा दुनिया के सबसे पुराने बसे हुए शहरों में से एक है।',
        bn: 'গঙ্গার তীরের এই শহর পৃথিবীর সবচেয়ে প্রাচীন জীবন্ত শহরগুলোর একটি।',
      },
      {
        en: 'Every evening the Ganga Aarti at Dashashwamedh Ghat glows with lamps, bells and songs.',
        hi: 'हर शाम दशाश्वमेध घाट पर गंगा आरती दीयों, घंटियों और भजनों से जगमगाती है।',
        bn: 'প্রতি সন্ধ্যায় দশাশ্বমেধ ঘাটে গঙ্গা আরতি প্রদীপ, ঘণ্টা আর গানে ঝলমল করে।',
      },
      {
        en: 'The Kashi Vishwanath temple here is one of the twelve Jyotirlingas of Lord Shiva.',
        hi: 'यहाँ का काशी विश्वनाथ मंदिर भगवान शिव के बारह ज्योतिर्लिंगों में से एक है।',
        bn: 'এখানকার কাশী বিশ্বনাথ মন্দির ভগবান শিবের বারোটি জ্যোতির্লিঙ্গের একটি।',
      },
      {
        en: 'Banarasi silk sarees, woven with shining gold threads, are famous everywhere.',
        hi: 'चमकीले सुनहरे धागों से बुनी बनारसी रेशमी साड़ियाँ हर जगह मशहूर हैं।',
        bn: 'ঝকঝকে সোনালি সুতোয় বোনা বেনারসি শাড়ি সব জায়গায় বিখ্যাত।',
      },
      {
        en: 'Sarnath, close by, is where the Buddha gave his very first teaching.',
        hi: 'पास का सारनाथ वह जगह है जहाँ बुद्ध ने अपना पहला उपदेश दिया था।',
        bn: 'কাছের সারনাথে বুদ্ধ তাঁর প্রথম উপদেশ দিয়েছিলেন।',
      },
    ],
  },
  {
    id: 'prayagraj',
    name: { en: 'Prayagraj', hi: 'प्रयागराज', bn: 'প্রয়াগরাজ' },
    state: UP,
    alt: ['allahabad', 'ilahabad', 'prayag', 'इलाहाबाद', 'प्रयाग', 'এলাহাবাদ', 'প্রয়াগ'],
    facts: [
      {
        en: 'Here the Ganga, the Yamuna and the unseen Saraswati meet, at a holy place called the Sangam.',
        hi: 'यहाँ गंगा, यमुना और अदृश्य सरस्वती मिलती हैं, इस पवित्र जगह को संगम कहते हैं।',
        bn: 'এখানে গঙ্গা, যমুনা আর অদৃশ্য সরস্বতী মিলেছে, এই পবিত্র জায়গাকে বলে সঙ্গম।',
      },
      {
        en: 'The Kumbh Mela held here is one of the biggest gatherings of people on Earth.',
        hi: 'यहाँ लगने वाला कुंभ मेला धरती पर लोगों के सबसे बड़े जमावड़ों में से एक है।',
        bn: 'এখানকার কুম্ভমেলা পৃথিবীতে মানুষের সবচেয়ে বড় সমাবেশগুলোর একটি।',
      },
      {
        en: 'Jawaharlal Nehru, India’s first Prime Minister, was born here, and his home Anand Bhavan is now a museum.',
        hi: 'भारत के पहले प्रधानमंत्री जवाहरलाल नेहरू यहीं जन्मे थे, और उनका घर आनंद भवन अब संग्रहालय है।',
        bn: 'ভারতের প্রথম প্রধানমন্ত্রী জওহরলাল নেহরু এখানে জন্মেছিলেন, তাঁর বাড়ি আনন্দ ভবন এখন জাদুঘর।',
      },
      {
        en: 'The film star Amitabh Bachchan was born here.',
        hi: 'फ़िल्म अभिनेता अमिताभ बच्चन का जन्म यहीं हुआ था।',
        bn: 'চলচ্চিত্র তারকা অমিতাভ বচ্চন এখানেই জন্মেছিলেন।',
      },
      {
        en: 'A big park here is named after Chandrashekhar Azad, the brave freedom fighter.',
        hi: 'यहाँ का एक बड़ा पार्क वीर स्वतंत्रता सेनानी चंद्रशेखर आज़ाद के नाम पर है।',
        bn: 'এখানকার একটা বড় পার্কের নাম বীর স্বাধীনতা সংগ্রামী চন্দ্রশেখর আজাদের নামে।',
      },
    ],
  },
  {
    id: 'lucknow',
    name: { en: 'Lucknow', hi: 'लखनऊ', bn: 'লখনউ' },
    state: UP,
    alt: ['lakhnau', 'lakhnow', 'lucknau', 'लखनउ', 'লখনৌ', 'লক্ষ্ণৌ'],
    facts: [
      {
        en: 'It is the capital of Uttar Pradesh, and sits on the banks of the Gomti river.',
        hi: 'यह उत्तर प्रदेश की राजधानी है और गोमती नदी के किनारे बसा है।',
        bn: 'এটা উত্তরপ্রদেশের রাজধানী, গোমতী নদীর তীরে।',
      },
      {
        en: 'It is called the City of Nawabs, famous for its polite manners, where people kindly let others go first.',
        hi: 'इसे नवाबों का शहर कहते हैं, यहाँ की तहज़ीब मशहूर है, जहाँ लोग प्यार से पहले आप कहते हैं।',
        bn: 'একে নবাবদের শহর বলে, এখানকার ভদ্রতা বিখ্যাত, মানুষ বিনয় করে বলে, আগে আপনি।',
      },
      {
        en: 'In the Bara Imambara is the Bhool Bhulaiya, a maze of passages where it is easy to get lost.',
        hi: 'बड़े इमामबाड़े में भूलभुलैया है, ऐसे रास्तों का जाल जिनमें खो जाना बहुत आसान है।',
        bn: 'বড় ইমামবাড়ায় আছে ভুলভুলাইয়া, এমন গলিপথের গোলকধাঁধা, যেখানে সহজেই পথ হারিয়ে যায়।',
      },
      {
        en: 'Chikankari, fine white embroidery on light cloth, is made here by skilled hands.',
        hi: 'चिकनकारी, हल्के कपड़े पर सफ़ेद धागे की बारीक कढ़ाई, यहाँ कुशल हाथों से की जाती है।',
        bn: 'চিকনকারি, হালকা কাপড়ের উপর সাদা সুতোর সূক্ষ্ম সেলাই, এখানে দক্ষ হাতে তৈরি হয়।',
      },
      {
        en: 'The Rumi Darwaza, a tall and grand old gateway, is one of the city’s best-loved sights.',
        hi: 'रूमी दरवाज़ा, एक ऊँचा और भव्य पुराना दरवाज़ा, इस शहर की सबसे प्यारी जगहों में से एक है।',
        bn: 'রুমি দরওয়াজা, এক উঁচু, জমকালো পুরোনো তোরণ, এই শহরের সবচেয়ে প্রিয় দৃশ্যগুলোর একটি।',
      },
    ],
  },
  {
    id: 'kanpur',
    name: { en: 'Kanpur', hi: 'कानपुर', bn: 'কানপুর' },
    state: UP,
    alt: ['cawnpore', 'kanpore', 'कानपूर'],
    facts: [
      {
        en: 'It is a big city on the banks of the Ganga.',
        hi: 'यह गंगा के किनारे बसा एक बड़ा शहर है।',
        bn: 'এটা গঙ্গার তীরের এক বড় শহর।',
      },
      {
        en: 'It is famous for leather goods, like shoes and bags, made in its factories.',
        hi: 'यह चमड़े के सामान, जैसे जूते और थैले, के लिए मशहूर है, जो यहाँ के कारख़ानों में बनते हैं।',
        bn: 'এখানকার কারখানায় তৈরি চামড়ার জিনিস, যেমন জুতো আর ব্যাগ, খুব বিখ্যাত।',
      },
      {
        en: 'Green Park here is a well-known cricket ground where India has played Test matches.',
        hi: 'यहाँ का ग्रीन पार्क एक मशहूर क्रिकेट मैदान है, जहाँ भारत ने टेस्ट मैच खेले हैं।',
        bn: 'এখানকার গ্রিন পার্ক এক বিখ্যাত ক্রিকেট মাঠ, যেখানে ভারত টেস্ট ম্যাচ খেলেছে।',
      },
      {
        en: 'IIT Kanpur, one of India’s top engineering colleges, is here.',
        hi: 'भारत के सबसे अच्छे इंजीनियरिंग कॉलेजों में से एक, आईआईटी कानपुर, यहीं है।',
        bn: 'ভারতের সেরা ইঞ্জিনিয়ারিং কলেজগুলোর একটি, আইআইটি কানপুর, এখানেই।',
      },
      {
        en: 'Bithoor, close by, is where Rani Lakshmibai of Jhansi spent her childhood.',
        hi: 'पास का बिठूर वह जगह है जहाँ झाँसी की रानी लक्ष्मीबाई ने अपना बचपन बिताया।',
        bn: 'কাছের বিঠুরে ঝাঁসির রানি লক্ষ্মীবাই তাঁর ছোটবেলা কাটিয়েছিলেন।',
      },
    ],
  },
  {
    id: 'agra',
    name: { en: 'Agra', hi: 'आगरा', bn: 'আগ্রা' },
    state: UP,
    alt: ['aagra', 'आग्रा'],
    facts: [
      {
        en: 'The Taj Mahal, one of the wonders of the world, shines here in white marble.',
        hi: 'दुनिया के अजूबों में से एक, ताजमहल, यहाँ सफ़ेद संगमरमर में चमकता है।',
        bn: 'পৃথিবীর বিস্ময়গুলোর একটি, তাজমহল, এখানে সাদা মার্বেলে ঝলমল করে।',
      },
      {
        en: 'Shah Jahan built the Taj Mahal in memory of his wife, Mumtaz Mahal.',
        hi: 'शाहजहाँ ने अपनी पत्नी मुमताज़ महल की याद में ताजमहल बनवाया था।',
        bn: 'শাহজাহান তাঁর স্ত্রী মমতাজ মহলের স্মৃতিতে তাজমহল তৈরি করিয়েছিলেন।',
      },
      {
        en: 'The mighty Agra Fort, built of red sandstone, stands here too.',
        hi: 'लाल बलुआ पत्थर से बना विशाल आगरा का क़िला भी यहीं है।',
        bn: 'লাল বেলেপাথরের তৈরি বিশাল আগ্রা দুর্গও এখানে।',
      },
      {
        en: 'It sits on the banks of the Yamuna river.',
        hi: 'यह यमुना नदी के किनारे बसा है।',
        bn: 'শহরটা যমুনা নদীর তীরে।',
      },
      {
        en: 'Petha, a soft, sweet treat made from ash gourd, is famous here.',
        hi: 'यहाँ का पेठा, सफ़ेद कद्दू से बनी नरम मीठी मिठाई, बहुत मशहूर है।',
        bn: 'এখানকার পেঠা, চালকুমড়ো দিয়ে তৈরি নরম মিষ্টি, খুব বিখ্যাত।',
      },
    ],
  },
  {
    id: 'gorakhpur',
    name: { en: 'Gorakhpur', hi: 'गोरखपुर', bn: 'গোরখপুর' },
    state: UP,
    alt: ['gorakhpore', 'gorakpur'],
    facts: [
      {
        en: 'It has one of the longest railway platforms in the world.',
        hi: 'यहाँ दुनिया के सबसे लंबे रेलवे प्लेटफ़ॉर्मों में से एक है।',
        bn: 'এখানে পৃথিবীর সবচেয়ে লম্বা রেল প্ল্যাটফর্মগুলোর একটি আছে।',
      },
      {
        en: 'It is named after the great yogi Guru Gorakhnath, and his temple stands here.',
        hi: 'इसका नाम महान योगी गुरु गोरखनाथ के नाम पर है, और उनका मंदिर यहीं है।',
        bn: 'এর নাম মহান যোগী গুরু গোরখনাথের নামে, আর তাঁর মন্দির এখানেই।',
      },
      {
        en: 'Gita Press here has printed holy books like the Gita and the Ramayana for many, many years.',
        hi: 'यहाँ की गीता प्रेस बरसों से गीता और रामायण जैसी पवित्र किताबें छापती आ रही है।',
        bn: 'এখানকার গীতা প্রেস বহু বছর ধরে গীতা আর রামায়ণের মতো পবিত্র বই ছাপছে।',
      },
      {
        en: 'The Rapti river flows past the city.',
        hi: 'राप्ती नदी इस शहर के पास से बहती है।',
        bn: 'রাপ্তি নদী এই শহরের পাশ দিয়ে বয়ে যায়।',
      },
      {
        en: 'Ramgarh Tal, a big lake in the city, is a lovely place for an evening walk.',
        hi: 'शहर में रामगढ़ ताल नाम की एक बड़ी झील है, जहाँ शाम को घूमना बहुत अच्छा लगता है।',
        bn: 'শহরে রামগড় তাল নামে একটা বড় হ্রদ আছে, সন্ধেবেলা বেড়ানোর সুন্দর জায়গা।',
      },
    ],
  },

  // ─── Big cities elsewhere ─────────────────────────────────────────────────
  {
    id: 'delhi',
    name: { en: 'Delhi', hi: 'दिल्ली', bn: 'দিল্লি' },
    state: { en: 'Delhi', hi: 'दिल्ली', bn: 'দিল্লি' },
    alt: ['new delhi', 'dilli', 'नई दिल्ली', 'नयी दिल्ली', 'দিল্লী', 'নয়াদিল্লি', 'নতুন দিল্লি'],
    facts: [
      {
        en: 'It is the capital of India, where Parliament meets to make the country’s laws.',
        hi: 'यह भारत की राजधानी है, जहाँ संसद देश के क़ानून बनाती है।',
        bn: 'এটা ভারতের রাজধানী, এখানে সংসদ দেশের আইন তৈরি করে।',
      },
      {
        en: 'Every Independence Day, the Prime Minister raises the flag at the Red Fort here.',
        hi: 'हर स्वतंत्रता दिवस पर प्रधानमंत्री यहाँ लाल क़िले पर तिरंगा फहराते हैं।',
        bn: 'প্রতি স্বাধীনতা দিবসে প্রধানমন্ত্রী এখানে লালকেল্লায় পতাকা তোলেন।',
      },
      {
        en: 'The Qutub Minar, a very tall tower of red stone, was built here hundreds of years ago.',
        hi: 'क़ुतुब मीनार, लाल पत्थर की बहुत ऊँची मीनार, यहाँ सैकड़ों साल पहले बनी थी।',
        bn: 'কুতুব মিনার, লাল পাথরের খুব উঁচু মিনার, এখানে কয়েকশো বছর আগে তৈরি হয়েছিল।',
      },
      {
        en: 'India Gate, a great stone arch, stands in memory of India’s brave soldiers.',
        hi: 'इंडिया गेट, पत्थर का एक विशाल दरवाज़ा, भारत के वीर सैनिकों की याद में बना है।',
        bn: 'ইন্ডিয়া গেট, পাথরের এক বিশাল তোরণ, ভারতের বীর সৈনিকদের স্মরণে তৈরি।',
      },
      {
        en: 'The Yamuna river flows through the city.',
        hi: 'यमुना नदी इस शहर से होकर बहती है।',
        bn: 'যমুনা নদী এই শহরের মধ্যে দিয়ে বয়ে গেছে।',
      },
      {
        en: 'Rashtrapati Bhavan, the President’s grand home, has hundreds of rooms and beautiful gardens.',
        hi: 'राष्ट्रपति भवन, राष्ट्रपति का भव्य घर, सैकड़ों कमरों और सुंदर बाग़ों वाला है।',
        bn: 'রাষ্ট্রপতি ভবন, রাষ্ট্রপতির বিশাল বাসভবন, সেখানে শত শত ঘর আর সুন্দর বাগান।',
      },
      {
        en: 'The Lotus Temple here is shaped like a giant white lotus flower.',
        hi: 'यहाँ का कमल मंदिर, जिसे लोटस टेंपल कहते हैं, एक बड़े सफ़ेद कमल के फूल जैसा दिखता है।',
        bn: 'এখানকার লোটাস টেম্পল দেখতে এক বিশাল সাদা পদ্মফুলের মতো।',
      },
      {
        en: 'In Chandni Chowk, in Old Delhi, busy lanes are full of shops and hot, crispy parathas.',
        hi: 'पुरानी दिल्ली के चाँदनी चौक की भीड़ भरी गलियाँ दुकानों और गरम-गरम पराठों से भरी हैं।',
        bn: 'পুরোনো দিল্লির চাঁদনি চকের ভিড়ভরা গলিগুলো দোকান আর গরম গরম পরোটায় ভরা।',
      },
    ],
  },
  {
    id: 'mumbai',
    name: { en: 'Mumbai', hi: 'मुंबई', bn: 'মুম্বই' },
    state: { en: 'Maharashtra', hi: 'महाराष्ट्र', bn: 'মহারাষ্ট্র' },
    alt: ['bombay', 'bambai', 'mumbay', 'बॉम्बे', 'बंबई', 'मुम्बई', 'বোম্বে', 'মুম্বাই'],
    facts: [
      {
        en: 'It was made from seven islands joined together long ago.',
        hi: 'यह बहुत पहले सात टापुओं को जोड़कर बना था।',
        bn: 'অনেক কাল আগে সাতটা দ্বীপ জুড়ে এই শহর তৈরি হয়েছিল।',
      },
      {
        en: 'The Gateway of India, a great stone arch, looks out over the Arabian Sea.',
        hi: 'गेटवे ऑफ़ इंडिया, पत्थर का एक विशाल दरवाज़ा, अरब सागर की ओर देखता है।',
        bn: 'গেটওয়ে অফ ইন্ডিয়া, পাথরের এক বিশাল তোরণ, আরব সাগরের দিকে মুখ করে দাঁড়িয়ে।',
      },
      {
        en: 'Many Hindi films are made here, in the film world called Bollywood.',
        hi: 'बहुत सी हिंदी फ़िल्में यहीं बनती हैं, इस फ़िल्मी दुनिया को बॉलीवुड कहते हैं।',
        bn: 'অনেক হিন্দি সিনেমা এখানে তৈরি হয়, এই সিনেমার জগৎকে বলে বলিউড।',
      },
      {
        en: 'Its dabbawalas carry thousands of lunch boxes across the city every day, and almost never mix them up.',
        hi: 'यहाँ के डब्बावाले रोज़ हज़ारों टिफ़िन पूरे शहर में पहुँचाते हैं, और शायद ही कभी कोई गड़बड़ होती है।',
        bn: 'এখানকার ডাব্বাওয়ালারা রোজ হাজার হাজার টিফিন বাক্স গোটা শহরে পৌঁছে দেন, প্রায় কখনো ভুল হয় না।',
      },
      {
        en: 'Vada pav, a spicy potato fritter tucked in a soft bun, is the city’s favourite snack.',
        hi: 'वड़ा पाव, नरम पाव में रखा चटपटा आलू वड़ा, इस शहर का सबसे पसंदीदा नाश्ता है।',
        bn: 'বড়া পাও, নরম পাউরুটির মধ্যে ঝাল আলুর বড়া, এই শহরের সবচেয়ে প্রিয় জলখাবার।',
      },
      {
        en: 'At night, the lights along Marine Drive curve by the sea like a sparkling necklace, called the Queen’s Necklace.',
        hi: 'रात में समंदर किनारे मरीन ड्राइव की बत्तियाँ चमकते हार जैसी दिखती हैं, इसलिए इसे रानी का हार कहते हैं।',
        bn: 'রাতে সমুদ্রের ধারে মেরিন ড্রাইভের আলোগুলো ঝলমলে হারের মতো দেখায়, তাই একে বলে রানির হার।',
      },
      {
        en: 'During Ganesh Chaturthi, huge Ganesh idols are carried through the streets with music and dancing.',
        hi: 'गणेश चतुर्थी में बड़ी-बड़ी गणेश मूर्तियाँ गाजे-बाजे और नाच के साथ सड़कों पर निकलती हैं।',
        bn: 'গণেশ চতুর্থীতে বিশাল বিশাল গণেশ মূর্তি গান-বাজনা আর নাচের সঙ্গে রাস্তায় বেরোয়।',
      },
      {
        en: 'Its grand old railway station, Chhatrapati Shivaji Maharaj Terminus, is a World Heritage Site.',
        hi: 'यहाँ का भव्य पुराना रेलवे स्टेशन, छत्रपति शिवाजी महाराज टर्मिनस, विश्व धरोहर है।',
        bn: 'এখানকার জমকালো পুরোনো রেলস্টেশন, ছত্রপতি শিবাজি মহারাজ টার্মিনাস, বিশ্ব ঐতিহ্যবাহী স্থান।',
      },
    ],
  },
  {
    id: 'chennai',
    name: { en: 'Chennai', hi: 'चेन्नई', bn: 'চেন্নাই' },
    state: { en: 'Tamil Nadu', hi: 'तमिलनाडु', bn: 'তামিলনাড়ু' },
    alt: ['madras', 'chenai', 'मद्रास', 'মাদ্রাজ'],
    facts: [
      {
        en: 'It sits on the Bay of Bengal, and its Marina Beach is one of the longest city beaches in the world.',
        hi: 'यह बंगाल की खाड़ी के किनारे है, और यहाँ का मरीना बीच दुनिया के सबसे लंबे शहरी समुद्र तटों में से एक है।',
        bn: 'এটা বঙ্গোপসাগরের ধারে, আর এখানকার মেরিনা বিচ পৃথিবীর সবচেয়ে লম্বা শহুরে সমুদ্রসৈকতগুলোর একটি।',
      },
      {
        en: 'It used to be called Madras.',
        hi: 'पहले इसका नाम मद्रास था।',
        bn: 'আগে এর নাম ছিল মাদ্রাজ।',
      },
      {
        en: 'Idli, dosa and filter coffee make a favourite breakfast here.',
        hi: 'इडली, डोसा और फ़िल्टर कॉफ़ी यहाँ का पसंदीदा नाश्ता है।',
        bn: 'ইডলি, দোসা আর ফিল্টার কফি এখানকার প্রিয় জলখাবার।',
      },
      {
        en: 'Fort St. George here is one of the first forts the British built in India.',
        hi: 'यहाँ का फ़ोर्ट सेंट जॉर्ज भारत में अंग्रेज़ों के बनाए सबसे पहले क़िलों में से एक है।',
        bn: 'এখানকার ফোর্ট সেন্ট জর্জ ভারতে ইংরেজদের তৈরি সবচেয়ে প্রথম দুর্গগুলোর একটি।',
      },
      {
        en: 'Every December the city fills with music and dance festivals, full of Bharatanatyam and Carnatic music.',
        hi: 'हर दिसंबर में यह शहर संगीत और नृत्य उत्सवों से भर जाता है, भरतनाट्यम और कर्नाटक संगीत के साथ।',
        bn: 'প্রতি ডিসেম্বরে শহর গান আর নাচের উৎসবে ভরে ওঠে, ভরতনাট্যম আর কর্ণাটকী সংগীতে।',
      },
    ],
  },
  {
    id: 'bengaluru',
    name: { en: 'Bengaluru', hi: 'बेंगलुरु', bn: 'বেঙ্গালুরু' },
    state: { en: 'Karnataka', hi: 'कर्नाटक', bn: 'কর্ণাটক' },
    alt: ['bangalore', 'bengalore', 'bangaluru', 'बैंगलोर', 'बंगलौर', 'बेंगलूरु', 'বাঙ্গালোর', 'ব্যাঙ্গালোর'],
    facts: [
      {
        en: 'It is called the Garden City, with big green parks like Lalbagh and Cubbon Park.',
        hi: 'इसे बाग़ों का शहर कहते हैं, यहाँ लालबाग़ और कब्बन पार्क जैसे बड़े हरे बाग़ हैं।',
        bn: 'একে বাগানের শহর বলে, এখানে লালবাগ আর কাবন পার্কের মতো বড় সবুজ বাগান আছে।',
      },
      {
        en: 'So many computer companies work here that it is called the Silicon Valley of India.',
        hi: 'यहाँ इतनी कंप्यूटर कंपनियाँ हैं कि इसे भारत की सिलिकॉन वैली कहते हैं।',
        bn: 'এখানে এত কম্পিউটার কোম্পানি যে একে ভারতের সিলিকন ভ্যালি বলে।',
      },
      {
        en: 'ISRO, India’s space agency that sends rockets and satellites into space, has its headquarters here.',
        hi: 'इसरो, भारत की अंतरिक्ष संस्था जो रॉकेट और उपग्रह अंतरिक्ष में भेजती है, का मुख्यालय यहीं है।',
        bn: 'ইসরো, ভারতের মহাকাশ সংস্থা, যারা রকেট আর উপগ্রহ মহাকাশে পাঠায়, তাদের প্রধান দপ্তর এখানে।',
      },
      {
        en: 'Lalbagh has a glass house where a big flower show is held.',
        hi: 'लालबाग़ में काँच का एक घर है, जहाँ फूलों की बड़ी प्रदर्शनी लगती है।',
        bn: 'লালবাগে কাচের একটা ঘর আছে, সেখানে বড় ফুলের প্রদর্শনী হয়।',
      },
      {
        en: 'It sits high on the Deccan plateau, so the weather is pleasant almost all year.',
        hi: 'यह ऊँचे दक्कन पठार पर बसा है, इसलिए यहाँ लगभग पूरे साल मौसम सुहाना रहता है।',
        bn: 'এটা উঁচু দাক্ষিণাত্য মালভূমিতে, তাই প্রায় সারা বছর আবহাওয়া মনোরম।',
      },
    ],
  },
  {
    id: 'hyderabad',
    name: { en: 'Hyderabad', hi: 'हैदराबाद', bn: 'হায়দরাবাদ' },
    state: { en: 'Telangana', hi: 'तेलंगाना', bn: 'তেলেঙ্গানা' },
    alt: ['hydrabad', 'haidarabad', 'हैद्राबाद', 'হায়দ্রাবাদ'],
    facts: [
      {
        en: 'The Charminar, with its four tall minarets, is the city’s most famous landmark.',
        hi: 'चारमीनार, अपनी चार ऊँची मीनारों के साथ, इस शहर की सबसे मशहूर पहचान है।',
        bn: 'চারমিনার, তার চারটে উঁচু মিনার নিয়ে, এই শহরের সবচেয়ে বিখ্যাত চিহ্ন।',
      },
      {
        en: 'Its biryani is famous all over India.',
        hi: 'यहाँ की बिरयानी पूरे भारत में मशहूर है।',
        bn: 'এখানকার বিরিয়ানি সারা ভারতে বিখ্যাত।',
      },
      {
        en: 'It is called the City of Pearls, for its old pearl markets.',
        hi: 'इसे मोतियों का शहर कहते हैं, यहाँ के पुराने मोती बाज़ारों की वजह से।',
        bn: 'একে মুক্তোর শহর বলে, এখানকার পুরোনো মুক্তোর বাজারের জন্য।',
      },
      {
        en: 'At Golconda Fort, a clap at the entrance can be heard far up at the top of the hill.',
        hi: 'गोलकुंडा क़िले के दरवाज़े पर बजाई गई ताली की आवाज़ पहाड़ी की चोटी तक सुनाई देती है।',
        bn: 'গোলকোন্ডা দুর্গের দরজায় হাততালি দিলে তার শব্দ পাহাড়ের চূড়া পর্যন্ত শোনা যায়।',
      },
      {
        en: 'A tall statue of the Buddha stands in the middle of Hussain Sagar lake.',
        hi: 'हुसैन सागर झील के बीच में बुद्ध की एक ऊँची मूर्ति खड़ी है।',
        bn: 'হুসেন সাগর হ্রদের মাঝখানে বুদ্ধের একটা উঁচু মূর্তি দাঁড়িয়ে আছে।',
      },
    ],
  },
  {
    id: 'jaipur',
    name: { en: 'Jaipur', hi: 'जयपुर', bn: 'জয়পুর' },
    state: { en: 'Rajasthan', hi: 'राजस्थान', bn: 'রাজস্থান' },
    alt: ['jaipore', 'pink city'],
    facts: [
      {
        en: 'It is called the Pink City, because its old buildings are painted pink.',
        hi: 'इसे गुलाबी शहर कहते हैं, क्योंकि यहाँ की पुरानी इमारतें गुलाबी रंग से रँगी हैं।',
        bn: 'একে গোলাপি শহর বলে, কারণ এখানকার পুরোনো বাড়িগুলো গোলাপি রঙে রাঙানো।',
      },
      {
        en: 'The Hawa Mahal has hundreds of tiny windows that let the cool breeze flow through.',
        hi: 'हवा महल में सैकड़ों छोटी-छोटी खिड़कियाँ हैं, जिनसे ठंडी हवा आती-जाती है।',
        bn: 'হাওয়া মহলে শত শত ছোট ছোট জানালা, যার মধ্যে দিয়ে ঠান্ডা হাওয়া খেলে যায়।',
      },
      {
        en: 'Jantar Mantar here has giant stone instruments for telling the time and studying the stars.',
        hi: 'यहाँ के जंतर मंतर में पत्थर के विशाल यंत्र हैं, जिनसे समय बताया जाता था और तारों को देखा जाता था।',
        bn: 'এখানকার যন্তর মন্তরে পাথরের বিশাল যন্ত্র আছে, যা দিয়ে সময় মাপা হত আর তারা দেখা হত।',
      },
      {
        en: 'Amber Fort, a beautiful palace-fort, sits on a hill just outside the city.',
        hi: 'आमेर का क़िला, एक सुंदर महल जैसा क़िला, शहर के पास एक पहाड़ी पर है।',
        bn: 'আমের দুর্গ, এক সুন্দর প্রাসাদ-দুর্গ, শহরের কাছেই একটা পাহাড়ের উপর।',
      },
      {
        en: 'It is the capital of Rajasthan, and is named after Maharaja Sawai Jai Singh, who built it.',
        hi: 'यह राजस्थान की राजधानी है, और इसका नाम इसे बसाने वाले महाराजा सवाई जयसिंह के नाम पर है।',
        bn: 'এটা রাজস্থানের রাজধানী, আর এর নাম এর প্রতিষ্ঠাতা মহারাজা সওয়াই জয় সিংহের নামে।',
      },
    ],
  },
  {
    id: 'bhubaneswar',
    name: { en: 'Bhubaneswar', hi: 'भुवनेश्वर', bn: 'ভুবনেশ্বর' },
    state: ODISHA,
    alt: ['bhubaneshwar', 'bhuvaneshwar', 'bhubaneswer', 'भुबनेश्वर'],
    facts: [
      {
        en: 'It is called the Temple City of India, with hundreds of old temples.',
        hi: 'इसे भारत का मंदिरों का शहर कहते हैं, यहाँ सैकड़ों पुराने मंदिर हैं।',
        bn: 'একে ভারতের মন্দিরের শহর বলে, এখানে শত শত পুরোনো মন্দির।',
      },
      {
        en: 'The great Lingaraj Temple of Lord Shiva is the biggest temple in the city.',
        hi: 'भगवान शिव का विशाल लिंगराज मंदिर इस शहर का सबसे बड़ा मंदिर है।',
        bn: 'ভগবান শিবের বিশাল লিঙ্গরাজ মন্দির এই শহরের সবচেয়ে বড় মন্দির।',
      },
      {
        en: 'It is the capital of Odisha.',
        hi: 'यह ओडिशा की राजधानी है।',
        bn: 'এটা ওড়িশার রাজধানী।',
      },
      {
        en: 'Nandankanan Zoo nearby is famous for its white tigers.',
        hi: 'पास का नंदनकानन चिड़ियाघर अपने सफ़ेद बाघों के लिए मशहूर है।',
        bn: 'কাছের নন্দনকানন চিড়িয়াখানা তার সাদা বাঘের জন্য বিখ্যাত।',
      },
      {
        en: 'In the Udayagiri and Khandagiri hills, little caves were carved out long ago as homes for Jain monks.',
        hi: 'उदयगिरि और खंडगिरि की पहाड़ियों में बहुत पहले जैन मुनियों के रहने के लिए छोटी-छोटी गुफ़ाएँ काटी गई थीं।',
        bn: 'উদয়গিরি আর খণ্ডগিরি পাহাড়ে অনেক কাল আগে জৈন সন্ন্যাসীদের থাকার জন্য ছোট ছোট গুহা কাটা হয়েছিল।',
      },
    ],
  },
  {
    id: 'puri',
    name: { en: 'Puri', hi: 'पुरी', bn: 'পুরী' },
    state: ODISHA,
    alt: ['jagannath puri', 'jagannathpuri', 'जगन्नाथ पुरी', 'जगन्नाथपुरी', 'জগন্নাথ পুরী', 'পুরি'],
    facts: [
      {
        en: 'The Jagannath Temple here is one of the four great holy places called the Char Dham.',
        hi: 'यहाँ का जगन्नाथ मंदिर चार धामों में से एक है।',
        bn: 'এখানকার জগন্নাথ মন্দির চার ধামের একটি।',
      },
      {
        en: 'In the Rath Yatra, giant wooden chariots carrying Lord Jagannath, Balabhadra and Subhadra are pulled through the streets.',
        hi: 'रथ यात्रा में भगवान जगन्नाथ, बलभद्र और सुभद्रा के विशाल लकड़ी के रथ सड़कों पर खींचे जाते हैं।',
        bn: 'রথযাত্রায় জগন্নাথ, বলভদ্র আর সুভদ্রার বিশাল কাঠের রথ রাস্তায় টেনে নিয়ে যাওয়া হয়।',
      },
      {
        en: 'Its long golden beach on the Bay of Bengal is loved by families.',
        hi: 'बंगाल की खाड़ी पर इसका लंबा सुनहरा समुद्र तट परिवारों को बहुत भाता है।',
        bn: 'বঙ্গোপসাগরের ধারে এর লম্বা সোনালি সৈকত পরিবারদের খুব প্রিয়।',
      },
      {
        en: 'The Konark Sun Temple, built like a giant chariot with huge stone wheels, is not far away.',
        hi: 'कोणार्क का सूर्य मंदिर, जो पत्थर के बड़े-बड़े पहियों वाले विशाल रथ जैसा बना है, यहाँ से ज़्यादा दूर नहीं।',
        bn: 'কোনারকের সূর্য মন্দির, পাথরের বিশাল চাকাওয়ালা এক বিরাট রথের মতো, এখান থেকে বেশি দূরে নয়।',
      },
      {
        en: 'Sand artists make huge, amazing sculptures on its beach.',
        hi: 'यहाँ के समुद्र तट पर रेत के कलाकार बड़ी-बड़ी अद्भुत मूर्तियाँ बनाते हैं।',
        bn: 'এখানকার সৈকতে বালির শিল্পীরা বিরাট বিরাট অবাক করা মূর্তি গড়েন।',
      },
    ],
  },
  {
    id: 'guwahati',
    name: { en: 'Guwahati', hi: 'गुवाहाटी', bn: 'গুয়াহাটি' },
    state: { en: 'Assam', hi: 'असम', bn: 'অসম' },
    alt: ['gauhati', 'guwahti', 'गौहाटी', 'গৌহাটি'],
    facts: [
      {
        en: 'It sits on the banks of the mighty Brahmaputra river.',
        hi: 'यह विशाल ब्रह्मपुत्र नदी के किनारे बसा है।',
        bn: 'এটা বিশাল ব্রহ্মপুত্র নদের তীরে।',
      },
      {
        en: 'The Kamakhya Temple stands on Nilachal hill here.',
        hi: 'कामाख्या मंदिर यहाँ नीलाचल पहाड़ी पर है।',
        bn: 'কামাখ্যা মন্দির এখানে নীলাচল পাহাড়ের উপর।',
      },
      {
        en: 'Umananda, a tiny island with a temple, sits in the middle of the Brahmaputra here.',
        hi: 'उमानंद, मंदिर वाला एक छोटा सा टापू, यहाँ ब्रह्मपुत्र के बीच में है।',
        bn: 'উমানন্দ, মন্দিরসহ একটা ছোট্ট দ্বীপ, এখানে ব্রহ্মপুত্রের মাঝখানে।',
      },
      {
        en: 'It is the biggest city in the North-East of India.',
        hi: 'यह पूर्वोत्तर भारत का सबसे बड़ा शहर है।',
        bn: 'এটা উত্তর-পূর্ব ভারতের সবচেয়ে বড় শহর।',
      },
      {
        en: 'During Bihu, Assam’s joyful harvest festival, the city fills with dancing, drums and songs.',
        hi: 'असम के ख़ुशियों भरे फ़सल त्योहार बिहू में शहर नाच, ढोल और गीतों से भर जाता है।',
        bn: 'অসমের আনন্দের ফসলের উৎসব বিহুতে শহর নাচ, ঢোল আর গানে ভরে ওঠে।',
      },
    ],
  },
  {
    id: 'ahmedabad',
    name: { en: 'Ahmedabad', hi: 'अहमदाबाद', bn: 'আহমেদাবাদ' },
    state: { en: 'Gujarat', hi: 'गुजरात', bn: 'গুজরাট' },
    alt: ['amdavad', 'ahmadabad', 'अमदावाद', 'আমেদাবাদ', 'আহমদাবাদ'],
    facts: [
      {
        en: 'Mahatma Gandhi lived at Sabarmati Ashram here, by the Sabarmati river, and set off on the Salt March from it.',
        hi: 'महात्मा गांधी यहाँ साबरमती नदी के किनारे साबरमती आश्रम में रहते थे, और वहीं से दांडी यात्रा पर निकले थे।',
        bn: 'মহাত্মা গান্ধী এখানে সবরমতী নদীর ধারে সবরমতী আশ্রমে থাকতেন, আর সেখান থেকেই ডান্ডি অভিযানে বেরিয়েছিলেন।',
      },
      {
        en: 'It was the first city in India to be named a World Heritage City.',
        hi: 'यह भारत का पहला शहर है जिसे विश्व धरोहर शहर का दर्जा मिला।',
        bn: 'এটা ভারতের প্রথম শহর, যাকে বিশ্ব ঐতিহ্যবাহী শহরের স্বীকৃতি দেওয়া হয়েছে।',
      },
      {
        en: 'During Uttarayan in January, the sky fills with thousands of colourful kites.',
        hi: 'जनवरी में उत्तरायण के दिन आसमान हज़ारों रंग-बिरंगी पतंगों से भर जाता है।',
        bn: 'জানুয়ারিতে উত্তরায়ণের দিন আকাশ হাজার হাজার রঙিন ঘুড়িতে ভরে যায়।',
      },
      {
        en: 'The Narendra Modi Stadium here is the biggest cricket stadium in the world.',
        hi: 'यहाँ का नरेंद्र मोदी स्टेडियम दुनिया का सबसे बड़ा क्रिकेट स्टेडियम है।',
        bn: 'এখানকার নরেন্দ্র মোদী স্টেডিয়াম পৃথিবীর সবচেয়ে বড় ক্রিকেট স্টেডিয়াম।',
      },
      {
        en: 'Dhokla and fafda, tasty Gujarati snacks, are loved here.',
        hi: 'ढोकला और फाफड़ा, गुजरात के स्वादिष्ट नाश्ते, यहाँ सबको पसंद हैं।',
        bn: 'ধোকলা আর ফাফড়া, গুজরাটের সুস্বাদু জলখাবার, এখানে সবার প্রিয়।',
      },
    ],
  },
]
