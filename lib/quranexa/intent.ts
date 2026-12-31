import type { Locale } from "./types";

// Only complete conversational messages qualify. A greeting followed by a
// substantive question must still reach retrieval and citation validation.
export function conversationCue(text: string) {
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
      hello: "مرحبًا! ماذا تود أن تستكشف اليوم؟",
      salam: "وعليكم السلام! ماذا تود أن تتعلم اليوم؟",
      thanks: "عفوًا، هل لديك سؤال آخر؟",
      help: "أنا مساعد قرآن إكسا. أساعدك في العثور على الآيات والأحاديث وفهم النصوص مع المراجع.",
      examples: ["اشرح سورة الفاتحة", "ماذا يقول القرآن عن الصبر؟"],
    },
  }[locale];
  return {
    text: cue === "unrelated" ? scopeMessage(locale) : copy[cue],
    examples: copy.examples,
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
];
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

export function scopeMessage(language: Locale) {
  return {
    en: "This question isn’t related to Islam. I can help with the Quran, Hadith or an Islamic perspective on everyday life.",
    ur: "یہ سوال اسلام سے متعلق نہیں ہے۔ آپ قرآن، حدیث یا روزمرہ زندگی میں اسلامی رہنمائی کے بارے میں پوچھ سکتے ہیں۔",
    ar: "هذا السؤال لا يتعلق بالإسلام. يمكنك أن تسأل عن القرآن والحديث أو التوجيه الإسلامي في حياتك اليومية.",
  }[language];
}
