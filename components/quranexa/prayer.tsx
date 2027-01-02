"use client";
import { useEffect, useMemo, useState } from "react";
import { Compass, LocateFixed, MapPin } from "lucide-react";
import {
  cities,
  defaultsFor,
  loadSetup,
  methods,
  qibla,
  saveSetup,
  schedule,
  type Method,
  type Prayer,
  type Setup,
} from "@/lib/quranexa/prayer";
import { useQ } from "./context";
import { useWords } from "./journey";
import { Choice, PageHead } from "./controls";

export function usePrayerNames() {
  const t = useWords();
  return {
    fajr: t("Fajr", "فجر", "الفجر"),
    sunrise: t("Sunrise", "طلوع آفتاب", "الشروق"),
    dhuhr: t("Dhuhr", "ظہر", "الظهر"),
    asr: t("Asr", "عصر", "العصر"),
    maghrib: t("Maghrib", "مغرب", "المغرب"),
    isha: t("Isha", "عشاء", "العشاء"),
  } satisfies Record<Prayer, string>;
}
export function useNow(every = 1000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
export function useCountdown() {
  const { locale } = useQ();
  return (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000)),
      two = (n: number) => n.toLocaleString(locale, { minimumIntegerDigits: 2 });
    return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60].map(two).join(":");
  };
}

