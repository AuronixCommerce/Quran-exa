"use client";

import { QuickShelf } from "./quick-shelf";
import { MoonWindow, VerseJump, ReflectionActions } from "./journey";
import { mushaf } from "@/lib/quranexa/mushaf";
import { DailyCompanion } from "./companion";
import { queueQuestion } from "@/lib/quranexa/compose";
import Link from "next/link";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  BookOpenText,
  HandHeart,
  LibraryBig,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { sourceLabel } from "@/lib/quranexa/labels";
import type { Source, Surah } from "@/lib/quranexa/types";
import { useQ } from "./context";

type PopularSurah = {
  id: number;
  slug: string;
  name: string;
  transliteration: string;
  translation: string;
  total_verses: number;
};

export function Home({
  reflections,
  index,
  day,
  popular,
}: {
  reflections: Source[];
  index: Omit<Surah, "verses">[];
  day: number;
  popular: PopularSurah[];
}) {
  const { locale, d, prefs, setPrefs, items } = useQ();
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const step = (by: number) =>
    setOffset((old) => (old + by + reflections.length) % reflections.length);
  const daily = reflections[(day + offset) % reflections.length];
  const [question, setQuestion] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const latest = items.find((item) => item.kind === "history");
  const copy =
    locale === "en"
      ? {
          hello: "A little closer, every day.",
          title: ["Ask. Read.", "Understand."],
          hint: "What's on your mind?",
          ask: "Ask Quran -EXA",
          read: "Open the Quran",
          daily: "A moment to reflect",
        }
      : locale === "ur"
        ? {
            hello: "ہر دن، کچھ اور قریب۔",
            title: ["پوچھیں۔ پڑھیں۔", "سمجھیں۔"],
            hint: "آپ کیا جاننا چاہتے ہیں؟",
            ask: "قرآن ایکسا سے پوچھیں",
            read: "قرآن پڑھیں",
            daily: "غور و فکر کا ایک لمحہ",
          }
        : {
            hello: "أقرب، كل يوم.",
            title: ["اسأل. اقرأ.", "افهم."],
            hint: "بماذا تفكر؟",
            ask: "اسأل Quran -EXA",
            read: "اقرأ القرآن",
            daily: "لحظة للتأمل",
          };
  const cards = [
    {
      path: "quran",
      icon: BookOpen,
      title: d.quran,
      desc: d.quranDesc,
      caption: d.fullQuran,
    },
    {
      path: "hadith",
      icon: LibraryBig,
      title: d.hadith,
      desc: d.hadithDesc,
      caption: d.selected,
    },
    {
      path: "duas",
      icon: HandHeart,
      title: d.duas,
      desc: d.duasDesc,
      caption: d.duaNotice,
    },
  ];
  const ask = (event: React.FormEvent) => {
    event.preventDefault();
    if (question.trim().length >= 2)
      router.push(`/${locale}/ask?draft=${queueQuestion(question.trim())}`);
  };

  return (
    <>
      <section className="horizon">
        <MoonWindow />
        <div className="hero-copy">
          <span className="chapter-label">{copy.hello}</span>
          <h1>
            {copy.title.map((line, i) => (
              <span key={line} style={{ animationDelay: i * 110 + "ms" }}>
                {line}
              </span>
            ))}
          </h1>
          <div className="hero-buttons">
            <Link
              href={
                latest
                  ? `/${locale}${latest.value.url}`
                  : `/${locale}/quran/al-fatihah`
              }
            >
              <BookOpenText size={19} />
              {latest ? d.continue : copy.read}
              <ArrowRight size={17} />
            </Link>
            <button
              type="button"
              onClick={() => {
                input.current?.focus({ preventScroll: true });
                input.current?.scrollIntoView({ block: "center" });
              }}
            >
              <span className="exa-ai nav-ai" aria-hidden />
              {copy.ask}
            </button>
          </div>
          {latest && (
            <small dir="auto">
              {latest.value.surah
                ? sourceLabel(latest.value, locale)
                : latest.value.title}
            </small>
          )}
        </div>
      </section>
      <VerseJump index={index} />
      <QuickShelf index={index} />
      <DailyCompanion />
      <section className="study-desk">
        <article
          className="moment"
          onTouchStart={(e) => {
            const a = e.touches[0];
            touch.current =
              e.touches.length === 1 &&
              !(e.target as HTMLElement).closest("a,button")
                ? { x: a.clientX, y: a.clientY }
                : null;
          }}
          onTouchCancel={() => (touch.current = null)}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            if (!start || e.touches.length || window.getSelection()?.toString())
              return;
            const a = e.changedTouches[0],
              dx = a.clientX - start.x,
              dy = a.clientY - start.y;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8)
              step((dx < 0 ? 1 : -1) * (locale === "en" ? 1 : -1));
          }}
        >
          <div className="moment-h">
            <span className="chapter-label">{copy.daily}</span>
            <Link href={`/${locale}${daily.url}`}>
              {sourceLabel(daily, locale)} <ArrowUpRight size={15} />
            </Link>
          </div>
          <div
            key={daily.id}
            className="moment-ar"
            translate="no"
            lang="ar"
            dir="rtl"
          >
            {mushaf(daily.arabic)}
          </div>
          <p
            key={daily.id + prefs.translation}
            aria-live="polite"
            dir={prefs.translation === "ur" ? "rtl" : "ltr"}
            lang={prefs.translation}
          >
            {prefs.translation === "ur" ? daily.ur : daily.en}
          </p>
          {daily.ur && (
            <div
              className="edition-switch"
              role="group"
              aria-label={d.translation}
            >
              {(["en", "ur"] as const).map((code) => (
                <button
                  key={code}
                  lang={code}
                  type="button"
                  aria-pressed={code === prefs.translation}
                  onClick={() => setPrefs({ ...prefs, translation: code })}
                >
                  {code === "ur" ? "اردو" : "English"}
                </button>
              ))}
            </div>
          )}
          <div className="reflection-meter" aria-hidden>
            <i
              style={{
                width: 100 / reflections.length + "%",
                insetInlineStart: (100 * offset) / reflections.length + "%",
              }}
            />
          </div>
          <div className="reflection-footer">
            <Link
              className="text-link"
              href={`/${locale}/ask?context=${encodeURIComponent(daily.id)}`}
            >
              <span className="exa-ai nav-ai" aria-hidden />
              {d.ask}
            </Link>
            <ReflectionActions source={daily} onStep={step} />
          </div>
        </article>
        <div className="ask-desk">
          <div className="moment-h">
            <label htmlFor="home-question">{copy.hint}</label>
            <span className="exa-ai nav-ai" aria-hidden />
          </div>
          <form onSubmit={ask}>
            <textarea
              id="home-question"
              ref={input}
              rows={2}
              minLength={2}
              maxLength={1800}
              dir="auto"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={d.askHint}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                )
                  ask(event);
              }}
            />
            <button
              type="submit"
              className="send-button"
              disabled={question.trim().length < 2}
              aria-label={d.send}
            >
              <ArrowUp size={21} />
            </button>
          </form>
          <div className="topic-row">
            {(["patience", "guidance", "forgiveness"] as const).map((topic) => (
              <Link
                href={`/${locale}/ask?q=${encodeURIComponent(d[topic])}`}
                key={topic}
              >
                {d[topic]}
                <ArrowUpRight size={12} />
              </Link>
            ))}
          </div>
          <p className="by-aio">
            <ShieldCheck size={14} />
            <bdi>
              {locale === "ur" ? "اورونکس انٹیلیجنس" : "Auronix Intelligence"}
            </bdi>{" "}
            · {d.sources}
          </p>
        </div>
      </section>
      <section className="shelves section">
        <div className="section-heading">
          <h2>{d.explore}</h2>
          <Link className="text-link" href={`/${locale}/search`}>
            <Search size={17} />
            {d.search}
          </Link>
        </div>
        <div className="shelf-grid">
          {cards.map((card) => (
            <Link href={`/${locale}/${card.path}`} key={card.path}>
              <div>
                <card.icon size={26} />
                <ArrowUpRight size={21} />
              </div>
              <h3>{card.title}</h3>
              <p>{card.desc}</p>
              <small>{card.caption}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>{d.popular}</h2>
          <Link className="text-link" href={`/${locale}/quran`}>
            {d.allSurahs}
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="surah-grid">
          {popular.map((surah) => (
            <Link
              key={surah.id}
              className="surah-card"
              href={`/${locale}/quran/${surah.slug}`}
            >
              <span className="surah-number">
                {surah.id.toLocaleString(locale)}
              </span>
              <div>
                <h3>{locale === "en" ? surah.transliteration : surah.name}</h3>
                <p>
                  {locale === "en"
                    ? surah.translation
                    : `${surah.total_verses.toLocaleString(locale)} ${d.ayahs}`}
                </p>
              </div>
              <div className="surah-ar">
                <span lang="ar">{surah.name}</span>
                <small>
                  {surah.total_verses.toLocaleString(locale)} {d.ayahs}
                </small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="ceo-message">
        <p className="eyebrow">{d.ceoHeading}</p>
        <h2>{d.ceoName}</h2>
        <p className="ceo-role">{d.ceoRole}</p>
        <p className="ceo-body">{d.ceoMessage}</p>
        <p className="ceo-closing">
          <em>{d.ceoClosing}</em>
        </p>
      </section>
    </>
  );
}
