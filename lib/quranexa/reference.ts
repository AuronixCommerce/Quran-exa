import { quran } from "./sources";
import { normalize } from "./rank";

// Spelling-tolerant Surah names, so "Surah Yaseen 9", "al imran 103" and
// "سورۃ البقرہ آیت 286" open the passage instead of starting a text search.
function skeleton(name: string) {
  return normalize(name)
    .replace(/[^a-z\u0600-\u06ff]/g, "")
    .replace(/^(?:al|an|ar|as|ash|at|ad|adh|az|aal)(?=[a-z]{3})/, "")
    .replace(/^ال/, "")
    .replace(/ph/g, "f")
    .replace(/[dt]h/g, (m) => m[0])
    .replace(/kh/g, "k")
    .replace(/q/g, "k")
    .replace(/gh/g, "g")
    .replace(/[wv]/g, "u")
    .replace(/ee|ea|ey|ay|ai|y|ie|e/g, "i")
    .replace(/oo|o/g, "u")
    .replace(/h$/, "")
    .replace(/(.)\1+/g, "$1");
}
const names = new Map<string, number>();
const alias: Record<string, number> = {
  fateha: 1, fatiha: 1, baqra: 2, bakara: 2, baqara: 2, "aal imran": 3, "ali imran": 3, "aale imran": 3, imran: 3, nisa: 4, maida: 5, anaam: 6, araf: 7, tauba: 9, toba: 9, bara: 9, yunas: 10, yousuf: 12, raad: 13, nahal: 16, isra: 17, "bani israel": 17, "bani israil": 17, kahaf: 18, mariyam: 19, taha: 20, "ta ha": 20, anbiya: 21, noor: 24, naml: 27, room: 30, sajda: 32, yaseen: 36, yasin: 36, "ya sin": 36, "ya seen": 36, saffat: 37, saad: 38, sad: 38, ghafir: 40, momin: 40, "ha mim": 41, hujrat: 49, qaf: 50, rehman: 55, rahman: 55, waqia: 56, jumma: 62, mulk: 67, qalam: 68, muzammil: 73, mudassir: 74, qayamah: 75, qiyama: 75, dahr: 76, naba: 78, duha: 93, zuha: 93, sharh: 94, inshirah: 94, teen: 95, tin: 95, qadr: 97, zalzala: 99, asr: 103, feel: 105, fil: 105, maoon: 107, kausar: 108, kosar: 108, kauthar: 108, nasr: 110, lahab: 111, masad: 111, ikhlas: 112, falaq: 113, naas: 114, nas: 114,
};
for (const s of quran) {
  for (const key of [skeleton(s.transliteration), skeleton(s.name)])
    if (key.length > 1 && !names.has(key)) names.set(key, s.id);
}
for (const [name, id] of Object.entries(alias)) names.set(skeleton(name), id);

const marker = /(?:surah?t?|soorah?|سوره|سورت|سوره)/;
/** A Surah, and the ayahs in it, that the reader named. Never guesses. */
export function namedReference(
  question: string,
): { surah: number; from?: number; to?: number } | null {
  const text = normalize(question)
    .replace(/سورۃ|سورۂ|سورۂ/g, "سوره")
    .replace(/[^a-z0-9\u0600-\u06ff:.-]+/g, " ")
    .trim();
  const range = text.match(/(?:^| )(\d{1,3}):(\d{1,3})(?: ?(?:-|to|se) ?(\d{1,3}))?(?= |$)/);
  const settle = (surah: number, a?: number, b?: number) => {
    const total = quran[surah - 1]?.total_verses;
    if (!total) return null;
    if (a === undefined) return { surah };
    if (a < 1 || a > total) return null;
    const to = b && b > a ? Math.min(total, b) : a;
    return { surah, from: a, to };
  };
  if (range) return settle(+range[1], +range[2], range[3] ? +range[3] : undefined);
  const words = text.split(" ");
  const verse =
    /^ ?(?:(?:ki|ke|ka|كي|كے|كا) )?(?:(?:verses?|ayahs?|aya|ayaa?t|ayats?|ayaat|ايت|ايه|ايات) )?(?:(?:no|number|نمبر) )?(\d{1,3})(?: ?(?:-|to|se|سے|الي) ?(\d{1,3}))?(?= |$)/;
  for (let i = 0; i < words.length; i++) {
    const marked = i > 0 && new RegExp("^" + marker.source + "$").test(words[i - 1]);
    for (const size of [3, 2, 1]) {
      if (i + size > words.length) continue;
      const phrase = words.slice(i, i + size).join("");
      if (/^\d/.test(phrase)) continue;
      const id = names.get(skeleton(phrase));
      if (!id) continue;
      const number = (" " + words.slice(i + size).join(" ")).match(verse);
      // Many Surah names are ordinary words. Without "surah" in front, a
      // verse number has to follow directly.
      if (number && (marked || skeleton(phrase).length > 2))
        return settle(id, +number[1], number[2] ? +number[2] : undefined);
      if (marked) {
        const before = text.match(/(?:verse|ayah?|ayat|ايت) (?:no |number |نمبر )?(\d{1,3}) (?:of|from|میں|من)/);
        return settle(id, before ? +before[1] : undefined);
      }
    }
  }
  return null;
}