export function PrayerPage() {
  const { locale, d } = useQ(),
    t = useWords(),
    names = usePrayerNames(),
    countdown = useCountdown(),
    now = useNow();
  const [setup, setSetup] = useState<Setup | null>(null),
    [problem, setProblem] = useState(""),
    [finding, setFinding] = useState(false);
  const lang = locale === "en" ? 0 : locale === "ur" ? 1 : 2;
  useEffect(() => {
    const saved = loadSetup();
    if (saved) return setSetup(saved);
    // Start from a city in the device's time zone. No location is read yet.
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const city = cities.find((c) => c.zone === zone) || cities[5];
    setSetup({ place: city, ...defaultsFor(city.zone) });
  }, []);
  function change(next: Setup) {
    setSetup(next);
    saveSetup(next);
  }
  function locate() {
    if (!navigator.geolocation) return setProblem(d.tryAgain);
    setFinding(true);
    setProblem("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        change({
          // About one kilometre is more than enough for prayer times.
          place: {
            lat: Math.round(coords.latitude * 100) / 100,
            lng: Math.round(coords.longitude * 100) / 100,
            zone,
          },
          ...defaultsFor(zone),
        });
      },
      () => {
        setFinding(false);
        setProblem(
          t(
            "Your location wasn’t shared. Choose a city below instead.",
            "مقام نہیں مل سکا۔ نیچے سے شہر منتخب کریں۔",
            "لم تتم مشاركة موقعك. اختر مدينة من الأسفل.",
          ),
        );
      },
      { timeout: 12000, maximumAge: 600000 },
    );
  }
  const plan = useMemo(
    () => (setup && now ? schedule(setup, now) : null),
    [setup, now && Math.floor(now.getTime() / 15000)],
  );
  const clock = (date: Date) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-US" : locale, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: setup?.place.zone,
    }).format(date);
  const bearing = setup ? qibla(setup.place) : 0;
  const placeName =
    setup?.place.name?.[lang] || t("Your location", "آپ کا مقام", "موقعك");
  const inMakkah = setup?.place.name?.[0] === "Makkah";

  return (
    <>
      <PageHead
        title={t("Prayer times", "نماز کے اوقات", "مواقيت الصلاة")}
        description={t(
          "Times for today and the direction of the Kaaba, worked out on your device.",
          "آج کے اوقات اور کعبہ کی سمت، آپ کے آلے پر ہی معلوم کی جاتی ہے۔",
          "مواقيت اليوم واتجاه الكعبة، تُحسب على جهازك.",
        )}
      />
      {setup && plan && now && (
        <>
          <section className="salah">
            <div className="salah-next">
              <p>
                <MapPin size={15} />
                {placeName}
              </p>
              <h2>{names[plan.next.id]}</h2>
              <b dir="ltr">{countdown(plan.next.time.getTime() - now.getTime())}</b>
              <span>
                {t("at", "وقت", "الساعة")} <bdi dir="ltr">{clock(plan.next.time)}</bdi>
              </span>
              <small>
                {new Intl.DateTimeFormat(
                  (locale === "en" ? "en" : locale) + "-u-ca-islamic-umalqura",
                  { day: "numeric", month: "long", year: "numeric", timeZone: setup.place.zone },
                ).format(now)}
              </small>
            </div>
            <SunArc times={plan.times} now={now} names={names} next={plan.next.id} />
          </section>
          <ol className="salah-list">
            {plan.times.map(({ id, time }) => (
              <li
                key={id}
                data-state={
                  id === plan.next.id && plan.next.time.getTime() === time.getTime()
                    ? "next"
                    : time < now
                      ? "past"
                      : "later"
                }
              >
                <span>{names[id]}</span>
                <b>
                  <bdi dir="ltr">{clock(time)}</bdi>
                </b>
              </li>
            ))}
          </ol>
          <section className="salah-lower">
            <div className="qibla-panel">
              <h2>{t("Qibla", "قبلہ", "القبلة")}</h2>
              {inMakkah ? (
                <p>
                  {t(
                    "In Makkah the direction depends on where you stand. Face the Kaaba itself.",
                    "مکہ میں سمت آپ کی جگہ پر منحصر ہے۔ خود کعبہ کی طرف رخ کریں۔",
                    "في مكة يعتمد الاتجاه على مكان وقوفك. توجه إلى الكعبة نفسها.",
                  )}
                </p>
              ) : (
                <QiblaCompass bearing={bearing} />
              )}
            </div>
            <div className="salah-settings">
              <h2>{t("Location and method", "مقام اور طریقہ", "الموقع والطريقة")}</h2>
              <button type="button" className="button primary" onClick={locate} disabled={finding}>
                <LocateFixed size={17} />
                {finding
                  ? d.loading
                  : t("Use my location", "میرا مقام استعمال کریں", "استخدم موقعي")}
              </button>
              {problem && <p role="alert">{problem}</p>}
              <label>
                {t("City", "شہر", "المدينة")}
                <Choice
                  label={t("City", "شہر", "المدينة")}
                  value={setup.place.name?.[0] || "here"}
                  onChange={(v) => {
                    const city = cities.find((c) => c.name![0] === v);
                    if (city) change({ place: city, ...defaultsFor(city.zone) });
                  }}
                  options={[
                    ...(setup.place.name ? [] : [{ value: "here", label: placeName }]),
                    ...cities.map((c) => ({ value: c.name![0], label: c.name![lang] })),
                  ]}
                />
              </label>
              <label>
                {t("Calculation", "حساب کا طریقہ", "طريقة الحساب")}
                <Choice
                  label={t("Calculation", "حساب کا طریقہ", "طريقة الحساب")}
                  value={setup.method}
                  onChange={(v) => change({ ...setup, method: v as Method })}
                  options={Object.entries(methods).map(([value, label]) => ({
                    value,
                    label: label[lang],
                  }))}
                />
              </label>
              <label>
                {t("Asr", "عصر", "العصر")}
                <Choice
                  label={t("Asr", "عصر", "العصر")}
                  value={setup.hanafi ? "hanafi" : "standard"}
                  onChange={(v) => change({ ...setup, hanafi: v === "hanafi" })}
                  options={[
                    { value: "hanafi", label: t("Hanafi", "حنفی", "حنفي") },
                    {
                      value: "standard",
                      label: t("Shafi’i, Maliki, Hanbali", "شافعی، مالکی، حنبلی", "شافعي، مالكي، حنبلي"),
                    },
                  ]}
                />
              </label>
              <p className="salah-note">
                {t(
                  "Calculated times can differ from your mosque by a few minutes. Follow your local mosque when they do. Your location stays on this device.",
                  "حساب شدہ اوقات آپ کی مسجد سے چند منٹ مختلف ہو سکتے ہیں۔ ایسی صورت میں مقامی مسجد کی پیروی کریں۔ آپ کا مقام اسی آلے پر رہتا ہے۔",
                  "قد تختلف المواقيت المحسوبة عن مسجدك ببضع دقائق، فاتبع مسجدك المحلي حينها. يبقى موقعك على هذا الجهاز.",
                )}
              </p>
            </div>
          </section>
        </>
      )}
    </>
  );
}

