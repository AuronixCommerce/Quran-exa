// Query understanding shared by the Quran index and the packed Hadith/Tafsir
// index. Everything here only widens or ranks a search. Nothing it returns is
// ever shown as an answer or used as a citation.

export function normalize(t: string) {
  return t
    .replace(/[٠-٩۰-۹]/g, (c) =>
      String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632)),
    )
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/[ىی]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ہھة]/g, "ه")
    .replace(/[ؤئ]/g, "ء");
}
export const tokens = (t: string) =>
  normalize(t)
    .replace(/['’]s\b/g, "")
    .match(/[a-z0-9]{2,}|[\u0600-\u06ff]{2,}/g) || [];

/** Light stemming, applied the same way to passages and to questions. */
export function stem(word: string) {
  if (/^[a-z]/.test(word)) {
    if (word.length < 4) return word;
    let w = word
      .replace(/(?:ies|ied)$/, "y")
      .replace(/(ss|sh|ch|x)es$/, "$1")
      .replace(/([^su])s$/, "$1")
      .replace(/fulness$|iveness$/, "ful")
      .replace(/ness$/, "");
    if (w.length > 5) w = w.replace(/(?:ing|ed|ly)$/, "");
    if (/([bdgmnprt])\1$/.test(w) && w.length > 4) w = w.slice(0, -1);
    return w.length > 3 ? w.replace(/e$/, "") : w;
  }
  if (word.length < 5) return word;
  const bare = word.replace(/^(?:[وفبك]?ال|لل)/, "");
  return bare.length >= 3 ? bare : word;
}

const ignore = new Set(
  (
    "the and for that this with from was were his him her she he they them their our your you are is be been being of to in on at by an as it its or but not no do does did done can could should would will may might must shall have has had how what which who whom whose when where why there here than then so if about into over under up down out off all any some such only own same too very just also me my we us one yourself himself herself themselves myself itself " +
    "tell explain say says said saying show give find teach please want need know mean means meaning according discuss discusses describe mention mentioned regarding related verse verses ayah ayahs ayat ayaat qissa qissay kahani waqia hazrat story surah sura surat quran quranic koran islam islamic muslim muslims allah god hadith hadiths hadees ahadith hadis sunnah allowed forbidden haram halal permissible rule rules ruling rulings thing things people person human right rights get got make made take way ways good " +
    "ka ki ke ko kya kia hai hain hy he h ho hota hoti hote mein main me se sy say aur or par pe ne nay kaise kesy kese kaisa kaisi kesa kyun kyu kiun kyon jo yeh ye wo woh is us un in bhi tha thi the raha rahi rahe hun hoon karna karni karne karo kro kru karun karen kaun kon kab kahan batao btao bare baare mujhe mjhe mje mujhy hum ham tum aap ap apna apni apne chahiye kisi koi sab bohat bohot bahut ata ati ate aata jata par ek nahi ni nhi tareeqa bachen farmaya nabi bayan"
  ).split(" "),
);
const ignoreArabic = new Set(
  "کیا کیوں کیسے میں کی ہے ہیں اور سے کے کا کو نے پر یہ وہ بھی ایک کہ بارے بتائیں بتاؤ کریں فرمایا گیا کہتا کہتے حدیث آیت آیات سورت سورۃ قرآن قران بیان حقوق اسلام عن في من على إلى ما هو هي هذا هذه الذي التي أن إن قال كيف لماذا ماذا القرآن الله اللہ آية سورة حديث يا لا و"
    .split(" ")
    .map(normalize),
);

// Names and terms a reader types, and the words the bundled translations use.
// Each group is one idea: matching any member counts once.
const groups: [RegExp, string][] = [
  [/^(?:mus[ao]|moosa|moses|موسي)$/, "moses"],
  [/^(?:[ie]+s[ae]+|jesus|عيسي)$/, "jesus"],
  [/^(?:ibr[ae]+h[ie]+m|abraham|ابراهيم)$/, "abraham"],
  [/^(?:n[ou]+h|noah|نوح)$/, "noah"],
  [/^(?:y[ou]+s[ua]f|joseph|يوسف)$/, "joseph"],
  [/^(?:mar[iy]+am|mary|مريم)$/, "mary"],
  [/^(?:dawo*[ou]d|daw[ou]+d|david|داود)$/, "david"],
  [/^(?:sul[ae][iy]*m[ae]+n|solomon|سليمان)$/, "solomon"],
  [/^(?:y[ou]+n[ou]s|jonah|يونس)$/, "jonah"],
  [/^(?:a[iy]+y*[ou]+b|job|ايوب)$/, "job"],
  [/^(?:l[ou]+t|lot|لوط)$/, "lot"],
  [/^(?:y[ae]q[ou]+b|jacob|يعقوب)$/, "jacob"],
  [/^(?:zak[ae]r[iy]+a+h?|zechariah|زكريا)$/, "zechariah"],
  [/^(?:har[ou]+n|aaron|هارون)$/, "aaron"],
  [/^(?:is+ma+[ie]+l|ishmael|اسماعيل)$/, "ishmael"],
  [/^(?:is-?h?a+[qk]|isaac|اسحاق)$/, "isaac"],
  [/^(?:f[ie]r[ao]u?[wv]?n|firaun|pharaoh|فرعون)$/, "pharaoh"],
  [/^(?:sh[ae][iy]t[ae]+n|shaitan|satan|devil|iblees|iblis|شيطان|ابليس)$/, "satan iblees"],
  [/^(?:an?g[eu]r|angry|rage|wrath|gh?[ou]s+[aey]+h?|ghuss?ay?|غصه|غصے|غضب)$/, "anger angry rage"],
  [/^(?:alcohol|wine|liquor|drunk|drinking|sharab|sharaab|khamr|intoxicants?|شراب|خمر)$/, "intoxicants wine intoxicated"],
  [/^(?:gambl\w*|ju+w?a+|qimar|betting|جوا|قمار|ميسر)$/, "gambling"],
  [/^(?:interest|riba|usury|s[ou]+d|سود|ربا)$/, "usury interest"],
  [/^(?:neighbou?rs?|neighbou?rly|pad?r?osi|parosi|hamsay[ae]h?|پڑوسي|همسايه|جار)$/, "neighbor neighbour"],
  [/^(?:orphans?|y[ae]te+m\w*|يتيم|يتامي)$/, "orphan"],
  [/^(?:divorc\w*|t[ae]l+a+[qk]|طلاق)$/, "divorce"],
  [/^(?:inherit\w*|w[ie]ra+s[ae]t|وراثت|ميراث)$/, "inherit inheritance estate"],
  [/^(?:pork|swine|pig|suwar|khinzir)$/, "swine"],
  [/^(?:hija+b|veil|headscarf|parda+h?|purdah|niqab|پرده|حجاب)$/, "headcovers garments adornment"],
  [/^(?:gaze|nazar|eyes?)$/, "vision eyes gaze"],
  [/^(?:paradise|heaven|ja+n+a[ht]+|ja+nat|جنت|جنه)$/, "gardens paradise"],
  [/^(?:hell|hellfire|jahan+[ua]m|dozakh|جهنم|دوزخ)$/, "hellfire hell"],
  [/^(?:shirk|polytheis\w*|idolat\w*|شرك)$/, "associate polytheists"],
  [/^(?:qaya+m[ae]t|qiya+mah?t?|resurrection|judge?ment|doomsday|قيامت|قيامه)$/, "resurrection"],
  [/^(?:envy|jealous\w*|h[ae]s[ae]d|حسد)$/, "envy envies envier"],
  [/^(?:arrogan\w*|prid\w*|proud|tak+ab+[ua]r|ghur+u+r|gharoor|تكبر|غرور)$/, "arrogant arrogance insolence proud"],
  [/^(?:backbit\w*|gossip|gheebat|ghe+bat|gh?[ie]bah?t?|غيبت)$/, "backbite backbiting"],
  [/^(?:spy\w*|jasusi|تجسس)$/, "spy"],
  [/^(?:suspici\w*|badgumani)$/, "assumption"],
  [/^(?:mock\w*|ridicul\w*|fun|mazaq|taunt\w*)$/, "ridicule mock nicknames"],
  [/^(?:wast\w*|extravagan\w*|fuzool|israf|فضول|اسراف)$/, "wasteful excess extravagantly"],
  [/^(?:murder\w*|kill\w*|qatl|qatal|قتل)$/, "kill killed soul"],
  [/^(?:poor|needy|ghar[ie]+b|misk[ie]+n|غريب|مسكين)$/, "poor needy"],
  [/^(?:ark|kashti|كشتي)$/, "ship ark"],
  [/^(?:drown\w*|gharq)$/, "drowned"],
  [/^(?:birth|born|paidaish)$/, "boy conceived birth child"],
  [/^(?:dreams?|khwab|خواب)$/, "dream vision"],
  [/^(?:sabr|sabar|patien\w*|صبر)$/, "patience patient steadfast"],
  [/^(?:shuk[ua]r|shukr|grat\w+|thank\w*|شكر)$/, "grateful gratitude"],
  [/^(?:ri[zs][qk]|provisions?|رزق)$/, "provision provide"],
  [/^(?:parents?|walida[iy]n|walid|والدين)$/, "parents"],
  [/^(?:character|manners|akhla+[qk]|اخلاق)$/, "character manners"],
  [/^(?:cleanl?i?n?e?s*|cleanliness|purity|purification|tahara[ht]|pa+ki|صفائي|طهارت)$/, "cleanliness purification purify"],
  [/^(?:knowledge|ilm|علم)$/, "knowledge"],
  [/^(?:jho+t+h?|jhut|jhooth?|lying|lies|liar|جهوٹ|جهوٽ)$/, "lie falsehood liars truth"],
  [/^(?:lo+ve?|mohab+at|muhab+at|محبت)$/, "love"],
  [/^(?:mother|maa|ammi|ماں)$/, "mother"],
  [/^(?:compulsion|zabardasti)$/, "compulsion"],
  [/^(?:jin+s?|jin+at|جن|جنات)$/, "jinn"],
  [/^(?:magic|sorcery|jad+u|jadoo|جادو|سحر)$/, "magic"],
  [/^(?:steal\w*|theft|thief|chori|چوري)$/, "thief steal"],
  [/^(?:adultery|fornicat\w*|zina|زنا)$/, "fornication unlawful sexual intercourse"],
  [/^(?:power|decree|qadr)$/, "power decree"],
  [/^(?:jalut|jaloot|goliath)$/, "goliath"],
  [/^(?:talut|taloot|saul)$/, "saul"],
  [/^(?:whale|machhli)$/, "fish whale"],
  [/^(?:zul+u?m|zalim\w*|oppress\w*|ظلم|ظالم\w*)$/, "wrongdoers wrong unjust oppressed"],
  [/^(?:[qk]ar[zd]a?h?|debts?|loans?|udhaa?r|قرض)$/, "debt loan hardship"],
  [/^(?:feed\w*|khilana)$/, "feed feeding"],
];

export type Concept = { terms: string[]; stems: string[] };
/** Split a question into ideas; each idea lists the spellings that express it. */
export function concepts(query: string): Concept[] {
  const seen = new Set<string>(),
    out: Concept[] = [];
  for (const word of tokens(query)) {
    if (ignore.has(word) || ignoreArabic.has(word)) continue;
    const group = groups.find(([pattern]) => pattern.test(word));
    const terms = group ? [word, ...group[1].split(" ")] : [word];
    const stems = [...new Set(terms.map(stem))];
    const key = group ? group[1] : stems[0];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ terms: [...new Set(terms)], stems });
    if (out.length === 9) break;
  }
  return out;
}

