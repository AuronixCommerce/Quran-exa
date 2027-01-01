"use client";
import { useEffect, useState } from "react";
import { Languages, LoaderCircle } from "lucide-react";
import { useQ } from "./context";
type Variant = {
  id: number;
  name: string;
  author: string;
  text: string;
  language: string;
};
export function TranslationVariants({
  surah,
  ayah,
}: {
  surah: number;
  ayah: number;
}) {
  const { locale, prefs, d } = useQ();
  const [attempt, retry] = useState(0);
  const [rows, setRows] = useState<Variant[]>([]),
    [loading, setLoading] = useState(false),
    [open, setOpen] = useState(false);
  useEffect(() => {
    setRows([]);
    if (!open) return;
    const ac = new AbortController();
    setLoading(true);
    fetch(
      `/api/quran-translations?verse=${surah}:${ayah}&language=${prefs.translation}`,
      { signal: ac.signal },
    )
      .then((r) => (r.ok ? r.json() : { translations: [] }))
      .then((v) => {
        if (!ac.signal.aborted) setRows(v.translations || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [open, surah, ayah, prefs.translation, attempt]);
  return (
    <details
      className="translation-compare"
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>
        <Languages
          size={15}
          style={{ display: "inline", marginInlineEnd: 7 }}
        />
        {locale === "ur"
          ? "مزید مستند تراجم"
          : locale === "ar"
            ? "ترجمات موثوقة إضافية"
            : "Compare verified translations"}
      </summary>
      {loading && (
        <p role="status">
          <LoaderCircle size={15} className="spin" /> {d.loading}
        </p>
      )}
      {!loading && open && !rows.length && (
        <button
          type="button"
          className="text-link"
          onClick={() => retry((v) => v + 1)}
        >
          {d.tryAgain}
        </button>
      )}
      {rows.map((row) => (
        <div
          className="translation-variant"
          key={row.id}
          lang={prefs.translation}
          dir={prefs.translation === "ur" ? "rtl" : "ltr"}
          translate="no"
        >
          <strong>
            {row.name}
            {row.author && row.author !== row.name ? ` · ${row.author}` : ""}
          </strong>
          <p>{row.text}</p>
        </div>
      ))}
    </details>
  );
}
