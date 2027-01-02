"use client";
import { useEffect, useRef, useState } from "react";
import { usePins } from "./quick-shelf";
import { Picker, numbers } from "./picker";
import { Pin, PinOff, ChevronLeft, ChevronRight } from "lucide-react";
import { Practice } from "./practice";
import { useWords } from "./journey";
import juzIndex from "@/data/juz.json";
import Link from "next/link";
import {
  Search,
  Settings2,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { useQ } from "./context";
import { Choice } from "./controls";
import { SourceCard } from "./passages";
import { Surah, Source } from "@/lib/quranexa/types";
/** Centre a short ayah; start a long one at its first line, clear of the bars. */
function revealAyah(ayah: number, behavior: ScrollBehavior = "instant") {
  const node = document.getElementById("ayah-" + ayah);
  if (!node) return;
  const box = node.getBoundingClientRect();
  const dock = document.querySelector(".recite-dock");
  const bars = dock
    ? (parseFloat(getComputedStyle(dock).top) || 0) + dock.clientHeight + 14
    : 100;
  const room = window.innerHeight - bars;
  window.scrollTo({
    top: window.scrollY + box.top - bars - Math.max(0, (room - box.height) / 2),
    behavior,
  });
}
function searchKey(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[٠-٩۰-۹]/g, (x) => String(x.charCodeAt(0) % 16))
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0300-\u036f]/g, "")
    .replace(/[ٱ]/g, "ا")
    .replace(/[یى]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ہھ]/g, "ه")
    .replace(/[\s'’.-]+/g, "");
}
export function QuranIndex({ index }: { index: Omit<Surah, "verses">[] }) {
  const { locale, d } = useQ();
  const [search, setSearch] = useState(""),
    [section, setSection] = useState("surahs");
  const { pins, toggle } = usePins(),
    t = useWords();
  const [group, setGroup] = useState("all");
  const groups = [
    ["all", d.all],
    ["meccan", t("Meccan", "مکی", "مكية")],
    ["medinan", t("Medinan", "مدنی", "مدنية")],
    ["pins", t("Pinned", "پن کی گئی", "مثبتة")],
  ];
  const key = searchKey(search);
  const filtered = index
    .filter(
      (s) =>
        group === "all" ||
        (group === "pins" ? pins.includes(s.id) : s.type === group),
    )
    .filter((s) =>
      [s.id, s.name, s.transliteration, s.translation].some((v) =>
        searchKey(String(v)).includes(key),
      ),
    );
  const juzMatches = juzIndex.filter((j) =>
    [j.id, j.name, j.arabic, d.juz + " " + j.id].some((v) =>
      searchKey(String(v)).includes(key),
    ),
  );
  const hint =
    section === "juz"
      ? locale === "en"
        ? "Find a Juz by number or opening Surah"
        : locale === "ur"
          ? "پارہ تلاش کریں"
          : "ابحث عن جزء"
      : d.findSurah;
  return (
    <>
      <div className="quran-catalog">
        <div className="vault-head">
          <p>{d.reader}</p>
          <h1>{d.quran}</h1>
          <p>{d.fullQuran}</p>
        </div>
        <div className="input-wrap">
          <Search size={19} />
          <input
            aria-label={hint}
            placeholder={hint}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <Tabs
        value={section}
        onValueChange={(next) => {
          setSection(next);
          setSearch("");
        }}
        className="index-tabs"
      >
        <TabsList>
          <TabsTrigger value="surahs">{d.surahs}</TabsTrigger>
          <TabsTrigger value="juz">{d.juz}</TabsTrigger>
        </TabsList>
      </Tabs>
      {section === "surahs" && (
        <div className="catalog-filters vault-links">
          {groups.map(([id, title]) => (
            <button
              key={id}
              aria-pressed={group === id}
              onClick={() => setGroup(id)}
            >
              {id === "pins" && <Pin size={14} />}
              {title}
              {group === id && (
                <small>{filtered.length.toLocaleString(locale)}</small>
              )}
            </button>
          ))}
        </div>
      )}
      {section === "juz" ? (
        <div className="surah-grid index-grid">
          {juzMatches.map((j) => (
            <Link
              key={j.id}
              className="surah-card"
              href={`/${locale}/quran/${j.slug}/${j.ayah}`}
            >
              <span className="surah-number">{j.id}</span>
              <div>
                <h3>
                  {d.juz} {j.id}
                </h3>
                <p>
                  {locale === "en" ? j.name : j.arabic} {j.surah}:{j.ayah}
                </p>
              </div>
              <span className="surah-ar" lang="ar">
                {j.arabic}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="surah-grid index-grid">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="chapter-tile"
              data-pinned={pins.includes(s.id)}
            >
              <Link className="surah-card" href={`/${locale}/quran/${s.slug}`}>
                <span className="surah-number">{s.id}</span>
                <div>
                  <h3>{locale === "en" ? s.transliteration : s.name}</h3>
                  <p>
                    {locale === "en"
                      ? s.translation
                      : `${s.total_verses} ${d.ayahs}`}
                  </p>
                </div>
                <div className="surah-ar">
                  <span lang="ar">{s.name}</span>
                  <small>
                    {s.total_verses} {d.ayahs}
                  </small>
                </div>
              </Link>
              <button
                type="button"
                className="pin-surah"
                aria-pressed={pins.includes(s.id)}
                aria-label={
                  t(
                    "Pin on this device",
                    "اس آلے پر پن کریں",
                    "تثبيت على هذا الجهاز",
                  ) +
                  " · " +
                  (locale === "en" ? s.transliteration : s.name)
                }
                onClick={() => toggle(s.id)}
              >
                {pins.includes(s.id) ? <PinOff size={17} /> : <Pin size={17} />}
              </button>
            </div>
          ))}
        </div>
      )}
      {!(section === "juz" ? juzMatches : filtered).length && (
        <p className="empty-state">
          {section === "surahs" && group === "pins" && !pins.length
            ? t(
                "Pin a Surah to keep it on your home screen on this device.",
                "سورت کو ہوم پیج پر رکھنے کے لیے اس کے ساتھ موجود پن دبائیں۔",
                "اضغط على الدبوس بجوار السورة لإضافتها إلى الصفحة الرئيسية.",
              )
            : d.noResults}
        </p>
      )}
    </>
  );
}
export function Reader({
  surah,
  verses,
  ayahOffset = 0,
  initialAyah,
  prev,
  next,
}: {
  surah: Omit<Surah, "verses">;
  verses: Source[];
  ayahOffset?: number;
  initialAyah?: number;
  prev?: string;
  next?: string;
}) {
  const { locale, d, prefs, setPrefs, save, ready, signedIn } = useQ();
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(
      initialAyah ? Math.floor((initialAyah - 1) / 20) : 0,
    ),
    [activeAyah, setActiveAyah] = useState<number | null>(null),
    [playing, setPlaying] = useState(false),
    [fullMode, setFullMode] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null),
    fullRef = useRef(false),
    activeRef = useRef<number | null>(null);
  const t = useWords();
  const key = searchKey(query);
  const filtered = key
    ? verses.filter((v) =>
        [v.ayah, v.arabic, v.en, v.ur, v.transliteration].some(
          (x) => x != null && searchKey(String(x)).includes(key),
        ),
      )
    : verses;
  const pages = Math.ceil(filtered.length / 20);
  const shown = filtered.slice(page * 20, page * 20 + 20);
  const edition = process.env.NEXT_PUBLIC_QURAN_AUDIO_EDITION || "ar.alafasy";
  useEffect(() => {
    if (!initialAyah) return;
    revealAyah(initialAyah);
    // The Arabic font changes line heights when it arrives. Settle once more,
    // unless the reader has already moved.
    let moved = false;
    const stop = () => {
      moved = true;
    };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    void document.fonts?.ready.then(() =>
      requestAnimationFrame(() => {
        if (!moved) revealAyah(initialAyah);
      }),
    );
    return () => {
      moved = true;
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [initialAyah]);
  const [position, setPosition] = useState(initialAyah || 1);
  // Measure only the visible reader page and save once scrolling settles.
  useEffect(() => {
    if (query) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const focalLine = window.innerHeight * 0.51;
      let nearest = page * 20 + 1;
      let distance = Infinity;
      for (const verse of shown) {
        if (!verse.ayah) continue;
        const node = document.getElementById("ayah-" + verse.ayah);
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        const offset = Math.max(
          0,
          rect.top - focalLine,
          focalLine - rect.bottom,
        );
        if (offset < distance) {
          distance = offset;
          nearest = verse.ayah;
        }
      }
      setPosition(nearest);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [page, query, surah.id, initialAyah]);
  useEffect(() => {
    if (!ready || query) return;
    const persist = () =>
      void save("history:" + surah.id, "history", {
        title:
          (locale === "en" ? surah.transliteration : surah.name) +
          " " +
          surah.id +
          ":" +
          position,
        url: "/quran/" + surah.slug + "/" + position,
        surah: surah.id,
        ayah: position,
        total: surah.total_verses,
      });
    // Guest history is local. Commit it synchronously so fast navigation
    // cannot cancel a just-reached verse. Coalesce remote writes.
    if (!signedIn) {
      persist();
      return;
    }
    const timer = window.setTimeout(persist, 420);
    return () => clearTimeout(timer);
  }, [ready, position, surah.id, locale, query, signedIn]);
  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );
  function returnToVerse(value: number) {
    setQuery("");
    setPage(Math.floor((value - 1) / 20));
    setPosition(value);
    requestAnimationFrame(() => revealAyah(value));
  }
  function jumpTo(verse: number) {
    if (verse < 1 || verse > surah.total_verses) return;
    if (playing) playAyah(verse, fullRef.current);
    else {
      if (activeRef.current !== null) {
        audio.current?.pause();
        audio.current = null;
        fullRef.current = false;
        setFullMode(false);
        setActive(null);
      }
      returnToVerse(verse);
    }
  }
  function setActive(value: number | null) {
    activeRef.current = value;
    setActiveAyah(value);
    if (value) {
      setQuery("");
      const targetPage = Math.floor((value - 1) / 20);
      setPage(targetPage);
      setTimeout(
        () =>
          revealAyah(
            value,
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          ),
        100,
      );
    }
  }
  function playAyah(ayah: number, continueFull = false) {
    if (ayah < 1 || ayah > surah.total_verses) return;
    fullRef.current = continueFull;
    setFullMode(continueFull);
    const player = audio.current || new Audio();
    audio.current = player;
    player.pause();
    player.src = `https://cdn.islamic.network/quran/audio/128/${encodeURIComponent(edition)}/${ayahOffset + ayah}.mp3`;
    player.preload = "auto";
    player.onplay = () => setPlaying(true);
    player.onpause = () => setPlaying(false);
    player.onerror = () => {
      setPlaying(false);
      toast.error(
        locale === "ur"
          ? "تلاوت چل نہیں سکی۔ دوبارہ کوشش کریں۔"
          : "Recitation could not be played. Please try again.",
      );
    };
    player.onended = () => {
      if (fullRef.current && ayah < surah.total_verses)
        playAyah(ayah + 1, true);
      else {
        setPlaying(false);
        setActive(null);
        fullRef.current = false;
        setFullMode(false);
      }
    };
    setActive(ayah);
    player.play().catch(() => {
      setPlaying(false);
      toast.error(
        locale === "ur" ? "آڈیو شروع نہیں ہو سکی۔" : "Audio could not start.",
      );
    });
  }
  function toggleFull() {
    const player = audio.current;
    if (fullRef.current && activeRef.current) {
      if (player && !player.paused) {
        player.pause();
        return;
      }
      player?.play().catch(() => {});
      return;
    }
    playAyah(query ? shown[0]?.ayah || position : position, true);
  }
  function stopOrResume() {
    const player = audio.current;
    if (!player) return playAyah(activeRef.current || position, fullMode);
    if (player.paused) player.play().catch(() => {});
    else player.pause();
  }
  return (
    <>
      <Link className="back-link" href={`/${locale}/quran`}>
        <ArrowLeft size={15} />
        {d.allSurahs}
      </Link>
      <div className="reader-heading">
        <p className="eyebrow">
          {d.quran} / {surah.id}
        </p>
        <h1 lang="ar" dir="rtl" translate="no">
          {surah.name}
        </h1>
        {locale === "en" && <h2>{surah.transliteration}</h2>}
        <p>
          {locale === "en" && (
            <>
              {surah.translation} <span>·</span>{" "}
            </>
          )}
          {surah.total_verses} {d.ayahs} <span>·</span>{" "}
          {locale === "en"
            ? surah.type === "meccan"
              ? "Meccan"
              : "Medinan"
            : locale === "ur"
              ? surah.type === "meccan"
                ? "مکی"
                : "مدنی"
              : surah.type === "meccan"
                ? "مكية"
                : "مدنية"}
        </p>
      </div>
      <div className="audio-dock recite-dock" data-playing={playing}>
        <div className="verse-position">
          <button
            type="button"
            disabled={position <= 1}
            onClick={() => jumpTo(position - 1)}
            aria-label={t("Previous ayah", "پچھلی آیت", "الآية السابقة")}
          >
            <ChevronLeft size={17} />
          </button>
          <Picker
            grid
            label={
              t("Go to ayah", "آیت پر جائیں", "انتقل إلى الآية") +
              " · " +
              (locale === "en" ? surah.transliteration : surah.name)
            }
            value={position}
            items={numbers(surah.total_verses, locale)}
            change={jumpTo}
          />
          <button
            type="button"
            disabled={position >= surah.total_verses}
            onClick={() => jumpTo(position + 1)}
            aria-label={t("Next ayah", "اگلی آیت", "الآية التالية")}
          >
            <ChevronRight size={17} />
          </button>
        </div>
        <Practice
          verses={verses}
          offset={ayahOffset}
          edition={edition}
          current={query ? shown[0]?.ayah || position : position}
          onOpen={() => audio.current?.pause()}
          onReturn={returnToVerse}
        />
        <button
          className="button primary"
          onClick={toggleFull}
          aria-label={
            fullMode && playing
              ? t("Pause", "روکیں", "إيقاف مؤقت")
              : t("Listen from here", "یہاں سے سنیں", "استمع من هنا")
          }
        >
          {fullMode && playing ? <Pause size={17} /> : <Play size={17} />}
          <span>
            {fullMode && playing
              ? t("Pause", "روکیں", "إيقاف مؤقت")
              : t("Listen from here", "یہاں سے سنیں", "استمع من هنا")}
          </span>
        </button>
        {activeAyah && !fullMode && (
          <button
            className="icon-button"
            aria-label={
              playing
                ? t("Pause ayah", "تلاوت روکیں", "إيقاف التلاوة")
                : t("Resume ayah", "تلاوت جاری رکھیں", "متابعة التلاوة")
            }
            onClick={stopOrResume}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
        )}
        <div className="verse-meter" aria-hidden>
          <i style={{ width: (100 * position) / surah.total_verses + "%" }} />
        </div>
        <span className="audio-status">
          <Volume2 size={14} />{" "}
          {activeAyah
            ? `${t("Ayah", "آیت", "الآية")} ${activeAyah} / ${surah.total_verses}`
            : t("Ayah by ayah", "آیت بہ آیت تلاوت", "تلاوة آية بآية")}{" "}
          ·{" "}
          {t(
            "Mishary Rashid Alafasy",
            "مشاری راشد العفاسی",
            "مشاري راشد العفاسي",
          )}
        </span>
      </div>
      <div className="reader-toolbar">
        <div className="input-wrap">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder={d.findVerse}
            aria-label={d.findVerse}
          />
        </div>
        <Choice
          value={prefs.translation}
          onChange={(v) =>
            setPrefs({ ...prefs, translation: v as "en" | "ur" })
          }
          label={d.translation}
          options={[
            {
              value: "en",
              label:
                locale === "en"
                  ? "English"
                  : locale === "ur"
                    ? "انگریزی"
                    : "الإنجليزية",
            },
            { value: "ur", label: "اردو" },
          ]}
        />
        <Sheet>
          <SheetTrigger className="button secondary" aria-label={d.settings}>
            <Settings2 size={17} />
            <span>{d.settings}</span>
          </SheetTrigger>
          <SheetContent
            className="reader-settings"
            side={locale === "en" ? "right" : "left"}
          >
            <SheetTitle>{d.settings}</SheetTitle>
            <label>
              {d.font}: {prefs.fontSize.toLocaleString(locale)}{" "}
              {locale === "ur" ? "پکسل" : "px"}
            </label>
            <Slider
              value={[prefs.fontSize]}
              min={24}
              max={64}
              step={2}
              onValueChange={([v]) => setPrefs({ ...prefs, fontSize: v })}
            />
            <label>
              {d.translationFont}:{" "}
              {prefs.translationSize.toLocaleString(locale)}{" "}
              {locale === "ur" ? "پکسل" : "px"}
            </label>
            <Slider
              value={[prefs.translationSize]}
              min={16}
              max={30}
              step={1}
              onValueChange={([v]) =>
                setPrefs({ ...prefs, translationSize: v })
              }
            />
            <label>{d.readingMode}</label>
            <Choice
              label={d.readingMode}
              value={prefs.readingMode}
              onChange={(v) => setPrefs({ ...prefs, readingMode: v as any })}
              options={[
                { value: "both", label: d.both },
                { value: "arabic", label: d.arabic },
                { value: "translation", label: d.onlyTranslation },
              ]}
            />
            <Link className="text-link" href={`/${locale}/settings`}>
              {d.save}
              <ArrowRight size={16} />
            </Link>
          </SheetContent>
        </Sheet>
      </div>
      <p className="reader-source">{d.quranSource}</p>
      <div className="reading-progress">
        <span>{d.progress}</span>
        <Progress
          value={Math.min(100, (position / surah.total_verses) * 100)}
        />
        <span>
          {position} / {surah.total_verses}
        </span>
      </div>
      <div className="reader-passages" key={page}>
        {shown.map((v) => (
          <SourceCard
            source={v}
            key={v.id}
            active={activeAyah === v.ayah}
            onPlay={() => playAyah(v.ayah || 1, false)}
          />
        ))}
      </div>
      {!shown.length && <p className="empty-state">{d.noResults}</p>}
      <div className="reader-pagination">
        <button
          className="button secondary"
          disabled={page === 0}
          onClick={() => {
            setPage(page - 1);
            window.scrollTo({
              top: 200,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          <ArrowLeft size={16} />
          {d.previous}
        </button>
        <span>
          {page + 1} / {pages || 1}
        </span>
        <button
          className="button secondary"
          disabled={page >= pages - 1}
          onClick={() => {
            setPage(page + 1);
            window.scrollTo({
              top: 200,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          {d.next}
          <ArrowRight size={16} />
        </button>
      </div>
      <div className="surah-navigation">
        {prev && (
          <Link href={`/${locale}/quran/${prev}`}>
            <ArrowLeft size={16} />
            {d.previous} {d.quran}
          </Link>
        )}
        {next && (
          <Link href={`/${locale}/quran/${next}`}>
            {d.next} {d.quran}
            <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </>
  );
}