/** Exact spellings to look up in an index that stores unstemmed words. */
export function spellings(concept: Concept) {
  const forms = new Set<string>();
  for (const term of concept.terms) {
    forms.add(term);
    if (/^[a-z]/.test(term) && term.length > 3) {
      forms.add(term + "s");
      if (term.endsWith("s") && !term.endsWith("ss"))
        forms.add(term.slice(0, -1));
      if (term.endsWith("ing")) forms.add(term.slice(0, -3));
      else if (term.endsWith("e")) {
        forms.add(term.slice(0, -1) + "ing");
        forms.add(term + "d");
      } else if (!term.endsWith("s")) {
        forms.add(term + "ing");
        forms.add(term + "ed");
      }
    } else if (/^[\u0600-\u06ff]/.test(term)) {
      const bare = stem(term);
      forms.add(bare);
      forms.add("ال" + bare);
    }
  }
  return [...forms];
}

/** BM25 over a small in-memory collection. */
export function createIndex(texts: string[]) {
  const postings = new Map<string, number[]>(),
    lengths = new Float32Array(texts.length);
  let total = 0;
  texts.forEach((text, doc) => {
    const counts = new Map<string, number>();
    let length = 0;
    for (const word of tokens(text)) {
      const key = stem(word);
      counts.set(key, (counts.get(key) || 0) + 1);
      length++;
    }
    lengths[doc] = length;
    total += length;
    for (const [key, count] of counts) {
      const list = postings.get(key);
      if (list) list.push(doc, count);
      else postings.set(key, [doc, count]);
    }
  });
  const average = total / Math.max(1, texts.length);
  return (ideas: Concept[], limit: number) => {
    const scores = new Map<number, { score: number; matched: number }>();
    for (const idea of ideas) {
      const counts = new Map<number, number>();
      idea.stems.forEach((key, rank) => {
        const list = postings.get(key);
        // The word that was typed counts a little more than its synonyms.
        if (list)
          for (let i = 0; i < list.length; i += 2)
            counts.set(
              list[i],
              (counts.get(list[i]) || 0) + list[i + 1] * (rank ? 0.9 : 1),
            );
      });
      if (!counts.size) continue;
      const idf = Math.log(1 + (texts.length - counts.size + 0.5) / (counts.size + 0.5));
      for (const [doc, n] of counts) {
        const saturation =
          (n * 2.2) / (n + 1.2 * (0.45 + (0.55 * lengths[doc]) / average));
        const row = scores.get(doc) || { score: 0, matched: 0 };
        row.score += idf * saturation;
        row.matched++;
        scores.set(doc, row);
      }
    }
    return [...scores]
      .map(([doc, row]) => ({
        doc,
        score: row.score * (0.55 + (0.45 * row.matched) / ideas.length),
      }))
      .sort((a, b) => b.score - a.score || a.doc - b.doc)
      .slice(0, limit);
  };
}
