"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  RefreshCw,
  LogOut,
  MessagesSquare,
  UsersRound,
  Library,
  LayoutGrid,
  History,
  ShieldCheck,
} from "lucide-react";
import { useQ } from "./context";
import { toast } from "sonner";

const tabs = [
  ["overview", "Overview", LayoutGrid],
  ["feedback", "AI feedback", MessagesSquare],
  ["corrections", "Source review", BookOpenCheck],
  ["readers", "Reader accounts", UsersRound],
  ["users", "Earlier accounts", History],
  ["library", "Library", Library],
  ["activity", "Activity", History],
] as const;
type Section = (typeof tabs)[number][0];
type RecordItem = {
  id: string;
  status?: string;
  created?: string | number;
  name?: string;
  email?: string;
  last?: string;
  verified?: boolean;
  disabled?: boolean;
  action?: string;
  at?: number;
  actor?: string;
  item?: string;
  owner?: string;
  note?: string;
  reviewedBy?: string;
  data?: {
    answer?: string;
    reason?: string;
    details?: string;
    type?: string;
    sources?: string[];
    sourceId?: string;
    correction?: string;
    evidence?: string;
  };
};
type View = {
  actor: string;
  items?: RecordItem[];
  cursor?: string;
  auth?: boolean;
  firestore?: boolean;
  rtdb?: boolean;
  reports?: number;
  pending?: number;
  editions?: number;
  collections?: { name: string; books: number }[];
};
const format = (value?: number | string) =>
  value ? new Date(value).toLocaleString() : "—";
