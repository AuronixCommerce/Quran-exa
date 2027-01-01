import editions from "@/data/tafsirs.json";

// Keep the same edition identifiers as the local archive. Never send user queries.
const revision = "3dc9adbd08e899343a55ae1883fb32dc6fa2e480";
const pending = new Map<string, Promise<string | null>>();
export async function readCommentary(
  slug: string,
  surah: number,
  ayah: number,
) {
  if (
    !editions.some((e) => e.slug === slug) ||
    !Number.isInteger(surah) ||
    surah < 1 ||
    surah > 114 ||
    !Number.isInteger(ayah) ||
    ayah < 1 ||
    ayah > 286
  )
    return null;
  const key = `${slug}/${surah}/${ayah}.json`;
  const active = pending.get(key);
  if (active) return active;
  const job = (async () => {
    for (const host of [
      `https://raw.githubusercontent.com/spa5k/tafsir_api/${revision}/tafsir/`,
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@${revision}/tafsir/`,
    ]) {
      try {
        const res = await fetch(host + key, {
          next: { revalidate: 604800 },
          signal: AbortSignal.timeout(4800),
        });
        if (!res.ok) continue;
        const row = await res.json();
        if (
          row.surah === surah &&
          row.ayah === ayah &&
          typeof row.text === "string" &&
          row.text.trim()
        )
          return row.text.trim() as string;
      } catch {
        continue;
      }
    }
    return null;
  })();
  pending.set(key, job);
  try {
    return await job;
  } finally {
    pending.delete(key);
  }
}