function SunArc({
  times,
  now,
  names,
  next,
}: {
  times: { id: Prayer; time: Date }[];
  now: Date;
  names: Record<Prayer, string>;
  next: Prayer;
}) {
  const at = (id: Prayer) => times.find((x) => x.id === id)!.time.getTime();
  const rise = at("sunrise"),
    set = at("maghrib"),
    day = set - rise;
  // The horizon is crossed at sunrise and maghrib; the top is midday.
  const spot = (time: number) => {
    const a = Math.PI * (1 - (time - rise) / day);
    return { x: 300 + Math.cos(a) * 205, y: 196 - Math.sin(a) * 148 };
  };
  const from = at("fajr") - 1800000,
    to = at("isha") + 1800000;
  const curve = Array.from({ length: 90 }, (_, i) => spot(from + ((to - from) * i) / 89));
  const line = curve.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join("");
  const time = now.getTime(),
    sun = time > from && time < to ? spot(time) : null;
  const up = time > rise && time < set;
  return (
    <svg className="sun-arc" viewBox="0 0 600 300" aria-hidden data-up={up}>
      <defs>
        <radialGradient id="sun-glow">
          <stop stopColor="#ffdf95" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffdf95" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="arc-line" x1="0" x2="1">
          <stop stopColor="#7fc5b0" />
          <stop offset=".5" stopColor="#ffdf95" />
          <stop offset="1" stopColor="#d08a5c" />
        </linearGradient>
      </defs>
      <path d="M30 196H570" stroke="#ffffff2e" />
      <path d={line} fill="none" stroke="url(#arc-line)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
      {sun && (
        <g style={{ transform: `translate(${sun.x}px,${sun.y}px)` }} className="sun">
          <circle r="46" fill="url(#sun-glow)" opacity={up ? 1 : 0.35} />
          <circle r="11" fill={up ? "#ffe8b0" : "#b9d6cd"} />
        </g>
      )}
      {times.map(({ id, time }) => {
        const p = spot(time.getTime());
        const below = id === "fajr" || id === "isha";
        return (
          <g key={id} data-next={id === next} data-id={id}>
            <circle cx={p.x} cy={p.y} r={id === next ? 6 : 4} />
            <text
              x={p.x + ({ sunrise: -14, fajr: -14, maghrib: 14, isha: 14, asr: 14 }[id as string] || 0)}
              y={p.y + (below ? 8 : id === "sunrise" || id === "maghrib" ? 24 : id === "asr" ? -6 : -16)}
              textAnchor={id === "sunrise" || id === "fajr" ? "end" : id === "dhuhr" ? "middle" : "start"}
            >
              {names[id]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

type Orientation = DeviceOrientationEvent & { webkitCompassHeading?: number };
function QiblaCompass({ bearing }: { bearing: number }) {
  const { locale } = useQ(),
    t = useWords();
  const [heading, setHeading] = useState<number | null>(null),
    [tilt, setTilt] = useState({ x: 0, y: 0 }),
    [live, setLive] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!live) return;
    let got = false;
    const read = (e: Event) => {
      const o = e as Orientation;
      const value =
        typeof o.webkitCompassHeading === "number"
          ? o.webkitCompassHeading
          : o.absolute && o.alpha !== null
            ? 360 - o.alpha
            : null;
      if (value === null) return;
      got = true;
      const screenTurn = screen.orientation?.angle || 0;
      setHeading((old) => {
        const next = (value + screenTurn) % 360;
        if (old === null) return next;
        // Turn the short way round.
        return old + ((((next - old) % 360) + 540) % 360) - 180;
      });
      setTilt({
        x: Math.max(-28, Math.min(28, o.beta || 0)),
        y: Math.max(-28, Math.min(28, o.gamma || 0)),
      });
    };
    addEventListener("deviceorientationabsolute", read);
    addEventListener("deviceorientation", read);
    const timer = setTimeout(() => {
      if (!got) {
        setFailed(true);
        setLive(false);
      }
    }, 2500);
    return () => {
      clearTimeout(timer);
      removeEventListener("deviceorientationabsolute", read);
      removeEventListener("deviceorientation", read);
    };
  }, [live]);
  async function begin() {
    setFailed(false);
    const ask = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission;
    try {
      if (ask && (await ask()) !== "granted") return setFailed(true);
      setLive(true);
    } catch {
      setFailed(true);
    }
  }
  const turn = heading === null ? 0 : -heading;
  const off = heading === null ? 180 : Math.abs(((((bearing - heading) % 360) + 540) % 360) - 180);
  const points = t("N E S W", "ش م ج غ", "ش ق ج غ").split(" ");
  return (
    <>
      <div className="qibla" data-facing={off < 5}>
        <div
          className="qibla-disc"
          style={
            live
              ? { transform: `rotateX(${(-tilt.x * 0.6).toFixed(1)}deg) rotateY(${(tilt.y * 0.6).toFixed(1)}deg)` }
              : undefined
          }
        >
          <svg viewBox="-155 -155 310 310" aria-hidden>
            <defs>
              <radialGradient id="dial">
                <stop stopColor="#15514a" />
                <stop offset="1" stopColor="#062b2c" />
              </radialGradient>
              <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#fff0bf" />
                <stop offset=".5" stopColor="#b9975a" />
                <stop offset="1" stopColor="#f0d79a" />
              </linearGradient>
            </defs>
            <circle r="152" fill="url(#dial)" stroke="url(#brass)" strokeWidth="6" />
            <g className="qibla-turn" style={{ transform: `rotate(${turn}deg)` }}>
              {Array.from({ length: 72 }, (_, i) => (
                <path
                  key={i}
                  d={i % 6 ? "M0 -140V-134" : "M0 -140V-126"}
                  transform={`rotate(${i * 5})`}
                  stroke={i % 18 ? "#e9d8a877" : "#ffe7ab"}
                  strokeWidth={i % 18 ? 1.2 : 2.4}
                />
              ))}
              {points.map((p, i) => (
                <text
                  key={p + i}
                  x={Math.sin((i * Math.PI) / 2) * 108}
                  y={-Math.cos((i * Math.PI) / 2) * 108}
                  fill={i ? "#cfe2d8" : "#ffdf95"}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {p}
                </text>
              ))}
              <g transform={`rotate(${bearing})`} className="qibla-needle">
                <path d="M0 -92L13 0 0 16 -13 0Z" fill="url(#brass)" />
                <path d="M0 -92L0 16 -13 0Z" fill="#7b602f" opacity=".45" />
                <g transform="translate(0 -112)">
                  <path d="M-12 -9L0 -14 12 -9V9L0 14 -12 9Z" fill="#0b0d0c" stroke="#e8c983" strokeWidth="1.2" />
                  <path d="M-12 -3L0 -8 12 -3" fill="none" stroke="#f1cf80" strokeWidth="2.6" />
                </g>
              </g>
            </g>
            <circle r="9" fill="url(#brass)" />
          </svg>
        </div>
      </div>
      <p className="qibla-text" role="status">
        <b>{Math.round(bearing).toLocaleString(locale)}°</b>{" "}
        {off < 5
          ? t("You are facing the Qibla", "آپ قبلہ رخ ہیں", "أنت متجه إلى القبلة")
          : t("clockwise from true north", "شمالِ حقیقی سے گھڑی وار", "مع عقارب الساعة من الشمال الحقيقي")}
      </p>
      {!live && (
        <button type="button" className="button secondary" onClick={begin}>
          <Compass size={17} />
          {t("Turn with my phone", "فون کے ساتھ گھمائیں", "أدره مع هاتفي")}
        </button>
      )}
      <small>
        {failed
          ? t(
              "No compass reading from this device. Use the angle with any compass.",
              "اس آلے سے قطب نما کی معلومات نہیں ملی۔ زاویہ کسی بھی قطب نما کے ساتھ استعمال کریں۔",
              "لا توجد قراءة بوصلة من هذا الجهاز. استخدم الزاوية مع أي بوصلة.",
            )
          : live
            ? t(
                "Keep the phone flat and away from metal. Move it in a figure of eight if the needle drifts.",
                "فون کو سیدھا رکھیں اور دھات سے دور رکھیں۔ سوئی ہلے تو فون کو آٹھ کے ہندسے کی طرح گھمائیں۔",
                "أبقِ الهاتف مستويًا وبعيدًا عن المعادن، وحركه على شكل رقم ثمانية إذا انحرفت الإبرة.",
              )
            : ""}
      </small>
    </>
  );
}
