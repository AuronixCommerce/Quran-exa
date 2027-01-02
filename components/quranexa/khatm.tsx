"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Flame, RotateCcw } from "lucide-react";
import type { Surah } from "@/lib/quranexa/types";
import { useQ } from "./context";
import { useWords } from "./journey";
import { PageHead } from "./controls";

const PAGES = 604,
  KEY = "quranexa:khatm:v1";
const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA");
type Plan = { days: number; page: number; log: string[] };
export function useKhatm() {
  const [plan, setPlan] = useState<Plan | null>(null),
    [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || "null");
      if (p && p.days >= 1 && p.page >= 0 && p.page <= PAGES && Array.isArray(p.log)) setPlan(p);
    } catch {}
    setReady(true);
  }, []);
  function save(next: Plan | null) {
    setPlan(next);
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {}
  }
  return { plan, save, ready };
}
/** Consecutive days up to today, or up to yesterday if today is still open. */
function streak(log: string[]) {
  const days = new Set(log),
    day = new Date();
  if (!days.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(day))) {
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

export function KhatmPlan({
  index,
  pages,
  juz,
}: {
  index: Omit<Surah, "verses">[];
  pages: [number, number][];
  juz: number[];
}) {
  const { locale } = useQ(),
    t = useWords(),
    { plan, save, ready } = useKhatm();
  const n = (v: number) => v.toLocaleString(locale);
  const place = (page: number) => {
    const [s, a] = pages[Math.min(PAGES, Math.max(1, page)) - 1];
    const surah = index[s - 1];
    return {
      href: `/${locale}/quran/${surah.slug}/${a}`,
      label: (locale === "en" ? surah.transliteration : surah.name) + " " + n(s) + ":" + n(a),
    };
  };
  /** Last ayah of a page: the one before the next page begins. */
  const close = (page: number) => {
    if (page >= PAGES) return n(114) + ":" + n(6);
    const [s, a] = pages[page];
    return a > 1 ? n(s) + ":" + n(a - 1) : n(s - 1) + ":" + n(index[s - 2].total_verses);
  };
  const choices = [7, 15, 30, 60, 90, 180, 365];
  const portion = plan ? Math.ceil(PAGES / plan.days) : 0;
  const doneToday = !!plan?.log.includes(dayKey());
  const from = (plan?.page || 0) + 1,
    to = Math.min(PAGES, from + portion - 1);
  const complete = !!plan && plan.page >= PAGES;
  const left = plan ? Math.ceil((PAGES - plan.page) / portion) : 0;
  const ends = new Date();
  ends.setDate(ends.getDate() + left - (doneToday ? 0 : 1));
  return (
    <>
      <PageHead
        title={t("Khatm plan", "ختمِ قرآن کا منصوبہ", "خطة الختمة")}
        description={t(
          "Finish the Quran at your own pace. Each day gives you a set of pages, and a petal fills as you complete a Juz.",
          "اپنی رفتار سے قرآن مکمل کریں۔ ہر دن کے لیے چند صفحات، اور ہر پارہ مکمل ہونے پر ایک پنکھڑی بھر جاتی ہے۔",
          "اختم القرآن بالوتيرة التي تناسبك. لكل يوم صفحات محددة، وتمتلئ بتلة مع إتمام كل جزء.",
        )}
      />
      {ready && !plan && (
        <section className="khatm-start">
          <Rosette page={0} juz={juz} />
          <div>
            <h2>{t("How many days would you like to take?", "آپ کتنے دن میں مکمل کرنا چاہتے ہیں؟", "في كم يوم تود أن تختم؟")}</h2>
            <div>
              {choices.map((days) => (
                <button type="button" key={days} onClick={() => save({ days, page: 0, log: [] })}>
                  <b>{n(days)}</b>
                  {t("days", "دن", "يومًا")}
                  <small>
                    {n(Math.ceil(PAGES / days))} {t("pages a day", "صفحات روزانہ", "صفحات يوميًا")}
                  </small>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      {plan && (
        <section className="khatm">
          <div className="khatm-flower">
            <Rosette page={plan.page} juz={juz} />
            <p>
              <b>{n(Math.round((plan.page / PAGES) * 100))}%</b>
              <span>
                {n(plan.page)} / {n(PAGES)} {t("pages", "صفحات", "صفحة")}
              </span>
            </p>
          </div>
          <div className="khatm-today">
            {complete ? (
              <>
                <h2>{t("You finished the Quran", "آپ نے قرآن مکمل کر لیا", "أتممت ختم القرآن")}</h2>
                <p>{t("May Allah accept it and make it a light for you.", "اللہ قبول فرمائے اور اسے آپ کے لیے نور بنائے۔", "تقبل الله منك وجعله نورًا لك.")}</p>
              </>
            ) : (
              <>
                <h2>
                  {doneToday
                    ? t("Today is done", "آج کا حصہ مکمل", "اكتمل ورد اليوم")
                    : t("Today’s reading", "آج کا مطالعہ", "ورد اليوم")}
                </h2>
                <p>
                  {doneToday && t("Next: ", "اگلا: ", "التالي: ")}
                  {t("Pages", "صفحات", "الصفحات")} {n(from)}–{n(to)}
                  <br />
                  {place(from).label} – <bdi>{close(to)}</bdi>
                </p>
                <div className="khatm-actions">
                  <Link className="button primary" href={place(from).href}>
                    {doneToday ? t("Read ahead", "آگے پڑھیں", "تابع القراءة") : t("Start reading", "پڑھنا شروع کریں", "ابدأ القراءة")}
                    <ArrowRight size={16} />
                  </Link>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() =>
                      save({ ...plan, page: to, log: [...new Set([...plan.log, dayKey()])].slice(-400) })
                    }
                  >
                    <Check size={16} />
                    {t("I read these pages", "یہ صفحات پڑھ لیے", "قرأت هذه الصفحات")}
                  </button>
                </div>
              </>
            )}
            <ul>
              <li>
                <Flame size={17} />
                <b>{n(streak(plan.log))}</b> {t("days in a row", "مسلسل دن", "أيام متتالية")}
              </li>
              {!complete && (
                <li>
                  {t("Finishing around", "تکمیل تقریباً", "الختم حوالي")}{" "}
                  <b>{ends.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</b>
                </li>
              )}
            </ul>
            <button type="button" className="text-link" onClick={() => save(null)}>
              <RotateCcw size={14} />
              {t("Start a new plan", "نیا منصوبہ شروع کریں", "ابدأ خطة جديدة")}
            </button>
          </div>
        </section>
      )}
      <p className="khatm-note">
        {t(
          "Page numbers follow the 604-page Madinah Mushaf. Your plan is kept on this device.",
          "صفحات کے نمبر ۶۰۴ صفحات والے مدنی مصحف کے مطابق ہیں۔ منصوبہ اسی آلے پر محفوظ رہتا ہے۔",
          "أرقام الصفحات وفق مصحف المدينة ذي ٦٠٤ صفحات. تُحفظ خطتك على هذا الجهاز.",
        )}
      </p>
    </>
  );
}

/** Thirty petals, one for each Juz, filling from the centre as it is read. */
function Rosette({ page, juz }: { page: number; juz: number[] }) {
  return (
    <svg className="rosette" viewBox="-200 -200 400 400" aria-hidden>
      {juz.map((start, i) => {
        const end = (juz[i + 1] || PAGES + 1) - 1;
        const part = Math.max(0, Math.min(1, (page - start + 1) / (end - start + 1)));
        return (
          <g key={i} transform={`rotate(${i * 12})`}>
            <path className="petal" d="M0 -72C20 -102 17 -158 0 -188C-17 -158 -20 -102 0 -72Z" />
            <path
              className="petal-fill"
              data-full={part === 1}
              d="M0 -72C20 -102 17 -158 0 -188C-17 -158 -20 -102 0 -72Z"
              style={{ transform: `scale(${part ? 0.38 + part * 0.62 : 0})`, transitionDelay: i * 22 + "ms" }}
            />
          </g>
        );
      })}
      <circle r="66" className="rosette-core" />
    </svg>
  );
}
