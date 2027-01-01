import type { Locale } from "./types";
export function topicTitle(q: string, lang: Locale) {
  const ref = q.match(/[0-9۰-۹٠-٩]{1,3}:[0-9۰-۹٠-٩]{1,3}/)?.[0];
  const choose = (en: string, ur: string, ar: string) =>
    lang === "ur" ? ur : lang === "ar" ? ar : en;
  if (ref) return choose("Quran", "قرآن", "القرآن") + " " + ref;
  const topics: [RegExp, string, string, string][] = [
    [
      /patience|sabr|صبر/i,
      "Patience in the Quran",
      "قرآن میں صبر",
      "الصبر في القرآن",
    ],
    [
      /intention|niya+t|نیت|نيات/i,
      "Actions and intentions",
      "اعمال اور نیت",
      "الأعمال والنيات",
    ],
    [
      /parents|والدین|والدين|walidain/i,
      "Kindness to parents",
      "والدین سے حسن سلوک",
      "بر الوالدين",
    ],
    [/forgiv|مغفر|معاف/i, "Forgiveness", "معافی اور مغفرت", "المغفرة"],
    [/prayer|salah|namaz|نماز|صلاة/i, "Prayer", "نماز", "الصلاة"],
  ];
  for (const [pattern, en, ur, ar] of topics)
    if (pattern.test(q)) return choose(en, ur, ar);
  const short = q
    .replace(
      /^(?:please |can you |what (?:does|is) |explain |tell me about |how (?:do|can) I |find )+/i,
      "",
    )
    .replace(/[?؟!.،]+$/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 6)
    .join(" ");
  return Array.from(
    short || choose("New conversation", "نئی گفتگو", "محادثة جديدة"),
  )
    .slice(0, 54)
    .join("")
    .replace(/^./, (x) => x.toUpperCase());
}
export function modelTitle(raw: string, q: string, lang: Locale) {
  const name = raw
    .trim()
    .replace(/^((chat )?title|عنوان)\s*[:：]\s*/i, "")
    .replace(/^[\s#*"“”'«»]+|[\s#*"“”'«».]+$/g, "");
  if (
    !name ||
    name === q.trim() ||
    name.length > 65 ||
    name.split(/\s+/).length > 7 ||
    /[<>\n{}?؟]/.test(name) ||
    (lang !== "en" && !/[\u0621-\u06ff]/.test(name))
  )
    return topicTitle(q, lang);
  return name;
}
