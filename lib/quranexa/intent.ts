import type { Locale } from "./types";

// Someone describing their own wish to die needs a person, not a search result.
// Questions about the ruling stay ordinary study questions.
export function inDistress(text: string) {
  const q = text.toLowerCase().normalize("NFKC").replace(/[’`]/g, "'").replace(/\s+/g, " ");
  return (
    /\b(?:i|i'm|im|i've|me)\b.{0,40}\b(?:want to die|wanna die|kill(?:ing)? myself|end(?:ing)? my (?:own )?life|suicidal|hurt(?:ing)? myself|(?:don't|dont|do not) want to (?:live|be alive|exist))\b/.test(q) ||
    /\b(?:khud ?kh?ushi|suicide) (?:karna|karne|karlun|kar (?:lun|loon|lu|loo|lo?on ?ga))\b(?! ?(?:haram|halal|kaisa|gunah|kya))|\b(?:main|mein|me|mera|mujhe)\b.{0,30}\b(?:mar ?jana chaht[aiy]|marna chaht[aiy]|je+na nah?i chaht[aiy]|apni (?:jaan|zindagi) (?:lena|khatam))/.test(q) ||
    /خودکشی کر(?:نا چاہت|وں گ|نے کا دل)|(?:مرنا|مر جانا) چاہت|جینا نہیں چاہت|اپنی (?:جان لینا|زندگی ختم)|(?:أريد|اريد) (?:أن )?(?:أموت|اموت|أنتحر|انتحر)|(?:أنهي|انهي) حياتي|لا (?:أريد|اريد) (?:أن )?(?:أعيش|اعيش)/.test(q)
  );
}

// Only complete conversational messages qualify. A greeting followed by a
// substantive question must still reach retrieval and citation validation.
export function conversationCue(text: string) {
  if (inDistress(text)) return "care";
  const q = text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  if (
    /^(?:as+al+a+m(?:u|o)? (?:[oa] )?(?:a|e)l[aei]+[ky]u?m|assalamualaikum|sala+m|salam alaikum|aoa|السلام علیکم|السلام عليكم|سلام|اسلام علیکم)(?: ورحمۃ اللہ وبرکاتہ| ورحمة الله وبركاته)?$/.test(
      q,
    )
  )
    return "salam";
  if (
    /^(?:(?:hy+|hi+|hey+|hell+o+|hii|helo|hello there|yo|good (?:morning|evening|afternoon)|ہیلو|ہائے|مرحبا)(?: bro| there| exa| دوست)? ?)?(?:how (?:are you|r u)(?: doing)?|how s it going|k(?:ais|es)(?:e|y|i) ho|kya haal hai|آپ کیسے ہیں|کیسے ہو|كيف حالك)?$/.test(
      q,
    ) &&
    q
  )
    return "hello";
  if (
    /^(?:thank you(?: so much)?|thanks(?: bro)?|thx|shukriya|شکریہ|جزاک اللہ|جزاك الله خيرا|شكرا)$/.test(
      q,
    )
  )
    return "thanks";
  if (
    /^(?:who are you|what can you do|help|how do i use this|آپ کون ہیں|آپ کیا کر سکتے ہیں|مدد|من أنت|ماذا تفعل)$/.test(
      q,
    )
  )
    return "help";
  return null;
}
export type Cue = NonNullable<ReturnType<typeof conversationCue>> | "unrelated";
export function welcome(cue: Cue, locale: Locale) {
  const copy = {
    en: {
      care:
        "I’m glad you wrote this, and I’m sorry it feels this heavy. Are you safe right now? If you might act on these thoughts, please call your local emergency number, or go to someone you trust and stay with them. You can find a helpline in your country at findahelpline.com. I can share passages about hope and mercy, but please let a person be beside you in this too.",
      hello: "Hello! What would you like to explore today?",
      salam: "Wa alaykum as-salam! What would you like to learn today?",
      thanks: "You’re welcome. Is there anything else you’d like to explore?",
      help: "I’m Quran -EXA. I can help you find a verse, explore a Hadith or understand a passage with references.",
      examples: [
        "Explain Surah Al-Fatihah",
        "What does the Quran say about patience?",
      ],
    },
    ur: {
      care:
        "اچھا کیا کہ آپ نے یہ بات لکھی، اور افسوس ہے کہ آپ اتنے بوجھ سے گزر رہے ہیں۔ کیا آپ اس وقت محفوظ ہیں؟ اگر آپ کو لگے کہ آپ خود کو نقصان پہنچا سکتے ہیں تو ابھی اپنے علاقے کے ہنگامی نمبر پر فون کریں، یا کسی قابلِ اعتماد شخص کے پاس جا کر اس کے ساتھ رہیں۔ اپنے ملک کی مددگار لائن findahelpline.com پر مل سکتی ہے۔ میں امید اور رحمت کی آیات دکھا سکتا ہوں، مگر کسی اپنے کو بھی ضرور بتائیں۔",
      hello: "سلام! آج آپ کیا جاننا چاہتے ہیں؟",
      salam: "وعلیکم السلام! آج آپ کیا جاننا چاہتے ہیں؟",
      thanks: "خوش رہیے۔ کیا آپ کچھ اور پوچھنا چاہیں گے؟",
      help: "میں قرآن ایکسا ہوں۔ میں آیت تلاش کرنے، حدیث پڑھنے اور حوالے کے ساتھ کسی عبارت کو سمجھنے میں مدد کر سکتا ہوں۔",
      examples: [
        "سورۃ الفاتحہ کی وضاحت کریں",
        "قرآن میں صبر کے بارے میں کیا فرمایا گیا ہے؟",
      ],
    },
    ar: {
      care:
        "أحسنت أنك كتبت هذا، ويؤسفني أنك تحمل كل هذا الثقل. هل أنت بأمان الآن؟ إن شعرت أنك قد تؤذي نفسك فاتصل برقم الطوارئ في بلدك فورًا، أو اذهب إلى شخص تثق به وابقَ معه. يمكنك إيجاد خط مساعدة في بلدك عبر findahelpline.com. أستطيع أن أعرض لك آيات عن الأمل والرحمة، لكن اجعل إنسانًا بجانبك أيضًا.",
      hello: "مرحبًا! ماذا تود أن تستكشف اليوم؟",
      salam: "وعليكم السلام! ماذا تود أن تتعلم اليوم؟",
      thanks: "عفوًا، هل لديك سؤال آخر؟",
      help: "أنا مساعد قرآن إكسا. أساعدك في العثور على الآيات والأحاديث وفهم النصوص مع المراجع.",
      examples: ["اشرح سورة الفاتحة", "ماذا يقول القرآن عن الصبر؟"],
    },
  }[locale];
  return {
    text: cue === "unrelated" ? scopeMessage(locale) : copy[cue],
    examples:
      cue === "care"
        ? {
            en: ["Verses about hope and mercy", "Explain Surah Ad-Duha"],
            ur: ["امید اور رحمت کی آیات", "سورۃ الضحیٰ کی وضاحت کریں"],
            ar: ["آيات عن الأمل والرحمة", "اشرح سورة الضحى"],
          }[locale]
        : copy.examples,
  };
}

// Anchors are only retrieval hints. Resolve every ID against the installed
// corpus before passing it to AIO. Never use this list as an answer.
const themes: [RegExp, string[]][] = [
  [/\b(?:anger|angry|temper)\b|غصہ|غضب/i, ["3:134", "42:37"]],
  [
    /\b(?:lies|lying|falsehood|honesty|truthfulness)\b|جھوٹ|سچائی/i,
    ["33:70", "22:30", "9:119"],
  ],
  [/\b(?:debt|debts|loan|lending|borrow)\b|قرض/i, ["2:282", "2:280", "2:283"]],
  [/\b(?:envy|jealousy)\b|حسد/i, ["113:5", "4:32"]],

  [/ayat(?:ul| al| e)?[ -]?kursi|آیت الکرسی|آية الكرسي/i, ["2:255"]],
  [/fatih?a[h]?|فاتح[ہة]/i, ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"]],
  [
    /who is allah|tawh[ei]+d|oneness|ikhl[aā]+s|اللہ کون|توحید|اخلاص|allah (?:kon|kaun)/i,
    ["112:1", "112:2", "112:3", "112:4", "2:255"],
  ],
  [
    /purpose of (?:life|creation)|why (?:did allah create|were we created|are we here)|zindagi ka maqsad|زندگی کا مقصد/i,
    ["51:56", "67:2"],
  ],
  [/\b(?:wud[uh]u?|wazu|wuzu|ablution|tayammum)\b|وضو|تیمم/i, ["5:6", "4:43"]],
  [
    /\b(?:sabr|sabar|patien(?:t|ce)|hardship|difficulties|mushkil|tough times?)\b|صبر|مشکل/i,
    ["2:153", "2:155", "2:156", "2:157", "94:5", "94:6"],
  ],
  [
    /\b(?:anxi\w*|feel(?:ing)? (?:sad|lost)|depress\w*|sukoon|pareshan\w*|worr\w+|stress\w*|peace of mind)\b|پریشان|سکون|اداس|قلق/i,
    ["13:28", "94:5", "94:6", "2:286"],
  ],
  [
    /\b(?:forgiv\w+|mercy|repent\w*|t[ao]ub?a[h]?|tawba[h]?|maaf|gunah|sins?)\b|توب[ہة]|معاف|رحمت|مغفرت/i,
    ["39:53", "66:8", "3:135", "25:70"],
  ],
  [
    /\b(?:namaz|sala[th]|pray\w*)\b|نماز|صلا[ةت]/i,
    ["20:14", "29:45", "4:103", "17:78", "2:43"],
  ],
  [
    /\b(?:roza|rozay|roze|ram[az]a+n|fasting|sawm|sehri|iftar)\b|روز[ےہ]|رمضان|صيام/i,
    ["2:183", "2:184", "2:185", "2:187"],
  ],
  [
    /\b(?:zaka[th]|sadaq\w+|charity|donat\w+)\b|زکو|زکا|زكا|صدق[ہة]/i,
    ["9:60", "2:261", "2:267", "2:271"],
  ],
  [/\b(?:dua\w*|supplication\w*)\b|دعا/i, ["2:186", "40:60", "2:201"]],
  [
    /\b(?:parents?|mother|father|maa|walidain)\b|والد|ماں/i,
    ["17:23", "17:24", "31:14", "31:15"],
  ],
  [
    /\b(?:marriage|marry|nikah|shadi|spouses?)\b|شادی|نکاح/i,
    ["30:21", "4:19", "24:32"],
  ],
  [/\b(?:riba|sood|interest|usury)\b|سود|الربا/i, ["2:275", "2:278", "2:279"]],
  [/\b(?:backbit\w+|gheebat|gossip)\b|غیبت/i, ["49:12", "49:11"]],
  [
    /\b(?:tawakkul|trust|riz[qk]|provision)\b|توکل|رزق/i,
    ["65:2", "65:3", "3:159"],
  ],
  [/\b(?:grateful|gratitude|shukr|thankful)\b|شکر|شكر/i, ["14:7", "2:152"]],
  [/\b(?:guidance|hiday\w*)\b|ہدایت|هداية/i, ["1:6", "1:7", "2:2"]],
  [/\b(?:justice|fairness|insaf)\b|عدل|انصاف/i, ["4:135", "5:8"]],
  [/\b(?:hajj|umrah)\b|حج|عمرہ/i, ["2:196", "2:197", "3:97"]],
  [
    /\b(?:faith|iman|imaan|pillars of islam)\b|ایمان|ارکان اسلام/i,
    ["2:285", "2:177", "4:136"],
  ],
  [
    /\b(?:prophet muhammad|last prophet|last messenger|muhammad|mohammad)\b|محمد|آخری نبی/i,
    ["33:40", "33:21", "21:107"],
  ],
  [
    /\b(?:death|maut|afterlife|akhirat)\b|موت|آخرت/i,
    ["3:185", "2:156", "23:115"],
  ],
  [/\b(?:alcohol|wine|drunk|intoxic\w*|shara+b|khamr)\b|شراب|خمر/i, ["5:90", "5:91", "2:219", "4:43"]],
  [/\b(?:gambl\w*|ju+wa+|betting|lotter\w+|qimar)\b|جوا|قمار/i, ["5:90", "5:91", "2:219"]],
  [/\b(?:inherit\w*|w[ie]ra+sa?t|estate)\b|وراثت|میراث|ميراث/i, ["4:11", "4:12", "4:7", "4:176"]],
  [/\b(?:hija+b|veil|headscar\w+|pa?rda+h?|purdah|modest\w*|niqab|lower\w* (?:the |your |my )?gaze)\b|پردہ|حجاب/i, ["24:30", "24:31", "33:59"]],
  [/\b(?:la[iy]lat ?(?:al|ul) ?qadr|shab ?e? ?qadr|night of (?:power|decree))\b|لیلۃ القدر|ليلة القدر|شب قدر/i, ["97:1", "97:2", "97:3", "97:4", "97:5"]],
  [/\b(?:murder\w*|kill\w* (?:an? |some)?(?:innocent|person|one|people)|qatl|qata?l)\b|قتل/i, ["5:32", "17:33", "4:93"]],
  [/\b(?:birth of (?:isa|jesus)|(?:isa|jesus)\b.*\bborn|(?:isa|jesus).*paidaish)\b|ولادت عیسی|میلاد عیسی/i, ["19:20", "19:21", "3:45", "3:47", "3:59"]],
  [/\b(?:n[ou]+h|noah)\b.*\b(?:ark|ship|flood|kashti|toofan)\b|کشتی نوح|سفينة نوح/i, ["11:37", "11:40", "11:42", "11:44", "29:15"]],
  [/\b(?:shirk|polytheis\w+|idol\w*)\b|شرک|شرك/i, ["4:48", "31:13", "4:116", "5:72"]],
  [/\b(?:orphans?|yate+m\w*)\b|یتیم|يتيم|یتامی/i, ["4:10", "4:2", "17:34", "93:9", "107:2", "2:220"]],
  [/\b(?:arrogan\w*|tak+ab+[ua]r|ghur+u+r|pride|proud)\b|تکبر|غرور|تكبر/i, ["31:18", "17:37", "57:23", "7:146"]],
  [/\b(?:jho+t+h?|jhut|liars?)\b/i, ["33:70", "22:30", "9:119"]],
  [/\b(?:divorc\w*|t[ae]la+q)\b|طلاق/i, ["65:1", "2:229", "2:228", "2:231", "65:2"]],
  [/\b(?:zina+h?|adulter\w*|fornicat\w*)\b|زنا/i, ["17:32", "24:2", "25:68"]],
  [/\b(?:knowledge|ilm|education|learning)\b|علم حاصل|طلب العلم/i, ["96:1", "20:114", "58:11", "39:9"]],
  [/\b(?:qaya+mat|qiya+mah?|day of judge?ment|resurrection|last day)\b|قیامت|يوم القيامة/i, ["99:1", "22:1", "75:6", "39:67"]],
  [/\b(?:ja+n+a[ht]+|paradise|heaven)\b|جنت|الجنة/i, ["47:15", "3:133", "9:72", "13:35"]],
  [/\b(?:jahan+[au]m|dozakh|hell(?:fire)?)\b|جہنم|دوزخ/i, ["66:6", "4:56", "39:71"]],
  [/\b(?:hypocri\w*|munafi[qk]\w*|nifaq)\b|منافق|نفاق/i, ["4:142", "63:1", "2:8", "4:145"]],
  [/\b(?:promises?|covenants?|wa+da)\b|وعدہ|عہد|الوفاء/i, ["17:34", "5:1", "16:91", "23:8"]],
  [/\b(?:amanat|honest\w* in (?:trade|business)|cheat\w*|dhoka)\b|امانت|دھوکہ/i, ["4:58", "83:1", "8:27"]],
  [/\b(?:unity|ittehad|sects?|firqa\w*)\b|اتحاد|فرقہ/i, ["3:103", "49:10", "6:159"]],
  [/\b(?:women'?s? (?:rights|status)|rights of (?:women|wi(?:fe|ves))|aurat\w* ke huqooq|biwi ke huqooq)\b|عورتوں کے حقوق|حقوق المرأة/i, ["4:19", "2:228", "4:32", "33:35"]],
  [/\b(?:magic|sorcery|jad[ou]+|witchcraft|black magic)\b|جادو|سحر/i, ["2:102", "113:4", "10:81"]],
  [/\b(?:hopeless\w*|despair\w*|mayoo?si?|mayus)\b|مایوس|قنوط/i, ["39:53", "12:87", "94:5", "15:56"]],
  [/\b(?:halal food|food laws?|pork|swine|khinzir|suwar)\b|خنزیر|خنزير/i, ["5:3", "2:173", "16:115"]],
];
// Narrations people usually mean by these topics. Retrieval hints only, and
// checked against the installed text like every other reference.
const narrations: [RegExp, string[]][] = [
  [/\b(?:anger|angry|temper|gh?us+[ae]h?|gh?ussay)\b|غصہ|غصے|غضب/i, ["hadith:bukhari:6116", "hadith:bukhari:6114"]],
  [/\b(?:good (?:character|manners)|akhla+q)\b|اخلاق|حسن الخلق/i, ["hadith:bukhari:6035"]],
  [/\b(?:neighbou?rs?|pad?r?osi|hamsay[ae])\b|پڑوسی|ہمسای|الجار/i, ["hadith:bukhari:6014", "hadith:bukhari:6016"]],
  [/\bwhat (?:you|he) (?:love|like)s? for (?:your|him)self\b/i, ["hadith:bukhari:13"]],
];
export const narrationHints = (question: string) =>
  narrations.filter(([p]) => p.test(question)).flatMap(([, ids]) => ids).slice(0, 3);
export function searchPlan(question: string) {
  const raw = question
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace(/[\u064b-\u065f\u0670]/g, "");
  const exact =
    raw.match(/(?:^|[^\d])(\d{1,3})\s*[:：]\s*(\d{1,3})(?!\d)/) ||
    raw.match(
      /(?:surah?|سور[ۃہة]?)\s*(\d{1,3})\s*[,، ]*(?:ayah?|verse|آیت|آية)\s*(\d{1,3})/i,
    );
  const refs = exact
    ? [Number(exact[1]) + ":" + Number(exact[2])]
    : Array.from(
        new Set(
          themes
            .filter(([pattern]) => pattern.test(raw))
            .flatMap(([, ids]) => ids),
        ),
      ).slice(0, 8);
  const terms = raw
    .toLowerCase()
    .replace(
      /\b(?:hello|hi|hey|hy|how|does|what|when|i|a|and|or|my|an|it|the|why|that|can|should|do|is|are|was|for|on|from|teach|tell|please|me|in|which|with|about|some|show|find|explain|say|says|saying|discusses|according|quran|islam|islamic|sunnah|verses?|ayahs?|ahadith|hadith|hadees|ka|ki|kaise|kya|hai|hain|mein|ko|aur|mujhe|batao|se|par)\b/g,
      " ",
    )
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t.length > 1 &&
        !/^(?:قرآن|قران|مجھے|کیا|کیوں|میں|کی|ہے|ہیں|اور|سے|کے|کا|کو|کے|بارے|بتائیں|بتاؤ|کریں|فرمایا|گیا|حدیث|کیسے|آیات|عن|في|القرآن)$/.test(
          t,
        ),
    )
    .slice(0, 6);
  const hadith =
    /\b(?:hadith|ahadith|hadees|bukhari|tirmidhi)\b|حدیث|حديث/i.test(raw);
  const intention = /\b(?:intentions?|niy+y?at|niyyah)\b|نیت|نيات/i.test(raw);
  return { refs, exact: !!exact, terms: terms.join(" "), hadith, intention };
}

// Keep explicit attachments across turns. An implicit reference should only
// travel with a follow-up, never an unrelated new question.
export function isFollowUp(q: string) {
  return /\b(?:it|that|these|those|this|more|again|them|above|same|continue|elaborate|simplify|previous|further|iska|iski|isko|iske|uska|uski|usko|mazeed|dobara)\b|^(?:why|how|aur|کیوں|کیسے|مزید)[?؟!. ]*$|(?:اس |اسی |مزید|دوبارہ|پچھل|یہ |اسے|ان کی|اسکی|هذا|هذه|المزيد)/i.test(
    q.trim(),
  );
}

// "More verses on this" wants new passages, not the same one explained again.
export function wantsMore(q: string) {
  return /\b(?:more|other|another|similar|mazeed|dusr[iae]|aur)\b.{0,24}\b(?:verses?|ayahs?|ayaa?t|passages?|hadiths?|ahadith|hadees|references?|examples?)\b|(?:مزید|دوسری|اور) (?:آیات|آیت|احادیث|حدیث|حوالے)|(?:آيات|أحاديث) (?:أخرى|مشابهة)/i.test(q);
}

export function scopeMessage(language: Locale) {
  return {
    en: "This question isn’t related to Islam. I can help with the Quran, Hadith or an Islamic perspective on everyday life.",
    ur: "یہ سوال اسلام سے متعلق نہیں ہے۔ آپ قرآن، حدیث یا روزمرہ زندگی میں اسلامی رہنمائی کے بارے میں پوچھ سکتے ہیں۔",
    ar: "هذا السؤال لا يتعلق بالإسلام. يمكنك أن تسأل عن القرآن والحديث أو التوجيه الإسلامي في حياتك اليومية.",
  }[language];
}
