"use client";
import { useEffect, useState } from "react";
import { useQ } from "./context";
import { useWords } from "./journey";

/** What is being looked through while an answer is prepared. */
export function ThinkingNote() {
  const { locale } = useQ(),
    t = useWords(),
    n = (v: number) => v.toLocaleString(locale);
  const notes = [
    t("Checking sources", "حوالے دیکھے جا رہے ہیں", "جارٍ التحقق من المصادر"),
    t(
      `Looking through ${n(6236)} ayahs and ${n(34353)} hadith`,
      `${n(6236)} آیات اور ${n(34353)} احادیث میں تلاش جاری ہے`,
      `بحث في ${n(6236)} آية و${n(34353)} حديثًا`,
    ),
    t(
      "Every point has to match a passage before you see it",
      "ہر بات دکھانے سے پہلے اصل حوالے سے ملائی جاتی ہے",
      "تُطابق كل فكرة مع نص قبل عرضها",
    ),
    t("Still working on it", "ابھی کام جاری ہے", "ما زال العمل جاريًا"),
  ];
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((v) => Math.min(v + 1, 3)), 4200);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="thinking-text" key={at}>
      {notes[at]}
    </span>
  );
}
