"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import type { Surah } from "@/lib/quranexa/types";
import { useQ } from "./context";
import { useWords } from "./journey";
import { Picker } from "./picker";
import { PageHead } from "./controls";

type Entry = Omit<Surah, "verses">;
type Controls = {
  focus: (id: number) => void;
  reset: () => void;
  filter: (kind: string) => void;
  pause: (value: boolean) => void;
  read: (ids: number[]) => void;
};

/** The 114 Surahs as a slow spiral of stars, in the order of the Mushaf. */
export function SurahSky({ index }: { index: Entry[] }) {
  const { locale, d, items } = useQ(),
    t = useWords();
  const frame = useRef<HTMLDivElement>(null),
    labels = useRef<HTMLDivElement>(null),
    controls = useRef<Controls | null>(null);
  const [picked, setPicked] = useState(1),
    [kind, setKind] = useState("all"),
    [paused, setPaused] = useState(false),
    [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const visited = useMemo(
    () =>
      items
        .filter((it) => it.kind === "history" && it.value?.surah)
        .map((it) => Number(it.value.surah)),
    [items],
  );
  const entry = index.find((s) => s.id === picked)!;
  const name = (s: Entry) => (locale === "en" ? s.transliteration : s.name);

  useEffect(() => {
    let live = true,
      dispose = () => {};
    void import("./sky-scene")
      .then(({ createSky }) => {
        if (!live || !frame.current || !labels.current) return;
        const sky = createSky(frame.current, labels.current, {
          stars: index.map((s) => ({
            id: s.id,
            size: s.total_verses,
            meccan: s.type === "meccan",
            label: locale === "en" ? s.transliteration : s.name,
          })),
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onPick: setPicked,
        });
        controls.current = sky;
        dispose = sky.dispose;
        sky.read(visited);
        setState("ready");
      })
      .catch(() => live && setState("unavailable"));
    return () => {
      live = false;
      controls.current = null;
      dispose();
    };
  }, [index, locale]);
  useEffect(() => controls.current?.read(visited), [visited]);

  return (
    <>
      <PageHead
        title={t("Sky of Surahs", "سورتوں کا آسمان", "سماء السور")}
        description={t(
          "All 114 Surahs as stars, from Al-Fatihah at the centre outwards. Longer Surahs shine larger. Turn the sky, then open one to read.",
          "تمام ایک سو چودہ سورتیں ستاروں کی صورت میں، مرکز میں الفاتحہ سے باہر کی طرف۔ طویل سورتیں بڑی دکھائی دیتی ہیں۔ آسمان کو گھمائیں اور پڑھنے کے لیے سورت کھولیں۔",
          "السور المئة والأربع عشرة نجومًا، من الفاتحة في المركز إلى الخارج. السور الأطول تبدو أكبر. أدر السماء ثم افتح سورة لقراءتها.",
        )}
      />
      <section className="sky-stage" data-state={state}>
        <div
          ref={frame}
          className="sky-canvas"
          role="img"
          aria-label={t(
            "Turning map of the Surahs. Use the Surah list below to choose one without the map.",
            "سورتوں کا گھومتا نقشہ۔ نقشے کے بغیر انتخاب کے لیے نیچے دی گئی فہرست استعمال کریں۔",
            "خريطة دوارة للسور. استخدم القائمة أدناه للاختيار دون الخريطة.",
          )}
        />
        <div ref={labels} className="sky-labels" aria-hidden />
        {state !== "ready" && (
          <p className="sky-note" role="status">
            {state === "loading"
              ? d.loading
              : t(
                  "This browser can’t show the 3D map. Choose a Surah from the list.",
                  "یہ براؤزر سہ جہتی نقشہ نہیں دکھا سکتا۔ فہرست سے سورت منتخب کریں۔",
                  "لا يمكن لهذا المتصفح عرض الخريطة ثلاثية الأبعاد. اختر سورة من القائمة.",
                )}
          </p>
        )}
        <div className="sky-tools">
          <div role="group" aria-label={t("Show", "دکھائیں", "عرض")}>
            {(
              [
                ["all", d.all],
                ["meccan", t("Meccan", "مکی", "مكية")],
                ["medinan", t("Medinan", "مدنی", "مدنية")],
              ] as const
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                data-kind={id}
                aria-pressed={kind === id}
                onClick={() => {
                  setKind(id);
                  controls.current?.filter(id);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <span>
            <button
              type="button"
              aria-label={
                paused
                  ? t("Play animation", "حرکت چلائیں", "تشغيل الحركة")
                  : t("Pause animation", "حرکت روکیں", "إيقاف الحركة")
              }
              onClick={() => {
                setPaused(!paused);
                controls.current?.pause(!paused);
              }}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <button
              type="button"
              aria-label={t("Reset view", "ابتدائی منظر", "إعادة العرض")}
              onClick={() => controls.current?.reset()}
            >
              <RotateCcw size={15} />
            </button>
          </span>
        </div>
        <div className="sky-card" aria-live="polite">
          <div key={picked}>
            <bdi lang="ar" className="sky-arabic">
              {entry.name}
            </bdi>
            <p>
              {locale === "en" && (
                <>
                  <strong>{entry.transliteration}</strong>
                  {entry.translation}
                </>
              )}
              <small>
                {entry.id.toLocaleString(locale)} ·{" "}
                {entry.total_verses.toLocaleString(locale)} {d.ayahs} ·{" "}
                {entry.type === "meccan"
                  ? t("Meccan", "مکی", "مكية")
                  : t("Medinan", "مدنی", "مدنية")}
              </small>
            </p>
          </div>
          <div className="sky-actions">
            <Picker
              label={t("Surah", "سورت", "السورة")}
              value={picked}
              change={(id) => {
                setPicked(id);
                controls.current?.focus(id);
              }}
              items={index.map((s) => ({
                id: s.id,
                label: s.id.toLocaleString(locale) + " · " + name(s),
                alias: s.name + " " + s.transliteration,
              }))}
            />
            <Link className="button primary" href={`/${locale}/quran/${entry.slug}`}>
              {t("Read", "پڑھیں", "اقرأ")}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
