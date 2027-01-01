"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowUpRight,
  BookOpen,
  Heart,
  Compass,
  Feather,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useWords } from "./journey";
import { useQ } from "./context";
import { SourceCard } from "./passages";
import type { Source } from "@/lib/quranexa/types";

export function SearchPage({
  query,
  results,
}: {
  query: string;
  results: Source[];
}) {
  const { locale, d } = useQ(),
    t = useWords(),
    router = useRouter();
  const [q, setQ] = useState(query),
    [kind, setKind] = useState("all"),
    [limit, setLimit] = useState(10);
  useEffect(() => {
    setQ(query);
    setKind("all");
    setLimit(10);
  }, [query]);
  const filters = [
    ["all", d.all],
    ["quran", d.quran],
    ["hadith", d.hadith],
    ["dua", d.duas],
    ["tafsir", d.tafsir],
  ];
  const rows = results.filter((s) => kind === "all" || s.kind === kind);
  const related = results.filter((s) => s.kind === "quran").slice(0, 8);
  const topics = [
    { icon: Sun, label: d.patience },
    { icon: Compass, label: d.guidance },
    { icon: Users, label: d.parents },
    { icon: Heart, label: d.forgiveness },
    { icon: Feather, label: d.knowledge },
    { icon: BookOpen, label: "2:255" },
  ];
  const url = (v: string) =>
    "/" +
    locale +
    "/search?q=" +
    encodeURIComponent(
      v.trim().replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16)),
    );
  return (
    <section className="discover">
      <div className="vault-head">
        <p>
          <Compass size={18} />
          {d.search}
        </p>
        <h1>
          {t("Explore the library", "لائبریری میں تلاش کریں", "استكشف المكتبة")}
        </h1>
        <form
          className="discover-box"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(url(q));
          }}
        >
          <Search size={20} />
          <input
            dir="auto"
            maxLength={200}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={d.search}
            placeholder={t(
              "Topic, keyword or ayah (2:255)",
              "موضوع، لفظ یا آیت (۲:۲۵۵)",
              "موضوع أو كلمة أو آية (٢:٢٥٥)",
            )}
          />
          {q && (
            <button
              type="button"
              aria-label={d.remove}
              onClick={() => {
                setQ("");
                if (query) router.push("/" + locale + "/search");
              }}
            >
              <X size={17} />
            </button>
          )}
          <button
            className="find-go"
            disabled={!q.trim()}
            type="submit"
            aria-label={d.search}
          >
            <span>{d.search}</span>
            <ArrowUpRight size={19} />
          </button>
        </form>
      </div>
      {!query ? (
        <>
          <h2>{t("Explore by topic", "موضوعات", "تصفح حسب الموضوع")}</h2>
          <div className="discover-topics">
            {topics.map(({ icon: Icon, label }) => (
              <Link key={label} href={url(label)}>
                <Icon size={23} />
                <bdi>{label}</bdi>
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="search-summary">
            <h2>
              {d.results} ·{" "}
              {(kind === "tafsir" && !rows.length
                ? related.length
                : rows.length
              ).toLocaleString(locale)}
            </h2>
            <Link
              href={`/${locale}/ask?q=${encodeURIComponent(query)}`}
              className="text-link"
            >
              {d.ask}
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="vault-links">
            {filters.map(([k, l]) => (
              <button
                aria-pressed={kind === k}
                key={k}
                onClick={() => {
                  setKind(k);
                  setLimit(10);
                }}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="passage-list">
            {rows.slice(0, limit).map((s) => (
              <SourceCard source={s} key={s.id} />
            ))}
          </div>
          {rows.length > limit && (
            <button
              className="button secondary"
              onClick={() => setLimit((n) => n + 10)}
            >
              {t("Show more", "مزید دکھائیں", "عرض المزيد")}
            </button>
          )}
          {!rows.length &&
            (kind === "tafsir" && related.length ? (
              <>
                <p className="taf-hint">
                  {t(
                    "Open Tafseer for a matching verse below.",
                    "متعلقہ آیت کے نیچے تفسیر کھولیں۔",
                    "افتح التفسير من الآيات التالية.",
                  )}
                </p>
                {related.map((s) => (
                  <SourceCard key={s.id} source={s} />
                ))}
              </>
            ) : (
              <p className="empty-state">{d.noResults}</p>
            ))}
        </>
      )}
    </section>
  );
}
