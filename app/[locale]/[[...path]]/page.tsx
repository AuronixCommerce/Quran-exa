import { sourceLabel } from "@/lib/quranexa/labels";
import { Admin } from "@/components/quranexa/admin";
import { Login } from "@/components/quranexa/login";
import { LegalPage } from "@/components/quranexa/legal";
import { library } from "@/lib/quranexa/corpus";
import kalmas from "@/data/kalmas.json";
import { Source } from "@/lib/quranexa/types";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Provider } from "@/components/quranexa/context";
import { Shell } from "@/components/quranexa/shell";
import { Home } from "@/components/quranexa/home";
import { QuranIndex, Reader } from "@/components/quranexa/reader";
import {
  HadithLibrary,
  DuaLibrary,
  SearchPage,
  Kalmas,
} from "@/components/quranexa/library";
import { Chat } from "@/components/quranexa/chat";
import { SurahSky } from "@/components/quranexa/sky";
import { Tasbih } from "@/components/quranexa/tasbih";
import { PrayerPage } from "@/components/quranexa/prayer";
import { KhatmPlan } from "@/components/quranexa/khatm";
import juzIndex from "@/data/juz.json";
import { SavedPage, SettingsPage } from "@/components/quranexa/account";
import { SourceCard } from "@/components/quranexa/passages";
import { PageHead } from "@/components/quranexa/controls";
import {
  quran,
  surahIndex,
  verseSource,
  getSurah,
  collections,
  duas,
  duaTopics,
} from "@/lib/quranexa/sources";
import { Locale } from "@/lib/quranexa/types";
import { dictionary } from "@/lib/quranexa/i18n";
export const dynamic = "force-dynamic";
/** First Surah and ayah on each of the 604 pages. */
function pageStarts() {
  const starts: [number, number][] = [];
  for (const s of quran)
    for (const v of s.verses) starts[v.page - 1] ??= [s.id, v.id];
  return starts;
}
const juzPages = () =>
  juzIndex.map((j) => {
    const s = getSurah(j.slug)!;
    return s.verses[j.ayah - 1].page;
  });