const urdu: Record<string, string> = {
  Overview: "جائزہ",
  "AI feedback": "جوابات پر رائے",
  "Source review": "ماخذ کا جائزہ",
  "Reader accounts": "قارئین کے کھاتے",
  "Earlier accounts": "پرانے کھاتے",
  Library: "کتب خانہ",
  Activity: "سرگرمی",
  "Quran -EXA · Administration": "قرآن ایکسا · انتظامیہ",
  "Checking access…": "رسائی کی جانچ ہو رہی ہے…",
  "Setup required": "ترتیب درکار ہے",
  "Verify your identity": "اپنی شناخت کی تصدیق کریں",
  "Sign in with Auronix": "اورونکس کے ذریعے داخل ہوں",
  "Commerce administrator authentication needs server configuration.":
    "منتظم کے داخلے کے لیے سرور کی ترتیب درکار ہے۔",
  "Security code": "حفاظتی رمز",
  "Commerce email": "کامرس کی ای میل",
  Password: "پاس ورڈ",
  Verify: "تصدیق کریں",
  Continue: "جاری رکھیں",
  "Back to sign in": "داخلے پر واپس جائیں",
  Administration: "انتظامیہ",
  "Sign out": "باہر نکلیں",
  Refresh: "تازہ کریں",
  "Loading records…": "ریکارڈ حاصل کیے جا رہے ہیں…",
  "Open reports": "زیر غور شکایات",
  "Pending corrections": "زیر التوا اصلاحات",
  "Counts reflect the latest 30 entries in each queue.":
    "ہر فہرست کی تازہ ترین تیس اندراجات شمار کی گئی ہیں۔",
  Connections: "روابط",
  "Earlier reader directory": "قارئین کی سابقہ فہرست",
  "Realtime Database": "ریئل ٹائم ڈیٹابیس",
  "Optional Firestore audit copy": "فائر اسٹور میں جانچ کی اختیاری نقل",
  Connected: "منسلک",
  Unavailable: "دستیاب نہیں",
  "Google sign-in and branding": "گوگل کے ذریعے داخلہ اور شناخت",
  "Download logo": "لوگو حاصل کریں",
  "Google branding": "گوگل پر شناخت",
  "Firebase sign-in": "فائر بیس میں داخلہ",
  "Recent activity": "حالیہ سرگرمی",
  "Propose a correction": "اصلاح تجویز کریں",
  "Suggested correction": "مجوزہ اصلاح",
  "Source ID": "ماخذ کا شناختی نمبر",
  "Evidence URL": "ثبوت کا ربط",
  "Submit for review": "جائزے کے لیے بھیجیں",
  "Manage accounts in Firebase": "فائر بیس میں کھاتوں کا انتظام",
  "Filter loaded records": "موجودہ ریکارڈ چھانٹیں",
  "Filter this page": "اس صفحے پر تلاش کریں",
  "No matching records.": "کوئی ریکارڈ نہیں ملا۔",
  Disabled: "غیر فعال",
  Verified: "تصدیق شدہ",
  Unverified: "غیر مصدقہ",
  Joined: "شمولیت",
  "Last sign-in": "آخری داخلہ",
  "View evidence ↗": "ثبوت دیکھیں ↗",
  "Review note": "جائزے کا نوٹ",
  Status: "کیفیت",
  "Save decision": "فیصلہ محفوظ کریں",
  Previous: "پچھلا",
  "Next page": "اگلا صفحہ",
  investigating: "زیر تحقیق",
  resolved: "حل شدہ",
  new: "نیا",
  reviewed: "جائزہ مکمل",
  rejected: "مسترد",
  pending: "زیر التوا",
  report: "شکایت",
  helpful: "مفید",
  citation: "حوالہ",
  explanation: "وضاحت",
  translation: "ترجمہ",
  other: "دیگر",
  "This service is unavailable. Check its Firebase configuration and try again.":
    "خدمت دستیاب نہیں۔ فائر بیس کی ترتیبات دیکھ کر دوبارہ کوشش کریں۔",
  "Could not end this session. Retry sign out.":
    "نشست ختم نہیں ہوئی۔ دوبارہ کوشش کریں۔",
  "Too many attempts. Try again later.":
    "بہت زیادہ کوششیں ہو چکی ہیں۔ بعد میں کوشش کریں۔",
  "Access denied. Check your Commerce administrator account or code.":
    "رسائی نہیں ملی۔ منتظم کا کھاتا یا حفاظتی رمز دیکھیں۔",
  "Connection interrupted. Please retry.":
    "رابطہ منقطع ہو گیا۔ دوبارہ کوشش کریں۔",
  "A different administrator must review a pending proposal. Check the current status.":
    "زیر التوا تجویز کا جائزہ کوئی دوسرا منتظم لے گا۔ موجودہ کیفیت دیکھیں۔",
  "Check the source ID, evidence URL and fields. Nothing was saved.":
    "ماخذ، ثبوت کا ربط اور معلومات جانچیں۔ کچھ محفوظ نہیں ہوا۔",
  Saved: "محفوظ ہو گیا",
  "The change was saved, but the activity log was unavailable.":
    "تبدیلی محفوظ ہو گئی۔ سرگرمی کا ریکارڈ دستیاب نہیں تھا۔",
  "Check the queue before retrying.": "دوبارہ کوشش سے پہلے فہرست دیکھیں۔",
  "Use Quran -EXA as the app name. Google reviews branding before displaying the name and logo. The account chooser is managed by Google.":
    "ایپ کا نام قرآن ایکسا رکھیں۔ نام اور لوگو دکھانے سے پہلے گوگل ان کا جائزہ لیتا ہے۔ کھاتا منتخب کرنے کا صفحہ گوگل کے اختیار میں ہے۔",
  "A second administrator must review. Reviews never modify published scripture.":
    "دوسرے منتظم کا جائزہ ضروری ہے۔ اس سے شائع شدہ اصل متن تبدیل نہیں ہوتا۔",
  "Readers who have synced with Quran -EXA. Details reflect the last successful sync.":
    "قرآن ایکسا سے منسلک قارئین کی تفصیل آخری کامیاب ہم آہنگی کے مطابق ہے۔",
};
export function Admin() {
  const { locale } = useQ();
  const tr = (key = "") =>
    locale === "ur" && Object.hasOwn(urdu, key) ? urdu[key] : key;
  const [section, setSection] = useState<Section>("overview"),
    [state, setState] = useState<
      "loading" | "login" | "verify" | "ready" | "setup"
    >("loading"),
    [model, setModel] = useState<View | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [stack, setStack] = useState<string[]>([""]);
  const version = useRef(0);
  async function load(tab: Section = "overview", pages = [""]) {
    const id = ++version.current;
    setBusy(true);
    setError("");
    setSection(tab);
    setModel(null);
    setQuery("");
    setStack(pages);
    try {
      const r = await fetch(
        "/api/admin?" +
          new URLSearchParams({ section: tab, cursor: pages.at(-1) || "" }),
        { cache: "no-store" },
      );
      const data = await r.json();
      if (version.current !== id) return;
      if (r.status === 401) {
        setState("login");
        return;
      }
      if (data.setup) {
        setState("setup");
        return;
      }
      if (!r.ok) throw Error();
      setModel(data);
      setState("ready");
    } catch {
      if (id === version.current) {
        setError(
          tr(
            "This service is unavailable. Check its Firebase configuration and try again.",
          ),
        );
        setState("ready");
      }
    } finally {
      if (id === version.current) setBusy(false);
    }
  }
  useEffect(() => {
    void load();
    return () => {
      version.current++;
    };
  }, []);
  async function session(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    const body = e
      ? Object.fromEntries(new FormData(e.currentTarget))
      : undefined;
    if (!e) {
      version.current++;
      setModel(null);
    }
    try {
      const r = await fetch("/api/admin/session", {
        method: e ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        setError(
          !e
            ? tr("Could not end this session. Retry sign out.")
            : r.status === 429
              ? tr("Too many attempts. Try again later.")
              : tr(
                  "Access denied. Check your Commerce administrator account or code.",
                ),
        );
        return;
      }
      if (!e) {
        setState("login");
        return;
      }
      if ((await r.json()).verify) {
        setState("verify");
        return;
      }
      await load();
    } catch {
      setError(tr("Connection interrupted. Please retry."));
    } finally {
      setBusy(false);
    }
  }
  async function apply(e: FormEvent<HTMLFormElement>, id?: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      const r = await fetch("/api/admin", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { ...fields, kind: section, id } : fields),
      });
      if (r.status === 401) {
        setModel(null);
        setState("login");
        return;
      }
      if (!r.ok) {
        toast.error(
          r.status === 409
            ? tr(
                "A different administrator must review a pending proposal. Check the current status.",
              )
            : tr(
                "Check the source ID, evidence URL and fields. Nothing was saved.",
              ),
        );
        return;
      }
      form.reset();
      toast.success(tr("Saved"));
      if (!(await r.json()).audited)
        toast.warning(
          tr("The change was saved, but the activity log was unavailable."),
        );
      await load(section);
    } catch {
      toast.error(tr("Check the queue before retrying."));
    } finally {
      setBusy(false);
    }
  }
  if (state !== "ready")
    return (
      <section className="staff-gate">
        <span className="seal" />
        <p className="eyebrow">{tr("Quran -EXA · Administration")}</p>
        <h1>
          {state === "loading"
            ? tr("Checking access…")
            : state === "setup"
              ? tr("Setup required")
              : state === "verify"
                ? tr("Verify your identity")
                : tr("Sign in with Auronix")}
        </h1>
        {state === "setup" ? (
          <p>
            {tr(
              "Commerce administrator authentication needs server configuration.",
            )}
          </p>
        ) : state === "loading" ? null : (
          <form key={state} onSubmit={session}>
            {state === "verify" ? (
              <label>
                {tr("Security code")}
                <input
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  required
                />
              </label>
            ) : (
              <>
                <label>
                  {tr("Commerce email")}
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                  />
                </label>
                <label>
                  {tr("Password")}
                  <input
                    type="password"
                    autoComplete="current-password"
                    name="password"
                    required
                  />
                </label>
              </>
            )}
            <button className="button" disabled={busy}>
              {state === "verify" ? tr("Verify") : tr("Continue")}{" "}
              <ArrowRight size={16} />
            </button>
            {state === "verify" && (
              <button type="button" onClick={() => setState("login")}>
                {tr("Back to sign in")}
              </button>
            )}
          </form>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    );
  const rows = (model?.items || []).filter(
    (row) =>
      !query || JSON.stringify(row).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="staff">
      <aside>
        <p className="eyebrow">
          <ShieldCheck size={18} /> {tr("Administration")}
        </p>
        <nav>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              aria-pressed={id === section}
              onClick={() => load(id)}
            >
              <Icon size={17} />
              {tr(label)}
            </button>
          ))}
        </nav>
        <button onClick={() => session()}>
          <LogOut size={17} /> {tr("Sign out")}
        </button>
      </aside>
      <section aria-busy={busy}>
        <div className="staff-line">
          <h1>{tr(tabs.find((t) => t[0] === section)?.[1])}</h1>
          <button
            onClick={() => load(section, stack)}
            disabled={busy}
            aria-label={tr("Refresh")}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {busy && !model && <p>{tr("Loading records…")}</p>}
        {model && (
          <>
            {section === "overview" && (
              <>
                <div className="staff-stats">
                  <article>
                    <strong>{model.reports ?? "—"}</strong>
                    {tr("Open reports")}
                  </article>
                  <article>
                    <strong>{model.pending ?? "—"}</strong>
                    {tr("Pending corrections")}
                  </article>
                </div>
                <small>
                  {tr("Counts reflect the latest 30 entries in each queue.")}
                </small>
                <h2>{tr("Connections")}</h2>
                {[
                  [tr("Earlier reader directory"), model.auth],
                  [tr("Realtime Database"), model.rtdb],
                  [tr("Optional Firestore audit copy"), model.firestore],
                ].map(([name, ok]) => (
                  <div key={String(name)} className="staff-line">
                    <span>{tr(String(name))}</span>
                    <b>{ok ? tr("Connected") : tr("Unavailable")}</b>
                  </div>
                ))}
                <details>
                  <summary>{tr("Google sign-in and branding")}</summary>
                  <p>
                    {tr(
                      "Use Quran -EXA as the app name. Google reviews branding before displaying the name and logo. The account chooser is managed by Google.",
                    )}
                  </p>
                  <div className="staff-links">
                    <a href="/brand/google-logo.png" download="Quran-EXA.png">
                      {tr("Download logo")}
                    </a>
                    <a
                      href="https://console.cloud.google.com/auth/branding?project=quran-exa-auronix"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {tr("Google branding")}
                    </a>
                    <a
                      href="https://console.firebase.google.com/project/quran-exa-auronix/authentication/providers"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {tr("Firebase sign-in")}
                    </a>
                  </div>
                </details>
                <h2>{tr("Recent activity")}</h2>
              </>
            )}
            {section === "library" && (
              <>
                <p>
                  {locale === "ur"
                    ? "۱۱۴ سورتیں · ۶۲۳۶ آیات · تفاسیر کی تعداد "
                    : "114 Surahs · 6,236 verses · "}
                  {model.editions}
                  {locale !== "ur" && " Tafsir editions"}
                </p>
                {model.collections?.map((c) => (
                  <article key={c.name}>
                    {c.name} · {c.books} {locale === "ur" ? "کتابیں" : "books"}
                  </article>
                ))}
                <button className="button" onClick={() => load("corrections")}>
                  {tr("Propose a correction")}
                </button>
              </>
            )}
            {section === "corrections" && (
              <details>
                <summary>{tr("Propose a correction")}</summary>
                <p>
                  {tr(
                    "A second administrator must review. Reviews never modify published scripture.",
                  )}
                </p>
                <form onSubmit={(e) => apply(e)}>
                  <label>
                    {tr("Source ID")}
                    <input name="sourceId" required placeholder="quran:2:45" />
                  </label>
                  <label>
                    {tr("Suggested correction")}
                    <textarea
                      required
                      name="correction"
                      minLength={5}
                      maxLength={6000}
                    />
                  </label>
                  <label>
                    {tr("Evidence URL")}
                    <input
                      required
                      name="evidence"
                      type="url"
                      pattern="https://.*"
                    />
                  </label>
                  <button className="button" disabled={busy}>
                    {tr("Submit for review")}
                  </button>
                </form>
              </details>
            )}
            {section === "readers" && (
              <>
                <p>
                  {tr(
                    "Readers who have synced with Quran -EXA. Details reflect the last successful sync.",
                  )}
                </p>
                <div className="staff-links">
                  <a
                    href="https://console.firebase.google.com/project/quran-exa-auronix/authentication/users"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {tr("Manage accounts in Firebase")}
                  </a>
                </div>
              </>
            )}
            {section !== "library" && section !== "overview" && (
              <input
                aria-label={tr("Filter loaded records")}
                placeholder={tr("Filter this page")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {model.items && !rows.length && (
              <p className="staff-empty">{tr("No matching records.")}</p>
            )}
            {rows.map((r) => (
              <article key={r.id}>
                {section === "users" || section === "readers" ? (
                  <>
                    <strong>{r.name || r.email || r.id}</strong>
                    <p>
                      {r.email} ·{" "}
                      {r.disabled
                        ? tr("Disabled")
                        : r.verified
                          ? tr("Verified")
                          : tr("Unverified")}
                    </p>
                    <small>
                      {tr("Joined")} {format(r.created)} · {tr("Last sign-in")}{" "}
                      {format(r.last)}
                    </small>
                  </>
                ) : r.data ? (
                  <>
                    <strong>
                      {r.data.sourceId || tr(r.data.reason || r.data.type)} ·{" "}
                      {tr(r.status)}
                    </strong>
                    <p>{r.data.details}</p>
                    <p>{r.data.correction || r.data.answer}</p>
                    <small>
                      {r.data.sources?.join(" · ")} {format(r.created)}
                    </small>
                    {r.data.evidence?.startsWith("https://") && (
                      <p>
                        <a
                          href={r.data.evidence}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {tr("View evidence ↗")}
                        </a>
                      </p>
                    )}
                    {r.note && <p>{r.note}</p>}
                    {(section === "feedback" ||
                      (r.status === "pending" && r.owner !== model.actor)) && (
                      <form onSubmit={(e) => apply(e, r.id)}>
                        <label>
                          {tr("Review note")}
                          <input name="note" maxLength={1000} />
                        </label>
                        <label>
                          {tr("Status")}
                          <select name="status">
                            {(section === "feedback"
                              ? ["investigating", "resolved", "new"]
                              : ["reviewed", "rejected"]
                            )
                              .filter((x) => x !== r.status)
                              .map((s) => (
                                <option key={s} value={s}>
                                  {tr(s)}
                                </option>
                              ))}
                          </select>
                        </label>
                        <button className="button" disabled={busy}>
                          {tr("Save decision")}
                        </button>
                      </form>
                    )}
                  </>
                ) : (
                  <>
                    <strong>{r.action}</strong>
                    <p>{r.item}</p>
                    <small>
                      {format(r.at)} · {r.actor}
                    </small>
                  </>
                )}
              </article>
            ))}
            <div className="staff-line">
              {stack.length > 1 && (
                <button onClick={() => load(section, stack.slice(0, -1))}>
                  {tr("Previous")}
                </button>
              )}
              {model.cursor && (
                <button
                  onClick={() => load(section, [...stack, model.cursor!])}
                >
                  {tr("Next page")} <ArrowRight size={14} />
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
