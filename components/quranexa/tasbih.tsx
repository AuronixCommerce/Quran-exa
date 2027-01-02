"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RotateCcw, Undo2, Vibrate, VibrateOff } from "lucide-react";
import { useQ } from "./context";
import { useWords } from "./journey";
import { PageHead } from "./controls";

const phrases = [
  { ar: "سُبْحَانَ اللَّهِ", en: "SubhanAllah", mean: ["Glory be to Allah", "اللہ پاک ہے"] },
  { ar: "الْحَمْدُ لِلَّهِ", en: "Alhamdulillah", mean: ["All praise is for Allah", "تمام تعریف اللہ کے لیے ہے"] },
  { ar: "اللَّهُ أَكْبَرُ", en: "Allahu Akbar", mean: ["Allah is the Greatest", "اللہ سب سے بڑا ہے"] },
  { ar: "لَا إِلَٰهَ إِلَّا اللَّهُ", en: "La ilaha illallah", mean: ["There is no god but Allah", "اللہ کے سوا کوئی معبود نہیں"] },
  { ar: "أَسْتَغْفِرُ اللَّهَ", en: "Astaghfirullah", mean: ["I seek forgiveness from Allah", "میں اللہ سے بخشش مانگتا ہوں"] },
];
// Recorded in Sahih Muslim; the link below opens the narration itself.
const afterPrayer = [33, 33, 34];
const KEY = "quranexa:tasbih:v1";
const today = () => new Date().toLocaleDateString("en-CA");
type State = { set: "prayer" | "free"; phrase: number; count: number; day: string; total: number };
const start: State = { set: "prayer", phrase: 0, count: 0, day: "", total: 0 };

