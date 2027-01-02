"use client";
import { sourceLabel } from "@/lib/quranexa/labels";
import Link from "next/link";
import { useState } from "react";
import {
  Copy,
  Bookmark,
  Share2,
  Sparkles,
  BookOpen,
  ExternalLink,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Source } from "@/lib/quranexa/types";
import { ayahMark, mushaf } from "@/lib/quranexa/mushaf";
import { TafsirPanel } from "./tafsir";
import { useQ } from "./context";
import { TranslationVariants } from "./translation-variants";
export function SourceCard({
  source,
  compact = false,
  active = false,
  onPlay,
}: {
  source: Source;
  compact?: boolean;
  active?: boolean;
  onPlay?: () => void;
}) {
  const { locale, d, prefs, items, save, remove } = useQ();
  const [modal, setModal] = useState("");
  const bookmarked = items.some((x) => x.id === "bookmark:" + source.id);
  const href = source.url.startsWith("/")
    ? `/${locale}${source.url}`
    : source.url;
  const [compare, setCompare] = useState(false);
  const commentary = source.kind === "tafsir";
  const scripture = source.kind === "quran" || /^dua:\d/.test(source.id);
  const textLanguage =
    source.textLanguage ||
    (prefs.translation === "ur" && source.ur
      ? "ur"
      : source.en
        ? "en"
        : source.ur
          ? "ur"
          : "ar");
  const selectedTranslation =
    textLanguage === "ur"
      ? source.ur
      : textLanguage === "ar"
        ? source.arabic
        : source.en;
  const other = textLanguage === "ur" ? "en" : "ur";
  const by = (lang: string) =>
    lang === "ur" ? "ابوالاعلیٰ مودودی" : "Saheeh International";
  const passage = [
    textLanguage !== "ar" && source.arabic,
    selectedTranslation,
    compare && source[other],
    sourceLabel(source, locale),
  ]
    .filter(Boolean)
    .join("\n\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(passage);
      toast.success(d.copied);
    } catch {
      toast.error(d.tryAgain);
    }
  }
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({
          title: sourceLabel(source, locale),
          text: passage,
          url: new URL(href, window.location.origin).href,
        });
      else {
        await navigator.clipboard.writeText(
          passage + "\n" + new URL(href, window.location.origin).href,
        );
        toast.success(d.copied);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(d.tryAgain);
    }
  }
  return (
    <article
      className={
        "passage-card " +
        (compact ? "compact " : "") +
        (active ? "is-reading" : "")
      }
      id={source.kind === "quran" ? `ayah-${source.ayah}` : undefined}
    >
      <div className="passage-heading">
        <Link href={href} className="reference">
          {sourceLabel(source, locale)}
        </Link>
        <span className="source-kind">
          {source.kind === "tafsir"
            ? d.tafsir
            : source.kind === "kalma"
              ? d.kalmas
              : source.kind === "dua"
                ? d.duas
                : source.juz
                  ? `${d.juz} ${source.juz} · ${locale === "en" ? "Page" : locale === "ur" ? "صفحہ" : "صفحة"} ${source.page}`
                  : d.hadith}
          {source.sajdah ? " · ۩" : ""}
        </span>
      </div>
      {!compact &&
        source.arabic &&
        textLanguage !== "ar" &&
        prefs.readingMode !== "translation" && (
          <p
            className="arabic-text"
            dir="rtl"
            lang="ar"
            translate="no"
            style={{
              fontSize: prefs.fontSize,
              fontFamily:
                prefs.arabicFont === "serif"
                  ? "var(--arabic-font)"
                  : "var(--native-font)",
            }}
          >
            {scripture ? mushaf(source.arabic) : source.arabic}
            {source.kind === "quran" && source.ayah && (
              <span className="ayah-end"> {ayahMark(source.ayah)}</span>
            )}
          </p>
        )}
      {(commentary ||
        compact ||
        textLanguage === "ar" ||
        prefs.readingMode !== "arabic") && (
        <>
          <p
            className="translation-text"
            translate="no"
            style={{ fontSize: prefs.translationSize }}
            dir={textLanguage === "en" ? "ltr" : "rtl"}
            lang={textLanguage}
          >
            {selectedTranslation}
          </p>
          {source.kind === "quran" && !compact && (
            <>
              <div className="translation-note">
                <bdi className="grade-line">{by(textLanguage)}</bdi>
                {source[other] && (
                  <button
                    type="button"
                    aria-pressed={compare}
                    onClick={() => setCompare(!compare)}
                  >
                    {compare ? "− " : "+ "}
                    <span lang={other}>
                      {other === "ur" ? "اردو" : "English"}
                    </span>
                  </button>
                )}
              </div>
              {compare && source[other] && (
                <div
                  className="parallel-verse"
                  dir={other === "ur" ? "rtl" : "ltr"}
                  lang={other}
                >
                  <p
                    translate="no"
                    className="translation-text"
                    style={{ fontSize: prefs.translationSize }}
                  >
                    {source[other]}
                  </p>
                  <bdi className="grade-line">{by(other)}</bdi>
                </div>
              )}
            </>
          )}
        </>
      )}
      {source.narrator && locale === "en" && (
        <p className="grade-line">{source.narrator}</p>
      )}
      {!commentary &&
        prefs.readingMode !== "arabic" &&
        prefs.translation === "ur" &&
        !source.ur &&
        source.en && (
          <p className="grade-line">
            {locale === "ur"
              ? "اس ماخذ کا اردو ترجمہ دستیاب نہیں۔"
              : locale === "ar"
                ? "لا تتوفر ترجمة أردية لهذا المصدر."
                : "Only an English translation is available for this source."}
          </p>
        )}
      {source.excerpt && (
        <Link className="text-link" href={href}>
          {locale === "en"
            ? "Excerpt · Read full source"
            : locale === "ur"
              ? "اقتباس · مکمل ماخذ پڑھیں"
              : "مقتطف · اقرأ المصدر كاملًا"}
        </Link>
      )}
      {source.sourceUrl && (
        <a
          className="text-link"
          href={source.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          {d.verifiedSource}
          <ExternalLink size={12} />
        </a>
      )}
      {source.kind === "hadith" && (
        <div className="grade-line">
          {locale === "en"
            ? source.book
            : source.bookId
              ? `${locale === "ur" ? "کتاب" : "كتاب"} ${source.bookId}`
              : ""}{" "}
          ·{" "}
          {source.grades?.length
            ? source.grades.map((g) => `${g.name}: ${g.grade}`).join(" · ")
            : d.noGrade}
        </div>
      )}
      {source.kind === "quran" && !compact && source.surah && source.ayah && (
        <TranslationVariants surah={source.surah} ayah={source.ayah} />
      )}
      <div className="passage-actions">
        <Link
          className="ask-ayah"
          href={`/${locale}/ask?context=${encodeURIComponent(source.id)}`}
        >
          <span className="exa-ai nav-ai" aria-hidden />
          {d.ask}
        </Link>
        <div>
          {source.kind === "quran" && !compact && onPlay && (
            <button
              onClick={onPlay}
              aria-label={locale === "ur" ? "آیت سنیں" : "Read ayah aloud"}
              className={active ? "is-saved" : ""}
            >
              <Volume2 size={16} />
            </button>
          )}
          <button
            onClick={async () => {
              if (bookmarked) await remove("bookmark:" + source.id);
              else if (await save("bookmark:" + source.id, "bookmark", source))
                toast.success(d.saved);
            }}
            aria-label={d.bookmark}
            className={bookmarked ? "is-saved" : ""}
          >
            <Bookmark size={16} fill={bookmarked ? "currentColor" : "none"} />
          </button>
          <button onClick={copy} aria-label={d.copy}>
            <Copy size={16} />
          </button>
          <button onClick={share} aria-label={d.share}>
            <Share2 size={16} />
          </button>
          {source.kind === "quran" && !compact && (
            <button
              onClick={() => setModal("tafsir")}
              className="tafsir-button"
            >
              <BookOpen size={15} />
              {d.tafsir}
            </button>
          )}
        </div>
      </div>
      <Dialog open={!!modal} onOpenChange={() => setModal("")}>
        <DialogContent
          className="tafsir-dialog"
          dir={locale === "en" ? "ltr" : "rtl"}
        >
          <DialogHeader>
            <DialogTitle>{d.tafsir}</DialogTitle>
            <DialogDescription>{sourceLabel(source, locale)}</DialogDescription>
          </DialogHeader>
          {source.surah && source.ayah && (
            <TafsirPanel surah={source.surah} ayah={source.ayah} />
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}
