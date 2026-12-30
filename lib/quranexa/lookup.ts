// Never send questions, generated text, user identifiers or arbitrary URLs.
// Only these pre-selected Quran index terms can leave this process.
const topics: Record<string, RegExp> = {
  patience: /\b(patience|patient|sabr)\b|صبر/i,
  mercy: /\b(mercy|merciful|rahmah)\b|رحم/i,
  forgiveness: /\b(forgive|forgiveness|repentance|tawbah)\b|مغفر|توب|معاف/i,
  prayer: /\b(pray|prayer|prayers|salat|salah|namaz)\b|نماز|صلا[ةت]/i,
  guidance: /\b(guidance|guide|hidayah)\b|ہدایت|هداي/i,
  gratitude: /\b(grateful|gratitude|shukr|thankful)\b|شکر|شكر/i,
  charity: /\b(charity|zakat|zakah|sadaqah)\b|صدق[ہة]|زکا|زكا/i,
  fasting: /\b(fasting|ramadan|sawm)\b|روزہ|رمضان|صيام/i,
  justice: /\b(justice|fairness)\b|عدل|انصاف/i,
  parents: /\b(parents|mother|father)\b|والد/i,
  knowledge: /\b(knowledge|wisdom)\b|علم|حكم[ةت]/i,
  faith: /\b(faith|iman|believers?)\b|ایمان|إيمان/i,
  hardship: /\b(hardship|difficulty|ease)\b|مشکل|عسر/i,
  peace: /\b(peace|tranquility)\b|سکون|سلام/i,
  trust: /\b(trust|tawakkul)\b|توكل|توکل/i,
};
export function indexTerm(question: string) {
  if (
    /https?:|www\.|@|\b(?:code|movies?|stocks?|prices?|shopping|football|weather|bitcoin|programming)\b/i.test(
      question,
    )
  )
    return null;
  return Object.keys(topics).find((k) => topics[k].test(question)) || null;
}
export async function lookup(question: string, signal: AbortSignal) {
  const term = indexTerm(question);
  if (!term) return { state: "unsupported", ids: [] as string[] };
  try {
    const r = await fetch(
      "https://api.alquran.cloud/v1/search/" + term + "/all/en.asad",
      {
        headers: { accept: "application/json" },
        redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(4300)]),
        next: { revalidate: 86400 },
      },
    );
    if (!r.ok || Number(r.headers.get("content-length")) > 2500000)
      throw Error();
    const matches = (await r.json())?.data?.matches;
    if (!Array.isArray(matches)) throw Error();
    const ids: string[] = [];
    for (const match of matches.slice(0, 30)) {
      const s = match?.surah?.number,
        a = match?.numberInSurah;
      if (
        Number.isInteger(s) &&
        Number.isInteger(a) &&
        s >= 1 &&
        s <= 114 &&
        a >= 1 &&
        a <= 286
      )
        ids.push("quran:" + s + ":" + a);
      if (ids.length === 4) break;
    }
    return { state: ids.length ? "matched" : "empty", ids };
  } catch {
    return { state: "unavailable", ids: [] as string[] };
  }
}
