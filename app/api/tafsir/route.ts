import { library } from "@/lib/quranexa/corpus";
import { verseSource } from "@/lib/quranexa/sources";
import { fail } from "@/lib/quranexa/server";
export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams,
      s = Number(p.get("surah")),
      a = Number(p.get("ayah")),
      lang = p.get("language") || "en";
    if (
      !Number.isInteger(s) ||
      !Number.isInteger(a) ||
      !verseSource(s, a) ||
      !["en", "ur", "ar"].includes(lang)
    )
      return fail(400);
    const sources = await library.tafsirs(s, a, lang);
    if (!sources.length)
      return Response.json(
        { sources: [] },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    return Response.json(
      { sources },
      { headers: { "Cache-Control": "public,max-age=3600,s-maxage=86400" } },
    );
  } catch {
    return fail();
  }
}
