"use client";
import { mushaf } from "@/lib/quranexa/mushaf";
import { Picker, numbers } from "./picker";
import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ScrollText,
  ArrowUpRight,
  RefreshCw,
  Sun,
  MessageCircle,
  BookMarked,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { sourceLabel } from "@/lib/quranexa/labels";
import type { Source, Surah } from "@/lib/quranexa/types";
import { useQ } from "./context";
import { LightSlot, tilt, untilt } from "./chamber";

export type Chapter = Pick<
  Surah,
  "id" | "name" | "transliteration" | "total_verses"
>;
export type Attachment = { id: string; label?: string };
export function useChatWords() {
  const { locale } = useQ();
  return (en: string, ur: string, ar: string) =>
    locale === "en" ? en : locale === "ur" ? ur : ar;
}
export function ChatStart({
  onChoose,
  subject,
}: {
  onChoose: (text: string, mode: string) => void;
  subject?: string;
}) {
  const t = useChatWords(),
    [page, setPage] = useState(0);
  const options = subject
    ? [
        [
          "explain",
          t("Explain this passage", "اس عبارت کی وضاحت کریں", "اشرح هذا النص"),
        ],
        [
          "simple",
          t(
            "What can I learn from this?",
            "اس کا بنیادی سبق کیا ہے؟",
            "ماذا أتعلم من هذا النص؟",
          ),
        ],
        [
          "find",
          t(
            "Find related Quran verses",
            "قرآن کی متعلقہ آیات تلاش کریں",
            "ابحث عن آيات قرآنية ذات صلة",
          ),
        ],
      ]
    : [
        [
          "explain",
          t(
            "What does Al-Fatihah teach us?",
            "سورۃ الفاتحہ ہمیں کیا سکھاتی ہے؟",
            "ماذا تعلمنا سورة الفاتحة؟",
          ),
        ],
        [
          "hadith",
          t(
            "Which Hadith explains intentions?",
            "نیت کے بارے میں کون سی حدیث ہے؟",
            "ما الحديث الذي يوضح أهمية النية؟",
          ),
        ],
        [
          "find",
          t(
            "Find verses about patience",
            "صبر کے بارے میں آیات تلاش کریں",
            "ابحث عن آيات عن الصبر",
          ),
        ],
        [
          "simple",
          t(
            "Explain Ayat al-Kursi simply",
            "آیت الکرسی آسان الفاظ میں سمجھائیں",
            "اشرح آية الكرسي ببساطة",
          ),
        ],
        [
          "hadith",
          t(
            "Find a Hadith on kindness",
            "نرمی کے بارے میں حدیث تلاش کریں",
            "ابحث عن حديث عن الرفق",
          ),
        ],
        [
          "find",
          t(
            "Where does the Quran mention gratitude?",
            "قرآن میں شکر کا ذکر کہاں ہے؟",
            "أين ذُكر الشكر في القرآن؟",
          ),
        ],
        [
          "explain",
          t(
            "Explain Surah Al-Ikhlas",
            "سورۃ الاخلاص کی وضاحت کریں",
            "اشرح سورة الإخلاص",
          ),
        ],
        [
          "hadith",
          t(
            "What do Hadith say about charity?",
            "صدقہ کے بارے میں احادیث کیا کہتی ہیں؟",
            "ماذا تقول الأحاديث عن الصدقة؟",
          ),
        ],
        [
          "find",
          t(
            "Find verses about forgiveness",
            "معافی کے بارے میں آیات تلاش کریں",
            "ابحث عن آيات عن العفو",
          ),
        ],
      ];
  const icons = [BookOpen, ScrollText, Sun];
  return (
    <div className="chat-welcome exa-intro">
      <LightSlot place="greeting" rank={2}>
        <div className="exa-halo" aria-hidden="true">
          <svg viewBox="0 0 180 140" fill="none">
            <g stroke="currentColor" strokeWidth=".8">
              {[0, 22.5, 45, 67.5].map((a) => (
                <rect
                  key={a}
                  x="46"
                  y="26"
                  width="88"
                  height="88"
                  rx="15"
                  transform={"rotate(" + a + " 90 70)"}
                />
              ))}
              <circle cx="90" cy="70" r="65" strokeDasharray="1 5" />
            </g>
            {[
              [9, 58],
              [161, 32],
              [36, 119],
              [159, 96],
              [46, 20],
            ].map(([x, y], i) => (
              <path
                key={x}
                transform={
                  "translate(" +
                  x +
                  " " +
                  y +
                  ") scale(" +
                  (i % 2 ? 0.55 : 1) +
                  ")"
                }
                d="M0 -8 Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8"
                fill="currentColor"
              />
            ))}
          </svg>
          <span className="exa-ai" />
        </div>
      </LightSlot>
      <h1>
        {subject
          ? t("Explore ", "مزید جانیں، ", "استكشف ")
          : t("What’s on ", "آپ کیا ", "ماذا تود أن ")}
        <bdi>{subject || t("your mind?", "جاننا چاہتے ہیں؟", "تستكشف؟")}</bdi>
      </h1>
      <div className="idea-cards" key={page + String(subject)}>
        {options
          .slice(subject ? 0 : page * 3, subject ? 3 : page * 3 + 3)
          .map(([mode, prompt], i) => {
            const Icon = icons[i];
            return (
              <button
                key={mode}
                onPointerMove={tilt}
                onPointerLeave={untilt}
                onClick={() =>
                  onChoose(subject ? subject + " — " + prompt : prompt, mode)
                }
              >
                <span>
                  <Icon size={19} />
                </span>
                <strong>{prompt}</strong>
                <ArrowUpRight size={16} />
              </button>
            );
          })}
      </div>
      {!subject && (
        <button
          className="more-ideas"
          onClick={() => setPage((n) => (n + 1) % 3)}
        >
          <RefreshCw size={14} />
          {t("More ideas", "مزید سوالات", "أفكار أخرى")}
        </button>
      )}
    </div>
  );
}
export function ChatReference({
  index,
  preview,
  close,
  attach,
}: {
  index: Chapter[];
  preview: Source | "choose";
  close: () => void;
  attach: (a: Attachment) => void;
}) {
  const { locale, prefs, d } = useQ(),
    t = useChatWords();
  const [chapter, setChapter] = useState(index[0]),
    [ayah, setAyah] = useState(1);
  const choose = preview === "choose";
  const title = t("Attach a verse", "آیت شامل کریں", "أرفق آية");
  const label = choose ? title : sourceLabel(preview, locale);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="chat-reference"
        dir={locale === "en" ? "ltr" : "rtl"}
        aria-describedby={undefined}
      >
        <DialogTitle>
          <BookMarked size={20} />
          <bdi>{label}</bdi>
        </DialogTitle>
        {choose ? (
          <div className="ref-fields">
            <div className="picker-field">
              <small>{t("Surah", "سورت", "السورة")}</small>
              <Picker
                label={t("Surah", "سورت", "السورة")}
                value={chapter.id}
                change={(n) => {
                  setChapter(index.find((s) => s.id === n) || index[0]);
                  setAyah(1);
                }}
                items={index.map((s) => ({
                  id: s.id,
                  label:
                    s.id.toLocaleString(locale) +
                    " · " +
                    (locale === "en" ? s.transliteration : s.name),
                  alias: s.name + " " + s.transliteration,
                }))}
              />
            </div>
            <div className="picker-field">
              <small>{t("Ayah", "آیت", "الآية")}</small>
              <Picker
                grid
                label={t("Ayah", "آیت", "الآية")}
                value={ayah}
                items={numbers(chapter.total_verses, locale)}
                change={(n) => {
                  setAyah(n);
                }}
              />
            </div>{" "}
          </div>
        ) : (
          <div className="ref-text">
            {preview.arabic && (
              <p lang="ar" translate="no" dir="rtl">
                {preview.kind === "quran" ? mushaf(preview.arabic) : preview.arabic}
              </p>
            )}
            <p dir="auto">
              {prefs.translation === "ur" && preview.ur
                ? preview.ur
                : preview.en}
            </p>
            {preview.url?.startsWith("/") && !preview.url.startsWith("//") && (
              <Link
                href={"/" + locale + preview.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {preview.excerpt
                  ? t(
                      "Excerpt · Read full source",
                      "اقتباس · مکمل ماخذ پڑھیں",
                      "مقتطف · اقرأ المصدر كاملًا",
                    )
                  : t("Open source", "اصل حوالہ کھولیں", "افتح المصدر")}
                <ArrowUpRight size={15} />
              </Link>
            )}
          </div>
        )}
        <button
          className="button ref-attach"
          onClick={() =>
            attach(
              choose
                ? { id: "quran:" + chapter.id + ":" + ayah }
                : { id: preview.id, label },
            )
          }
        >
          {choose ? <BookOpen size={16} /> : <MessageCircle size={16} />}
          {choose ? title : d.ask}
        </button>
      </DialogContent>
    </Dialog>
  );
}
