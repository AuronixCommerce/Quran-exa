"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Pause,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { sourceLabel } from "@/lib/quranexa/labels";
import type { Surah, Source } from "@/lib/quranexa/types";
import { useQ } from "./context";

export function useWords() {
  const { locale } = useQ();
  return (en: string, ur: string, ar: string) =>
    locale === "ur" ? ur : locale === "ar" ? ar : en;
}

export function MoonWindow() {
  const [paused, setPaused] = useState(false);
  const t = useWords();
  const arch = "M68 530V274C68 142 219 116 300 37C381 116 532 142 532 274V530";
  return (
    <>
      <div
        aria-hidden="true"
        className={"moon-scene" + (paused ? " still" : "")}
      >
        <svg
          className="moon-window"
          viewBox="0 0 600 500"
          preserveAspectRatio="xMidYMax meet"
          fill="none"
        >
          <defs>
            <clipPath id="exa-arch">
              <path d={arch} />
            </clipPath>
            <linearGradient id="exa-brass" x1="0" y1="0" x2=".2" y2="1">
              <stop stopColor="#ffefb6" />
              <stop offset=".6" stopColor="#bea061" />
              <stop offset="1" stopColor="#947945" />
            </linearGradient>
            <path
              id="exa-star"
              d="M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8"
              fill="#fff3ca"
            />
          </defs>
          <g clipPath="url(#exa-arch)">
            <image
              href="/brand/dusk.svg"
              x="-222"
              y="50"
              width="783"
              height="460"
            />
            <g className="night-glints">
              {[
                [190, 148],
                [312, 103],
                [370, 128],
                [423, 186],
                [130, 237],
                [245, 185],
                [337, 152],
                [417, 151],
                [472, 205],
                [197, 197],
              ].map(([x, y], i) => (
                <use
                  key={x}
                  href="#exa-star"
                  transform={`translate(${x} ${y}) scale(${i % 3 === 0 ? 0.86 : 0.45})`}
                  style={{ animationDelay: -i * 0.77 + "s" }}
                />
              ))}
            </g>
            <g className="moon-ripples" stroke="#ffe3a7" strokeLinecap="round">
              {Array.from({ length: 18 }, (_, i) => (
                <path
                  key={i}
                  d={`M${102 + ((i * 73) % 382)} ${431 + ((i * 17) % 64)}h${14 + ((i * 19) % 45)}`}
                  style={{ animationDelay: -i * 0.38 + "s" }}
                />
              ))}
            </g>
          </g>
          <g stroke="url(#exa-brass)" className="arch-line">
            <path d={arch} strokeWidth="2" />
            <path
              d={arch}
              transform="translate(-10 -11) scale(1.033 1.01)"
              strokeWidth=".85"
            />
            <path
              d={arch}
              transform="translate(-24 -23) scale(1.08 1.02)"
              strokeDasharray="1 6"
              strokeWidth="2"
              opacity=".65"
            />
          </g>
          {[30, 570].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} ${i ? 123 : 165})`}
              stroke="#e4ca90"
              opacity=".85"
            >
              <path d="M0 -200V-22M0 22V42M0 -22L9 0 0 22 -9 0Z" />
              <circle r="3" fill="#f2d698" />
              <circle cy="45" r="2" />
            </g>
          ))}
        </svg>
      </div>
      <button
        type="button"
        className="sky-control"
        aria-label={
          paused
            ? t("Play animation", "حرکت چلائیں", "تشغيل الحركة")
            : t("Pause animation", "حرکت روکیں", "إيقاف الحركة")
        }
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={13} /> : <Pause size={13} />}
      </button>
    </>
  );
}

export function VerseJump({ index }: { index: Omit<Surah, "verses">[] }) {
  const { locale, items } = useQ(),
    t = useWords(),
    router = useRouter();
  const last = items.find((item) => item.kind === "history")?.value;
  const [choice, setChoice] = useState<{ chapter: number; verse: number }>();
  const chapter =
    index.find((s) => s.id === (choice?.chapter ?? last?.surah)) || index[0];
  const verse = Math.min(
    chapter.total_verses,
    Math.max(1, choice?.verse ?? (Number(last?.ayah) || 1)),
  );
  const name = t("Surah", "سورت", "السورة"),
    ayah = t("Ayah", "آیت", "الآية");
  return (
    <form
      className="verse-jump"
      onSubmit={(e) => {
        e.preventDefault();
        router.push("/" + locale + "/quran/" + chapter.slug + "/" + verse);
      }}
    >
      <div className="jump-intro">
        <Compass size={25} />
        <strong>
          {t("Go to a verse", "براہ راست آیت پر جائیں", "انتقل إلى آية")}
        </strong>
      </div>
      <label>
        <span>{name}</span>
        <select
          aria-label={name}
          value={chapter.id}
          onChange={(e) => setChoice({ chapter: +e.target.value, verse: 1 })}
        >
          {index.map((s) => (
            <option value={s.id} key={s.id}>
              {s.id.toLocaleString(locale)} ·{" "}
              {locale === "en" ? s.transliteration : s.name}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </label>
      <label>
        <span>{ayah}</span>
        <select
          aria-label={ayah}
          value={verse}
          onChange={(e) =>
            setChoice({ chapter: chapter.id, verse: +e.target.value })
          }
        >
          {Array.from({ length: chapter.total_verses }, (_, i) => (
            <option value={i + 1} key={i}>
              {(i + 1).toLocaleString(locale)}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </label>
      <button
        className="jump-submit"
        aria-label={t("Open verse", "آیت کھولیں", "افتح الآية")}
      >
        <span>{t("Open verse", "آیت کھولیں", "افتح الآية")}</span>
        <ArrowRight size={17} />
      </button>
    </form>
  );
}

export function ReflectionActions({
  source,
  onStep,
}: {
  source: Source;
  onStep: (by: number) => void;
}) {
  const { items, save, remove, d, locale, prefs } = useQ();
  const id = "bookmark:" + source.id,
    saved = items.some((x) => x.id === id);
  return (
    <div className="reflection-actions">
      <button type="button" aria-label={d.previous} onClick={() => onStep(-1)}>
        <ChevronLeft />
      </button>
      <button type="button" aria-label={d.next} onClick={() => onStep(1)}>
        <ChevronRight />
      </button>
      <span />
      <button
        type="button"
        aria-label={d.copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              [
                source.arabic,
                prefs.translation === "ur" ? source.ur : source.en,
                sourceLabel(source, locale),
              ].join("\n\n"),
            );
            toast.success(d.copied);
          } catch {
            toast.error(d.tryAgain);
          }
        }}
      >
        <Copy />
      </button>
      <button
        type="button"
        aria-label={d.bookmark}
        aria-pressed={saved}
        onClick={async () => {
          if (saved) await remove(id);
          else if (await save(id, "bookmark", source)) toast.success(d.saved);
        }}
      >
        <Bookmark fill={saved ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
