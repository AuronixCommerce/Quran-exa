import type { Locale, Source } from "./types";
import { narrationHints, searchPlan } from "./intent";
import { localTerms } from "./understand";
import { namedReference } from "./reference";
import { verseSource } from "./sources";

type Library = {
  source(id: string): Promise<Source | null>;
  search(query: string, kind?: string, limit?: number): Promise<Source[]>;
  tafsirs(surah: number, ayah: number, language?: string): Promise<Source[]>;
};
export type Kind = "all" | "hadith" | "tafsir";

/** What the question points at before any model is asked. */
export function readQuestion(question: string) {
  const plan = searchPlan(question);
  const named = namedReference(question);
  if (named) {
    const { surah, from, to } = named;
    // A Surah without a verse number is introduced by its opening ayahs.
    const first = from ?? 1,
      last = from ? to! : 7;
    const refs: string[] = [];
    for (let a = first; a <= last && refs.length < 8; a++)
      if (verseSource(surah, a)) refs.push(surah + ":" + a);
    return { ...plan, refs, exact: !!from, surah };
  }
  return { ...plan, surah: undefined as number | undefined };
}

/**
 * Collect passages for an answer. Every record comes from the installed
 * library. Ranked lists are fused, so a passage that several independent
 * searches agree on rises above one that a single search put first.
 */
export async function gather(
  library: Library,
  {
    question,
    meaning = "",
    terms = [],
    candidates = [],
    refs,
    exact,
    intention,
    kind,
    mode,
    language,
  }: {
    question: string;
    meaning?: string;
    terms?: string[];
    candidates?: string[];
    refs: string[];
    exact: boolean;
    intention: boolean;
    kind: Kind;
    mode: string;
    language: Locale;
  },
): Promise<Source[]> {
  const anchors = refs.flatMap((ref) => {
    const [s, a] = ref.split(":").map(Number);
    const item = verseSource(s, a);
    return item ? [item] : [];
  });
  const first = anchors[0];
  const commentary =
    first && (kind === "tafsir" || mode === "explain" || (exact && mode !== "hadith"))
      ? library.tafsirs(first.surah!, first.ayah!, language)
      : Promise.resolve([] as Source[]);
  if (exact && kind !== "hadith") {
    const notes = await commentary;
    return unique(kind === "tafsir" ? notes : [...anchors, ...notes]);
  }
  const phrases = [...new Set([...terms, ...localTerms(question)])].slice(0, 4);
  const wanted = (rows: Source[]) =>
    kind === "all" ? rows : rows.filter((s) => s.kind === kind);
  const find = (query: string, k: string, n: number) =>
    query.trim() ? library.search(query, k, n) : Promise.resolve([] as Source[]);
  const quran = kind === "all";
  const narrations = kind !== "tafsir";
  const [notes, records, niyyah, q1, q2, h1, h2, byTerm, t1] = await Promise.all([
    commentary,
    Promise.all(
      [...new Set([...narrationHints(question + " " + meaning), ...candidates])].map((id) =>
        library.source(id),
      ),
    ),
    intention && kind !== "tafsir" ? library.source("hadith:bukhari:1") : null,
    quran ? find(question, "quran", 8) : [],
    quran ? find(meaning, "quran", 8) : [],
    narrations ? find(question, "hadith", 8) : [],
    narrations ? find(meaning, "hadith", 8) : [],
    Promise.all(phrases.map((p) => find(p, quran ? "quran" : kind, 4))),
    kind === "tafsir" ? find(meaning || question, "tafsir", 8) : [],
  ]);
  const score = new Map<string, { source: Source; value: number }>();
  const add = (rows: (Source | null)[], weight: number) =>
    rows.forEach((s, rank) => {
      if (!s) return;
      const row = score.get(s.id) || { source: s, value: 0 };
      row.value += weight / (rank + 6);
      score.set(s.id, row);
    });
  add([niyyah], 3);
  add(wanted(anchors), 1.5);
  add(wanted(notes), 1);
  add(wanted(records.filter((s): s is Source => !!s)), 1.25);
  add(q1, 1);
  add(q2, 1.2);
  add(h1, kind === "hadith" ? 1 : 0.62);
  add(h2, kind === "hadith" ? 1.2 : 0.7);
  add(t1, 1);
  for (const rows of byTerm) add(rows, 0.6);
  const ranked = [...score.values()]
    .sort((a, b) => b.value - a.value)
    .map((row) => row.source);
  if (kind !== "all") return ranked.slice(0, 10);
  // Keep the Quran first, and leave room for a narration on the same subject.
  const verses = ranked.filter((s) => s.kind !== "hadith"),
    hadith = ranked.filter((s) => s.kind === "hadith");
  const mix = [...verses.slice(0, 3), ...hadith.slice(0, 1), ...verses.slice(3, 5), ...hadith.slice(1, 2)];
  return unique([...mix, ...ranked]).slice(0, 10);
}

export const unique = (rows: Source[]) =>
  Array.from(new Map(rows.map((s) => [s.id, s])).values());