export function Tasbih() {
  const { locale } = useQ(),
    t = useWords();
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<{ set(n: number): void; dispose(): void } | null>(null);
  const [s, setS] = useState<State>(start),
    [loaded, setLoaded] = useState(false),
    [buzz, setBuzz] = useState(true),
    [flat, setFlat] = useState(false);
  const target = s.set === "prayer" ? afterPrayer[s.phrase] : 0;
  const finished = s.set === "prayer" && s.phrase === 2 && s.count >= 34;
  const phrase = phrases[s.phrase];

  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(KEY) || "null");
      if (old && phrases[old.phrase] && old.count >= 0)
        setS({
          ...start,
          ...old,
          ...(old.day === today() ? {} : { total: 0, day: today() }),
        });
      setBuzz(localStorage.getItem(KEY + ":buzz") !== "off");
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
    scene.current?.set(s.count);
  }, [s, loaded]);
  useEffect(() => {
    let live = true;
    void import("./tasbih-scene")
      .then(({ createTasbih }) => {
        if (!live || !host.current) return;
        scene.current = createTasbih(
          host.current,
          matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
        setS((v) => {
          scene.current?.set(v.count);
          return v;
        });
      })
      .catch(() => live && setFlat(true));
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  function count() {
    if (finished) return;
    setS((v) => {
      const aim = v.set === "prayer" ? afterPrayer[v.phrase] : 0;
      const base = { ...v, day: today(), total: (v.day === today() ? v.total : 0) + 1 };
      const next =
        aim && v.count >= aim
          ? { ...base, phrase: v.phrase + 1, count: 1 }
          : { ...base, count: v.count + 1 };
      if (buzz) navigator.vibrate?.(aim && next.count === aim ? [30, 50, 30] : 9);
      return next;
    });
  }
  const tap = useRef(count);
  useEffect(() => {
    tap.current = count;
  });
  useEffect(() => {
    // The space bar counts from anywhere on the page, except on a control
    // that already uses it.
    const press = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("button,a,input,textarea,select,[role]")) return;
      e.preventDefault();
      if (!e.repeat) tap.current();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  const undo = () =>
    setS((v) => (v.count ? { ...v, count: v.count - 1, total: Math.max(0, v.total - 1) } : v));
  const say = locale === "en" ? phrase.en : "";
  const meaning = locale === "ar" ? "" : phrase.mean[locale === "ur" ? 1 : 0];

  return (
    <>
      <PageHead
        title={t("Tasbih", "تسبیح", "التسبيح")}
        description={t(
          "Tap the beads, or press the space bar, to count. Your place is kept on this device.",
          "گننے کے لیے دانوں کو چھوئیں یا اسپیس بار دبائیں۔ آپ کی گنتی اسی آلے پر محفوظ رہتی ہے۔",
          "المس الحبات أو اضغط مفتاح المسافة للعد. يُحفظ عدّك على هذا الجهاز.",
        )}
      />
      <section className="tasbih">
        <button
          type="button"
          className="tasbih-beads"
          data-flat={flat}
          disabled={finished}
          onClick={count}
          aria-label={
            t("Count", "گنیں", "عُدّ") + " · " + (say || phrase.ar) + " · " + s.count.toLocaleString(locale)
          }
        >
          <div ref={host} aria-hidden />
          <span className="tasbih-count" aria-hidden>
            <b key={s.phrase + "-" + s.count}>{s.count.toLocaleString(locale)}</b>
            {!!target && <small dir="ltr">/ {target.toLocaleString(locale)}</small>}
          </span>
        </button>
        <div className="tasbih-side">
          <div className="tasbih-sets" role="group" aria-label={t("Counter", "شمار", "العداد")}>
            <button
              type="button"
              aria-pressed={s.set === "prayer"}
              onClick={() => setS({ ...s, set: "prayer", phrase: 0, count: 0 })}
            >
              {t("After prayer", "نماز کے بعد", "بعد الصلاة")}
            </button>
            <button
              type="button"
              aria-pressed={s.set === "free"}
              onClick={() => setS({ ...s, set: "free", count: 0 })}
            >
              {t("Free count", "آزاد شمار", "عدّ حر")}
            </button>
          </div>
          <div className="tasbih-phrase" key={s.phrase} aria-live="polite">
            <p lang="ar" dir="rtl" translate="no">
              {phrase.ar}
            </p>
            {say && <strong>{say}</strong>}
            {meaning && <span>{meaning}</span>}
          </div>
          {s.set === "free" ? (
            <div className="tasbih-list">
              {phrases.map((p, i) => (
                <button
                  type="button"
                  key={p.en}
                  aria-pressed={s.phrase === i}
                  onClick={() => setS({ ...s, phrase: i, count: 0 })}
                >
                  <span lang="ar" dir="rtl">
                    {p.ar}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <ol className="tasbih-steps">
              {afterPrayer.map((n, i) => (
                <li key={i} data-state={i < s.phrase || (i === s.phrase && s.count >= n) ? "done" : i === s.phrase ? "now" : "next"}>
                  <span lang="ar" dir="rtl">
                    {phrases[i].ar}
                  </span>
                  <b>{n.toLocaleString(locale)}</b>
                </li>
              ))}
            </ol>
          )}
          {finished && (
            <p className="tasbih-done" role="status">
              {t(
                "Complete. May Allah accept it from you.",
                "مکمل ہوا۔ اللہ آپ سے قبول فرمائے۔",
                "اكتمل. تقبل الله منك.",
              )}
            </p>
          )}
          <div className="tasbih-tools">
            <button type="button" className="button secondary" onClick={undo} disabled={!s.count}>
              <Undo2 size={16} />
              {t("Undo", "ایک واپس", "تراجع")}
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => setS({ ...s, phrase: s.set === "prayer" ? 0 : s.phrase, count: 0 })}
            >
              <RotateCcw size={16} />
              {t("Start again", "دوبارہ شروع", "ابدأ من جديد")}
            </button>
            <button
              type="button"
              className="icon-button"
              aria-pressed={buzz}
              aria-label={t("Vibrate on count", "گنتی پر تھرتھراہٹ", "الاهتزاز عند العد")}
              onClick={() => {
                setBuzz(!buzz);
                try {
                  localStorage.setItem(KEY + ":buzz", buzz ? "off" : "on");
                } catch {}
              }}
            >
              {buzz ? <Vibrate size={17} /> : <VibrateOff size={17} />}
            </button>
          </div>
          <p className="tasbih-note">
            {t("Today", "آج", "اليوم")}: <b>{s.total.toLocaleString(locale)}</b>
            {s.set === "prayer" && (
              <Link className="text-link" href={`/${locale}/hadith/muslim/1349`}>
                {t("Source: Sahih Muslim 1349", "ماخذ: صحیح مسلم ۱۳۴۹", "المصدر: صحيح مسلم ١٣٤٩")}
              </Link>
            )}
          </p>
        </div>
      </section>
    </>
  );
}
