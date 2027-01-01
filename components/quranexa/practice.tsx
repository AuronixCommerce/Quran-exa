"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Focus,
  Pause,
  Play,
  Repeat,
  X,
} from "lucide-react";
import { sourceLabel } from "@/lib/quranexa/labels";
import type { Source } from "@/lib/quranexa/types";
import { useQ } from "./context";
import { useWords } from "./journey";

export function Practice({
  verses,
  current,
  offset,
  edition,
  onOpen,
  onReturn,
}: {
  verses: Source[];
  current: number;
  offset: number;
  edition: string;
  onOpen: () => void;
  onReturn: (verse: number) => void;
}) {
  const { locale, d, prefs } = useQ(),
    t = useWords();
  const modal = useRef<HTMLDialogElement>(null),
    player = useRef<HTMLAudioElement>(null);
  const [open, setOpen] = useState(false),
    [number, setNumber] = useState(1),
    [speed, setSpeed] = useState(1),
    [repeat, setRepeat] = useState(3);
  const [round, setRound] = useState(1),
    [playing, setPlaying] = useState(false),
    [hidden, setHidden] = useState(false),
    [translation, setTranslation] = useState(true),
    [error, setError] = useState(false);
  const verse = verses[number - 1],
    title = t("Practice", "مشق", "التدريب");
  const playLabel = playing
    ? t("Pause", "روکیں", "إيقاف مؤقت")
    : t("Listen", "سنیں", "استمع");
  useEffect(() => {
    const audio = player.current;
    return () => {
      audio?.pause();
    };
  }, [open, number]);
  function play() {
    const el = player.current;
    if (!el) return;
    el.playbackRate = speed;
    setError(false);
    el.play().catch((e) => {
      if (e.name !== "AbortError") {
        setPlaying(false);
        setError(true);
      }
    });
  }
  function change(n: number) {
    if (n < 1 || n > verses.length) return;
    player.current?.pause();
    setPlaying(false);
    setRound(1);
    setError(false);
    setNumber(n);
    if (modal.current) modal.current.scrollTop = 0;
  }
  function close() {
    player.current?.pause();
    setPlaying(false);
    setOpen(false);
    onReturn(number);
  }
  const meaning = prefs.translation === "ur" && verse.ur ? verse.ur : verse.en;
  return (
    <>
      <button
        type="button"
        className="practice-key"
        onClick={() => {
          onOpen();
          change(current);
          setHidden(false);
          setTranslation(prefs.readingMode !== "arabic");
          setOpen(true);
          modal.current?.showModal();
        }}
      >
        <Focus size={17} />
        {title}
      </button>
      <dialog
        className="practice-window"
        ref={modal}
        aria-label={title}
        onClose={close}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).matches("select,input")) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            change(
              number +
                (e.key === "ArrowRight" ? 1 : -1) * (locale === "en" ? 1 : -1),
            );
          }
        }}
      >
        <div className="practice-top">
          <strong>
            <Focus size={18} />
            {title}
          </strong>
          <button
            type="button"
            aria-label={t("Close", "بند کریں", "إغلاق")}
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <div className="practice-body">
          <div className="practice-location">
            <button
              disabled={number === 1}
              aria-label={d.previous}
              onClick={() => change(number - 1)}
            >
              <ChevronLeft />
            </button>
            <div>
              <bdi>{sourceLabel(verse, locale)}</bdi>
              <select
                aria-label={t("Choose ayah", "آیت منتخب کریں", "اختر الآية")}
                value={number}
                onChange={(e) => change(+e.target.value)}
              >
                {verses.map((v, i) => (
                  <option value={i + 1} key={v.id}>
                    {sourceLabel(v, locale)}
                  </option>
                ))}
              </select>
            </div>
            <button
              disabled={number === verses.length}
              aria-label={d.next}
              onClick={() => change(number + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <progress
            value={number}
            max={verses.length}
            aria-label={d.progress}
          />
          <div key={number} className="practice-verse" aria-live="polite">
            {hidden ? (
              <button className="reveal-verse" onClick={() => setHidden(false)}>
                <Eye size={18} />
                {t("Reveal ayah", "آیت دکھائیں", "إظهار الآية")}
              </button>
            ) : (
              <p
                translate="no"
                lang="ar"
                dir="rtl"
                style={{
                  fontSize: prefs.fontSize,
                  fontFamily:
                    prefs.arabicFont === "serif"
                      ? "var(--arabic-font)"
                      : "var(--native-font)",
                }}
              >
                {verse.arabic}
              </p>
            )}
            {translation && (
              <p
                lang={prefs.translation === "ur" && verse.ur ? "ur" : "en"}
                dir="auto"
                style={{ fontSize: prefs.translationSize }}
              >
                {meaning}
              </p>
            )}
          </div>
          <div className="practice-toggles">
            <button aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
              {hidden ? <Eye size={15} /> : <EyeOff size={15} />}
              {hidden
                ? t("Show Arabic", "عربی دکھائیں", "إظهار العربية")
                : t("Hide Arabic", "عربی چھپائیں", "إخفاء العربية")}
            </button>
            <button
              aria-pressed={translation}
              onClick={() => setTranslation(!translation)}
            >
              {d.translation}
            </button>
          </div>
        </div>
        <div className="practice-foot">
          {open && (
            <audio
              key={number}
              ref={player}
              preload="none"
              src={`https://cdn.islamic.network/quran/audio/128/${encodeURIComponent(edition)}/${offset + number}.mp3`}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => {
                setPlaying(false);
                setError(true);
              }}
              onEnded={() => {
                if (round < repeat) {
                  setRound(round + 1);
                  if (player.current) player.current.currentTime = 0;
                  play();
                } else {
                  setRound(1);
                  setPlaying(false);
                }
              }}
            />
          )}
          <div className="practice-controls">
            <label>
              <Repeat size={16} />
              <select
                aria-label={t("Repeat ayah", "آیت دہرائیں", "تكرار الآية")}
                value={repeat}
                onChange={(e) => {
                  setRepeat(+e.target.value);
                  setRound(1);
                }}
              >
                {[1, 3, 5, 10].map((v) => (
                  <option value={v} key={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </label>
            <button
              aria-label={playLabel}
              className="practice-play"
              onClick={() => (playing ? player.current?.pause() : play())}
            >
              {playing ? <Pause size={21} /> : <Play size={21} />}
            </button>
            <label>
              <select
                aria-label={t(
                  "Playback speed",
                  "تلاوت کی رفتار",
                  "سرعة التلاوة",
                )}
                value={speed}
                onChange={(e) => {
                  setSpeed(+e.target.value);
                  if (player.current)
                    player.current.playbackRate = +e.target.value;
                }}
              >
                {[0.75, 1, 1.25, 1.5].map((v) => (
                  <option value={v} key={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </label>
          </div>
          <small aria-live="polite">
            {error
              ? d.tryAgain
              : t("Repetition", "دہرائی", "التكرار") +
                " " +
                round +
                " / " +
                repeat}
          </small>
        </div>
      </dialog>
    </>
  );
}
