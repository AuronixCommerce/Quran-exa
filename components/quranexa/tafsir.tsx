"use client";
import { sourceLabel } from "@/lib/quranexa/labels";
import { useState, useEffect } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useQ } from "./context";

import { Source } from "@/lib/quranexa/types";
export function TafsirPanel({ surah, ayah }: { surah: number; ayah: number }) {
  const { locale, d, prefs } = useQ();
  const [attempt, retry] = useState(0);
  const [language, setLanguage] = useState<"en" | "ur" | "ar">(
      locale === "ar" ? "ar" : prefs.translation,
    ),
    [sources, setSources] = useState<Source[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setSources([]);
    setError("");
    fetch(`/api/tafsir?surah=${surah}&ayah=${ayah}&language=${language}`, {
      signal: abort.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!abort.signal.aborted) {
          if (!data.sources?.length) throw Error();
          setSources(data.sources);
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(d.tryAgain);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [surah, ayah, language, attempt, d.tryAgain]);
  return (
    <div className="tafsir-panel">
      <div className="edition-switch" role="group" aria-label={d.tafsir}>
        {(["en", "ur", "ar"] as const).map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={code === language}
            onClick={() => setLanguage(code)}
          >
            {code === "ur" ? "اردو" : code === "en" ? "English" : "العربية"}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="empty-state">
          <LoaderCircle className="spin" />
          {d.loading}
        </div>
      ) : error ? (
        <div className="notice">
          <p>{d.noEvidence}</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => retry((v) => v + 1)}
          >
            {error}
          </button>
        </div>
      ) : (
        sources.map((s) => (
          <div key={s.id}>
            <h3>{sourceLabel(s, locale)}</h3>
            <p
              className="tafsir-body"
              translate="no"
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
    </div>
  );
}
