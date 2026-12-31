"use client";
import { sourceLabel, collectionLabel } from "@/lib/quranexa/labels";
import { useState, useEffect } from "react";
import { LoaderCircle, BookOpen, Sparkles } from "lucide-react";
import Link from "next/link";
import { useQ } from "./context";
import { Choice, PageHead } from "./controls";
import { Source } from "@/lib/quranexa/types";
export function TafsirPanel({ surah, ayah }: { surah: number; ayah: number }) {
  const { locale, d, prefs } = useQ();
  const [language, setLanguage] = useState(
      locale === "ar" ? "ar" : prefs.translation,
    ),
    [sources, setSources] = useState<Source[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/tafsir?surah=${surah}&ayah=${ayah}&language=${language}`, {
      signal: abort.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => setSources(data.sources))
      .catch((e) => {
        if (e.name !== "AbortError") setError(d.tryAgain);
      })
      .finally(() => setLoading(false));
    return () => abort.abort();
  }, [surah, ayah, language]);
  return (
    <div className="tafsir-panel">
      <Choice
        label={d.translation}
        value={language}
        onChange={setLanguage}
        options={[
          {
            value: "en",
            label:
              locale === "en"
                ? "English · Ibn Kathir"
                : locale === "ur"
                  ? "انگریزی · ابن کثیر"
                  : "الإنجليزية · ابن كثير",
          },
          { value: "ur", label: "اردو · ابن کثیر" },
          {
            value: "ar",
            label: locale === "ur" ? "عربی · تفسیر میسر" : "العربية · الميسر",
          },
        ]}
      />
      {loading ? (
        <div className="empty-state">
          <LoaderCircle className="spin" />
          {d.loading}
        </div>
      ) : error ? (
        <p className="notice">{error}</p>
      ) : (
        sources.map((s) => (
          <div key={s.id}>
            <h3>{sourceLabel(s, locale)}</h3>
            <p
              className="tafsir-body"
              lang={language}
              dir={language === "en" ? "ltr" : "rtl"}
            >
              {language === "ar" ? s.arabic : language === "ur" ? s.ur : s.en}
            </p>
            <div className="tafsir-links">
              <a
                className="text-link"
                href={s.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {d.verifiedSource}
              </a>
              <Link
                className="button primary"
                href={`/${locale}/ask?context=${encodeURIComponent(s.id)}`}
              >
                <span className="exa-ai nav-ai" aria-hidden />
                {d.ask}
              </Link>
            </div>
          </div>
        ))
      )}
      {!loading && !error && !sources.length && (
        <p className="notice">{d.noEvidence}</p>
      )}
    </div>
  );
}
