import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
} from "adhan";

export const methods = {
  Karachi: ["University of Islamic Sciences, Karachi", "جامعۃ العلوم الاسلامیہ، کراچی", "جامعة العلوم الإسلامية، كراتشي"],
  MuslimWorldLeague: ["Muslim World League", "رابطہ عالم اسلامی", "رابطة العالم الإسلامي"],
  UmmAlQura: ["Umm al-Qura, Makkah", "ام القریٰ، مکہ", "أم القرى، مكة"],
  Egyptian: ["Egyptian General Authority", "مصری محکمہ مساحت", "الهيئة المصرية العامة للمساحة"],
  NorthAmerica: ["ISNA, North America", "اسنا، شمالی امریکا", "إسنا، أمريكا الشمالية"],
  MoonsightingCommittee: ["Moonsighting Committee", "رویت ہلال کمیٹی", "لجنة رؤية الهلال"],
  Dubai: ["Dubai", "دبئی", "دبي"],
  Kuwait: ["Kuwait", "کویت", "الكويت"],
  Qatar: ["Qatar", "قطر", "قطر"],
  Singapore: ["Singapore", "سنگاپور", "سنغافورة"],
  Turkey: ["Diyanet, Türkiye", "دیانت، ترکی", "ديانت، تركيا"],
} as const;
export type Method = keyof typeof methods;
export type Place = {
  lat: number;
  lng: number;
  zone: string;
  name?: [string, string, string];
};
export type Setup = { place: Place; method: Method; hanafi: boolean };

export const cities: Place[] = (
  [
    ["Karachi", "کراچی", "كراتشي", 24.8607, 67.0011, "Asia/Karachi"],
    ["Lahore", "لاہور", "لاهور", 31.5204, 74.3587, "Asia/Karachi"],
    ["Islamabad", "اسلام آباد", "إسلام آباد", 33.6844, 73.0479, "Asia/Karachi"],
    ["Peshawar", "پشاور", "بيشاور", 34.0151, 71.5249, "Asia/Karachi"],
    ["Quetta", "کوئٹہ", "كويتا", 30.1798, 66.975, "Asia/Karachi"],
    ["Makkah", "مکہ مکرمہ", "مكة المكرمة", 21.4225, 39.8262, "Asia/Riyadh"],
    ["Madinah", "مدینہ منورہ", "المدينة المنورة", 24.4686, 39.6142, "Asia/Riyadh"],
    ["Dubai", "دبئی", "دبي", 25.2048, 55.2708, "Asia/Dubai"],
    ["Delhi", "دہلی", "دلهي", 28.6139, 77.209, "Asia/Kolkata"],
    ["Dhaka", "ڈھاکا", "دكا", 23.8103, 90.4125, "Asia/Dhaka"],
    ["Istanbul", "استنبول", "إسطنبول", 41.0082, 28.9784, "Europe/Istanbul"],
    ["Cairo", "قاہرہ", "القاهرة", 30.0444, 31.2357, "Africa/Cairo"],
    ["Jakarta", "جکارتہ", "جاكرتا", -6.2088, 106.8456, "Asia/Jakarta"],
    ["London", "لندن", "لندن", 51.5074, -0.1278, "Europe/London"],
    ["New York", "نیویارک", "نيويورك", 40.7128, -74.006, "America/New_York"],
    ["Toronto", "ٹورنٹو", "تورونتو", 43.6532, -79.3832, "America/Toronto"],
  ] as const
).map(([en, ur, ar, lat, lng, zone]) => ({ lat, lng, zone, name: [en, ur, ar] }));

/** A sensible first choice for the region. The reader can change both. */
export function defaultsFor(zone: string): Pick<Setup, "method" | "hanafi"> {
  if (/Karachi|Kabul|Kolkata|Calcutta|Dhaka/.test(zone)) return { method: "Karachi", hanafi: true };
  if (/Istanbul/.test(zone)) return { method: "Turkey", hanafi: false };
  if (/Riyadh/.test(zone)) return { method: "UmmAlQura", hanafi: false };
  if (/Dubai/.test(zone)) return { method: "Dubai", hanafi: false };
  if (/Qatar/.test(zone)) return { method: "Qatar", hanafi: false };
  if (/Kuwait/.test(zone)) return { method: "Kuwait", hanafi: false };
  if (/Cairo/.test(zone)) return { method: "Egyptian", hanafi: false };
  if (/Singapore|Kuala_Lumpur|Jakarta/.test(zone)) return { method: "Singapore", hanafi: false };
  if (/^America\/|^US\//.test(zone)) return { method: "NorthAmerica", hanafi: false };
  return { method: "MuslimWorldLeague", hanafi: false };
}

export const order = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export type Prayer = (typeof order)[number];
/** Calendar day at the chosen place, not on the reader's device. */
function dayAt(now: Date, zone: string, offset = 0) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: zone })
    .format(now)
    .split("-")
    .map(Number);
  return new Date(y, m - 1, d + offset, 12);
}
export function schedule({ place, method, hanafi }: Setup, now = new Date()) {
  const at = new Coordinates(place.lat, place.lng);
  const rules = CalculationMethod[method]();
  rules.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  rules.highLatitudeRule = HighLatitudeRule.recommended(at);
  const day = new PrayerTimes(at, dayAt(now, place.zone), rules),
    tomorrow = new PrayerTimes(at, dayAt(now, place.zone, 1), rules);
  const times = order.map((id) => ({ id, time: day[id] }));
  const next = times.find((x) => x.id !== "sunrise" && x.time > now) || {
    id: "fajr" as const,
    time: tomorrow.fajr,
  };
  return { times, next };
}
export const qibla = (place: Place) => Qibla(new Coordinates(place.lat, place.lng));

const KEY = "quranexa:prayer:v1";
export function loadSetup(): Setup | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null") as Setup | null;
    if (
      s &&
      Math.abs(s.place?.lat) <= 90 &&
      Math.abs(s.place?.lng) <= 180 &&
      typeof s.place.zone === "string" &&
      s.method in methods
    )
      return s;
  } catch {}
  return null;
}
export function saveSetup(s: Setup) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