const toolTitles: Record<string, [string, string, string]> = {
  sky: ["Sky of Surahs", "سورتوں کا آسمان", "سماء السور"],
  tasbih: ["Tasbih", "تسبیح", "التسبيح"],
  prayer: ["Prayer times and Qibla", "نماز کے اوقات اور قبلہ", "مواقيت الصلاة والقبلة"],
  khatm: ["Khatm plan", "ختمِ قرآن کا منصوبہ", "خطة الختمة"],
};
type Props = {
  params: Promise<{ locale: string; path?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path = [] } = await params;
  const s = path[0] === "quran" && path[1] ? getSurah(path[1]) : null;
  const urLabels: Record<string, string> = {
    quran: "قرآن",
    hadith: "احادیث",
    duas: "دعائیں",
    kalmas: "کلمے",
    ask: "قرآن ایکسا سے پوچھیں",
    privacy: "رازداری کی پالیسی",
    terms: "استعمال کی شرائط",
    sources: "ماخذ کی پالیسی",
    search: "تلاش",
    login: "داخل ہوں",
    settings: "ترتیبات",
    bookmarks: "محفوظ مواد",
    profile: "کھاتا",
    history: "مطالعے کی تاریخ",
    tafsir: "تفسیر",
    admin: "انتظامیہ",
    topics: "موضوعات",
  };
  const tool = path.length === 1 ? toolTitles[path[0]] : undefined;
  const title = tool
    ? locale === "ur"
      ? tool[1] + " — قرآن ایکسا"
      : tool[locale === "ar" ? 2 : 0] + " — Quran -EXA"
    : locale === "ur"
      ? (s
          ? s.name + (path[2] ? " " + s.id + ":" + path[2] : "")
          : urLabels[path[0]] || "پڑھیں، پوچھیں اور سمجھیں") + " — قرآن ایکسا"
      : path[0] === "privacy"
        ? "Privacy Policy — Quran -EXA"
        : path[0] === "terms"
          ? "Terms of Service — Quran -EXA"
          : s
            ? `${s.transliteration}${path[2] ? " " + s.id + ":" + path[2] : ""} — Quran -EXA`
            : path[0]
              ? `${path[0][0].toUpperCase() + path[0].slice(1)} — Quran -EXA`
              : "Quran -EXA — Ask. Read. Understand.";
  const canonicalPath = s ? ["quran", s.slug, ...path.slice(2)] : path;
  const tail = canonicalPath.length ? "/" + canonicalPath.join("/") : "";
  return {
    title,
    description:
      locale === "ur"
        ? "قرآن مجید، تراجم، احادیث اور تفسیر کا مطالعہ کریں۔ معتبر حوالوں کی مدد سے اپنے سوالات کے جواب تلاش کریں۔"
        : "Read the complete Quran in Arabic, English and Urdu. Explore source-grounded Islamic knowledge with Quran -EXA.",
    alternates: {
      canonical: `/${locale}${tail}`,
      languages: { en: `/en${tail}`, ur: `/ur${tail}`, ar: `/ar${tail}` },
    },
    openGraph: {
      title,
      description:
        locale === "ur" ? "پوچھیں۔ پڑھیں۔ سمجھیں۔" : "Ask. Read. Understand.",
      type: "website",
    },
    robots: [
      "ask",
      "profile",
      "settings",
      "bookmarks",
      "history",
      "admin",
      "login",
    ].includes(path[0])
      ? { index: false, follow: false }
      : undefined,
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale: raw, path = [] } = await params;
  if (!["en", "ur", "ar"].includes(raw)) notFound();
  const locale = raw as Locale,
    d = dictionary(locale),
    query = await searchParams;
  let content;
  const route = path[0] || "home";
  if (route === "home")
    content = (
      <Home
        index={surahIndex}
        reflections={[
          [94, 5],
          [20, 114],
          [55, 13],
          [93, 5],
          [112, 1],
          [94, 6],
          [1, 6],
          [53, 39],
          [96, 1],
          [55, 60],
          [93, 11],
          [2, 152],
          [97, 3],
          [87, 1],
        ].map(([s, a]) => verseSource(s, a)!)}
        day={Math.floor(Date.now() / 86400000)}
        popular={[1, 2, 18, 36, 55, 67].map((id) =>
          surahIndex.find((x) => x.id === id)!,
        )}
      />
    );
  else if (route === "quran") {
    if (!path[1]) content = <QuranIndex index={surahIndex} />;
    else {
      const s = getSurah(path[1]);
      if (!s) notFound();
      const ayah = path[2] ? Number(path[2]) : undefined;
      if (
        path[2] &&
        (!Number.isInteger(ayah) || ayah! < 1 || ayah! > s.total_verses)
      )
        notFound();
      const { verses, ...metadata } = s;
      const ayahOffset = quran
        .slice(0, s.id - 1)
        .reduce((total, item) => total + item.total_verses, 0);
      content = (
        <Reader
          key={s.id}
          surah={metadata}
          verses={verses.map((v) => verseSource(s.id, v.id)!)}
          ayahOffset={ayahOffset}
          initialAyah={ayah}
          prev={quran[s.id - 2]?.slug}
          next={quran[s.id]?.slug}
        />
      );
    }
  } else if (route === "hadith") {
    if (path[1] && !collections.some((c) => c.id === path[1])) notFound();
    if (path[2]) {
      const s = await library.source(`hadith:${path[1]}:${path[2]}`);
      if (!s) notFound();
      content = (
        <>
          <PageHead title={sourceLabel(s, locale)} />
          <SourceCard source={s} />
        </>
      );
    } else {
      const page = Math.max(1, Math.min(10000, Number(query.page) || 1));
      const result = path[1]
        ? await library.collectionPage(path[1], query.book, page)
        : null;
      content = (
        <HadithLibrary
          collections={collections}
          records={result?.records || []}
          collection={path[1]}
          books={result?.collection.books || []}
          page={page}
          pages={result?.pages || 1}
          book={query.book}
        />
      );
    }
  } else if (route === "duas") {
    const individual =
      path[1] && path[2]
        ? duas.find((s) => s.url === `/duas/${path[1]}/${path[2]}`)
        : null;
    if (path[2] && !individual) notFound();
    if (individual)
      content = (
        <>
          <PageHead title={d.duas} />
          <SourceCard source={individual} />
        </>
      );
    else {
      if (path[1] && !duaTopics.some((x) => x.id === path[1])) notFound();
      content = (
        <DuaLibrary topics={duaTopics} duas={duas} category={path[1]} />
      );
    }
  } else if (route === "kalmas") {
    const records = path[1]
      ? kalmas.filter((s) => s.id === `kalma:${path[1]}`)
      : kalmas;
    if (!records.length) notFound();
    content = <Kalmas records={records as Source[]} />;
  } else if (route === "tafsir") {
    const s = await library.source(`tafsir:${path[1]}:${path[2]}:${path[3]}`);
    if (!s) notFound();
    content = (
      <>
        <PageHead title={sourceLabel(s, locale)} />
        <SourceCard source={s} />
      </>
    );
  } else if (route === "search" || route === "topics") {
    const q =
      route === "topics" ? path[1] || "" : (query.q || "").slice(0, 200);
    content = (
      <SearchPage key={q} query={q} results={await library.search(q)} />
    );
  } else if (route === "ask") {
    const context = query.context ? await library.source(query.context) : null;
    content = (
      <Chat
        chapters={surahIndex.map(
          ({ id, name, transliteration, total_verses }) => ({
            id,
            name,
            transliteration,
            total_verses,
          }),
        )}
        key={query.context || query.q || "ask"}
        initialQuestion={(query.q || "").slice(0, 1800)}
        context={context}
      />
    );
  } else if (route === "sky") content = <SurahSky index={surahIndex} />;
  else if (route === "tasbih") content = <Tasbih />;
  else if (route === "prayer") content = <PrayerPage />;
  else if (route === "khatm")
    content = <KhatmPlan index={surahIndex} pages={pageStarts()} juz={juzPages()} />;
  else if (route === "admin") {
    content = <Admin />;
  } else if (route === "login") content = <Login />;
  else if ((route === "privacy" || route === "terms") && path.length === 1)
    content = <LegalPage kind={route} locale={locale} />;
  else if (route === "bookmarks") content = <SavedPage kind="bookmark" />;
  else if (route === "history") content = <SavedPage kind="history" />;
  else if (route === "settings" || route === "profile")
    content = <SettingsPage account={route === "profile"} />;
  else if (route === "sources")
    content = (
      <>
        <PageHead title={d.sourcePolicy} description={d.sourceNote} />
        <div className="prose-panel">
          <h2>{d.quran}</h2>
          <p>{d.quranSource}</p>
          <p>
            {(6236).toLocaleString(locale)} {d.ayahs} ·{" "}
            {(114).toLocaleString(locale)} {d.surahs}
          </p>
          <a
            href="https://github.com/risan/quran-json"
            target="_blank"
            rel="noreferrer"
          >
            {locale === "ur"
              ? "قرآن کا ماخذ · ریسان باگجا پرادانا · انتساب اور یکساں اشتراک کی اجازت"
              : locale === "ar"
                ? "مصدر القرآن · ريسان باغجا برادانا · ترخيص النسب والمشاركة بالمثل"
                : "Quran JSON — Risan Bagja Pradana · CC-BY-SA 4.0"}
          </a>
          <p>
            {locale === "en"
              ? "Arabic text and bundled translations are imported unchanged and structurally validated. Additional translation editions are loaded only from verified Quran Foundation resources when configured."
              : locale === "ur"
                ? "عربی متن اور شامل تراجم اصل ماخذ کے مطابق اور فنی طور پر جانچے گئے ہیں۔ اضافی تراجم صرف ترتیب شدہ مستند قرآن فاؤنڈیشن کے ماخذ سے حاصل ہوتے ہیں۔"
                : "استُورد النص والترجمات المرفقة دون تغيير مع تحقق بنيوي، وتُحمّل الترجمات الإضافية فقط من موارد Quran Foundation الموثوقة عند تهيئتها."}
          </p>
          <h2>{d.hadith}</h2>
          <p>
            {d.collectionNotice} {d.noGrade}
          </p>
          <a
            href="https://github.com/fawazahmed0/hadith-api"
            target="_blank"
            rel="noreferrer"
          >
            {locale === "ur"
              ? "احادیث کا ماخذ · فواز احمد"
              : locale === "ar"
                ? "مصدر الحديث · فواز أحمد"
                : "Hadith API · Fawaz Ahmed"}
          </a>
          <h2>{d.duas}</h2>
          <p>{d.duaNotice}</p>
          <h2>{d.tafsir}</h2>
          <p>
            {locale === "ur"
              ? "تفسیر متن صرف دستیاب اور تصدیق شدہ ماخذ سے دکھایا جاتا ہے۔"
              : locale === "ar"
                ? "يُعرض نص التفسير فقط من المصادر المتاحة والمتحقق منها."
                : "Tafsir text is shown only from connected and verified source editions."}
          </p>
          <a
            href="https://github.com/spa5k/tafsir_api"
            target="_blank"
            rel="noreferrer"
          >
            {d.verifiedSource}
          </a>
          <p>
            <a
              href="https://github.com/wafaaelmaandy/Hisn-Muslim-Json"
              target="_blank"
              rel="noreferrer"
            >
              {locale === "en" ? "Hisnul Muslim source edition" : "حصن المسلم"}
            </a>
          </p>
          <h2>
            {locale === "ur" ? "قرآن ایکسا کی مصنوعی ذہانت" : "Quran -EXA AI"}
          </h2>
          <p>
            {locale === "en"
              ? "AI explanations are grounded in retrieved passages. Citation IDs must match retrieved records before an answer is displayed. Original scripture stays separate from AI explanation. Please report errors."
              : locale === "ur"
                ? "اے آئی کی وضاحت حاصل کردہ حوالوں پر مبنی ہے۔ جواب دکھانے سے پہلے حوالہ شناخت کی مطابقت دیکھی جاتی ہے۔ اصل متن اے آئی وضاحت سے الگ رہتا ہے۔ غلطی کی اطلاع دیں۔"
                : "تستند شروح الذكاء الاصطناعي إلى المقاطع المسترجعة، وتُتحقق معرفات المراجع قبل العرض، ويبقى النص الأصلي منفصلًا عن الشرح."}
          </p>
        </div>
      </>
    );
  else notFound();
  return (
    <Provider locale={locale}>
      <div dir={locale === "en" ? "ltr" : "rtl"} lang={locale}>
        <Shell>{content}</Shell>
      </div>
    </Provider>
  );
}
