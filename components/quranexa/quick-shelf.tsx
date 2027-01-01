"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Pin, ArrowUpRight, History, BookOpen } from "lucide-react";
import { useQ } from "./context";
import { useWords } from "./journey";
import type { Surah } from "@/lib/quranexa/types";
const key = "quranexa:pinned-surahs:v1";
function getPins(): number[] {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(a))
      return [
        ...new Set<number>(
          a.filter((n) => Number.isInteger(n) && n >= 1 && n <= 114),
        ),
      ];
  } catch {}
  return [];
}
export function usePins() {
  const [pins, setPins] = useState<number[]>([]);
  useEffect(() => {
    const sync = () => setPins(getPins());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggle(id: number) {
    const next = pins.includes(id)
      ? pins.filter((v) => v !== id)
      : [id, ...pins];
    setPins(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  return { pins, toggle };
}
export function QuickShelf({ index }: { index: Omit<Surah, "verses">[] }) {
  const { locale, d, items } = useQ(),
    t = useWords(),
    { pins } = usePins();
  const history = items
    .filter((it) => it.kind === "history" && it.value?.surah && it.value?.ayah)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const ids = [
    ...new Set([
      history[0]?.value?.surah,
      ...pins,
      ...history.map((it) => it.value.surah),
      2,
      36,
      67,
    ]),
  ]
    .filter((n) => index.some((s) => s.id === n))
    .slice(0, Math.max(3, pins.length + 1));
  return (
    <section
      className="quick-shelf"
      aria-label={t("Quick access", "فوری رسائی", "وصول سريع")}
    >
      {ids.map((id) => {
        const s = index.find((ch) => ch.id === id)!,
          entry = history.find((it) => it.value.surah === id)?.value,
          pinned = pins.includes(id),
          kursi = !entry && !pinned && id === 2;
        const ayah = entry
          ? Math.min(s.total_verses, Math.max(1, Number(entry.ayah) || 1))
          : kursi
            ? 255
            : 1;
        const name = kursi
          ? t("Ayat al-Kursi", "آیت الکرسی", "آية الكرسي")
          : locale === "en"
            ? s.transliteration
            : s.name;
        const Icon = entry ? History : pinned ? Pin : BookOpen;
        return (
          <Link
            key={id}
            prefetch={false}
            href={"/" + locale + "/quran/" + s.slug + "/" + ayah}
          >
            <span className="quick-symbol">
              <Icon size={18} />
              {entry && (
                <svg viewBox="0 0 44 44" aria-hidden>
                  <circle
                    cx="22"
                    cy="22"
                    r="20"
                    pathLength="100"
                    strokeDasharray={(100 * ayah) / s.total_verses + " 100"}
                  />
                </svg>
              )}
            </span>
            <span>
              <small>
                {entry
                  ? d.continue
                  : pinned
                    ? t("Pinned", "پن کی گئی", "مثبتة")
                    : t("Quick read", "مطالعہ", "قراءة سريعة")}
              </small>
              <strong>
                <bdi>{name}</bdi>{" "}
                <bdi dir="ltr">
                  {id.toLocaleString(locale)}:{ayah.toLocaleString(locale)}
                </bdi>
              </strong>
            </span>
            <ArrowUpRight size={17} />
          </Link>
        );
      })}
    </section>
  );
}
