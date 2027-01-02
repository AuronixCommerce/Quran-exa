"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { loadSetup, schedule, type Setup } from "@/lib/quranexa/prayer";
import { useQ } from "./context";
import { useWords } from "./journey";
import { useCountdown, useNow, usePrayerNames } from "./prayer";
import { useKhatm } from "./khatm";

/** Four everyday tools, each showing its own live state on the home page. */
export function DailyCompanion() {
  const { locale } = useQ(),
    t = useWords(),
    names = usePrayerNames(),
    countdown = useCountdown(),
    now = useNow(),
    { plan } = useKhatm();
  const [setup, setSetup] = useState<Setup | null>(null),
    [beads, setBeads] = useState(0);
  useEffect(() => {
    setSetup(loadSetup());
    try {
      const s = JSON.parse(localStorage.getItem("quranexa:tasbih:v1") || "null");
      if (s?.day === new Date().toLocaleDateString("en-CA")) setBeads(Number(s.total) || 0);
    } catch {}
  }, []);
  const next = useMemo(
    () => (setup && now ? schedule(setup, now).next : null),
    [setup, now && Math.floor(now.getTime() / 15000)],
  );
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <nav className="companion" aria-label={t("Every day", "روزمرہ", "كل يوم")}>
      <Link href={`/${locale}/prayer`} data-tool="prayer">
        <svg viewBox="0 0 120 80" aria-hidden>
          <path d="M8 66H112" />
          <path d="M20 66A40 40 0 0 1 100 66" strokeDasharray="1.5 6" />
          <circle cx="84" cy="34" r="8" />
        </svg>
        <strong>{t("Prayer times", "نماز کے اوقات", "مواقيت الصلاة")}</strong>
        <small>
          {next && now ? (
            <>
              {names[next.id]} · <bdi dir="ltr">{countdown(next.time.getTime() - now.getTime())}</bdi>
            </>
          ) : (
            t("Times and Qibla", "اوقات اور قبلہ", "المواقيت والقبلة")
          )}
        </small>
        <ArrowUpRight size={17} />
      </Link>
      <Link href={`/${locale}/tasbih`} data-tool="tasbih">
        <svg viewBox="0 0 120 80" aria-hidden>
          {Array.from({ length: 15 }, (_, i) => {
            const a = (i / 15) * Math.PI * 2;
            return <circle key={i} cx={(60 + Math.sin(a) * 32).toFixed(2)} cy={(37 - Math.cos(a) * 28).toFixed(2)} r="5" />;
          })}
          <path d="M60 68V79" />
        </svg>
        <strong>{t("Tasbih", "تسبیح", "التسبيح")}</strong>
        <small>
          {beads
            ? t(`${n(beads)} today`, `آج ${n(beads)}`, `اليوم ${n(beads)}`)
            : t("Count in 3D", "سہ جہتی شمار", "عدّ ثلاثي الأبعاد")}
        </small>
        <ArrowUpRight size={17} />
      </Link>
      <Link href={`/${locale}/khatm`} data-tool="khatm">
        <svg viewBox="0 0 120 80" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              transform={`translate(60 40) rotate(${i * 30})`}
              data-on={!!plan && plan.page / 604 > i / 12}
              d="M0 -12C7 -20 6 -31 0 -37C-6 -31 -7 -20 0 -12Z"
            />
          ))}
        </svg>
        <strong>{t("Khatm plan", "ختم کا منصوبہ", "خطة الختمة")}</strong>
        <small>
          {plan
            ? t(`Page ${n(plan.page)} of ${n(604)}`, `صفحہ ${n(plan.page)} از ${n(604)}`, `صفحة ${n(plan.page)} من ${n(604)}`)
            : t("Finish at your pace", "اپنی رفتار سے مکمل کریں", "اختم بوتيرتك")}
        </small>
        <ArrowUpRight size={17} />
      </Link>
      <Link href={`/${locale}/sky`} data-tool="sky">
        <svg viewBox="0 0 120 80" aria-hidden>
          {Array.from({ length: 34 }, (_, i) => {
            const a = i * 2.39996,
              r = 6.3 * Math.sqrt(i);
            return (
              <circle
                key={i}
                cx={(60 + Math.cos(a) * r * 1.35).toFixed(2)}
                cy={(40 + Math.sin(a) * r * 0.9).toFixed(2)}
                r={(1.1 + ((i * 7) % 5) * 0.55).toFixed(2)}
              />
            );
          })}
        </svg>
        <strong>{t("Sky of Surahs", "سورتوں کا آسمان", "سماء السور")}</strong>
        <small>{t("Explore all 114 in 3D", "تمام ۱۱۴ سورتیں، سہ جہتی", "استكشف ١١٤ سورة")}</small>
        <ArrowUpRight size={17} />
      </Link>
    </nav>
  );
}
