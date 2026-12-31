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
export function Admin() {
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
          "This service is unavailable. Check its Firebase configuration and try again.",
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
            ? "Could not end this session. Retry sign out."
            : r.status === 429
              ? "Too many attempts. Try again later."
              : "Access denied. Check your Commerce administrator account or code.",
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
      setError("Connection interrupted. Please retry.");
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
            ? "A different administrator must review a pending proposal. Check the current status."
            : "Check the source ID, evidence URL and fields. Nothing was saved.",
        );
        return;
      }
      form.reset();
      toast.success("Saved");
      if (!(await r.json()).audited)
        toast.warning(
          "The change was saved, but the activity log was unavailable.",
        );
      await load(section);
    } catch {
      toast.error("Check the queue before retrying.");
    } finally {
      setBusy(false);
    }
  }
  if (state !== "ready")
    return (
      <section className="staff-gate">
        <span className="seal" />
        <p className="eyebrow">Quran -EXA · Administration</p>
        <h1>
          {state === "loading"
            ? "Checking access…"
            : state === "setup"
              ? "Setup required"
              : state === "verify"
                ? "Verify your identity"
                : "Sign in with Auronix"}
        </h1>
        {state === "setup" ? (
          <p>
            Commerce administrator authentication needs server configuration.
          </p>
        ) : state === "loading" ? null : (
          <form key={state} onSubmit={session}>
            {state === "verify" ? (
              <label>
                Security code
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
                  Commerce email
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                  />
                </label>
                <label>
                  Password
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
              {state === "verify" ? "Verify" : "Continue"}{" "}
              <ArrowRight size={16} />
            </button>
            {state === "verify" && (
              <button type="button" onClick={() => setState("login")}>
                Back to sign in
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
          <ShieldCheck size={18} /> Administration
        </p>
        <nav>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              aria-pressed={id === section}
              onClick={() => load(id)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>
        <button onClick={() => session()}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>
      <section aria-busy={busy}>
        <div className="staff-line">
          <h1>{tabs.find((t) => t[0] === section)?.[1]}</h1>
          <button
            onClick={() => load(section, stack)}
            disabled={busy}
            aria-label="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {busy && !model && <p>Loading records…</p>}
        {model && (
          <>
            {section === "overview" && (
              <>
                <div className="staff-stats">
                  <article>
                    <strong>{model.reports ?? "—"}</strong>Open reports
                  </article>
                  <article>
                    <strong>{model.pending ?? "—"}</strong>Pending corrections
                  </article>
                </div>
                <small>
                  Counts reflect the latest 30 entries in each queue.
                </small>
                <h2>Connections</h2>
                {[
                  ["Earlier reader directory", model.auth],
                  ["Realtime Database", model.rtdb],
                  ["Optional Firestore audit copy", model.firestore],
                ].map(([name, ok]) => (
                  <div key={String(name)} className="staff-line">
                    <span>{name}</span>
                    <b>{ok ? "Connected" : "Unavailable"}</b>
                  </div>
                ))}
                <details>
                  <summary>Google sign-in and branding</summary>
                  <p>
                    Use Quran -EXA as the app name. Google reviews branding
                    before displaying the name and logo. The account chooser is
                    managed by Google.
                  </p>
                  <div className="staff-links">
                    <a href="/brand/google-logo.png" download="Quran-EXA.png">
                      Download logo
                    </a>
                    <a
                      href="https://console.cloud.google.com/auth/branding?project=quran-exa-auronix"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Google branding
                    </a>
                    <a
                      href="https://console.firebase.google.com/project/quran-exa-auronix/authentication/providers"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Firebase sign-in
                    </a>
                  </div>
                </details>
                <h2>Recent activity</h2>
              </>
            )}
            {section === "library" && (
              <>
                <p>
                  114 Surahs · 6,236 verses · {model.editions} Tafsir editions
                </p>
                {model.collections?.map((c) => (
                  <article key={c.name}>
                    {c.name} · {c.books} books
                  </article>
                ))}
                <button className="button" onClick={() => load("corrections")}>
                  Propose a correction
                </button>
              </>
            )}
            {section === "corrections" && (
              <details>
                <summary>Propose a correction</summary>
                <p>
                  A second administrator must review. Reviews never modify
                  published scripture.
                </p>
                <form onSubmit={(e) => apply(e)}>
                  <label>
                    Source ID
                    <input name="sourceId" required placeholder="quran:2:45" />
                  </label>
                  <label>
                    Suggested correction
                    <textarea
                      required
                      name="correction"
                      minLength={5}
                      maxLength={6000}
                    />
                  </label>
                  <label>
                    Evidence URL
                    <input
                      required
                      name="evidence"
                      type="url"
                      pattern="https://.*"
                    />
                  </label>
                  <button className="button" disabled={busy}>
                    Submit for review
                  </button>
                </form>
              </details>
            )}
            {section === "readers" && (
              <>
                <p>
                  Readers who have synced with Quran -EXA. Details reflect the
                  last successful sync.
                </p>
                <div className="staff-links">
                  <a
                    href="https://console.firebase.google.com/project/quran-exa-auronix/authentication/users"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Manage accounts in Firebase
                  </a>
                </div>
              </>
            )}
            {section !== "library" && section !== "overview" && (
              <input
                aria-label="Filter loaded records"
                placeholder="Filter this page"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {model.items && !rows.length && (
              <p className="staff-empty">No matching records.</p>
            )}
            {rows.map((r) => (
              <article key={r.id}>
                {section === "users" || section === "readers" ? (
                  <>
                    <strong>{r.name || r.email || r.id}</strong>
                    <p>
                      {r.email} ·{" "}
                      {r.disabled
                        ? "Disabled"
                        : r.verified
                          ? "Verified"
                          : "Unverified"}
                    </p>
                    <small>
                      Joined {format(r.created)} · Last sign-in {format(r.last)}
                    </small>
                  </>
                ) : r.data ? (
                  <>
                    <strong>
                      {r.data.sourceId || r.data.reason || r.data.type} ·{" "}
                      {r.status}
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
                          View evidence ↗
                        </a>
                      </p>
                    )}
                    {r.note && <p>{r.note}</p>}
                    {(section === "feedback" ||
                      (r.status === "pending" && r.owner !== model.actor)) && (
                      <form onSubmit={(e) => apply(e, r.id)}>
                        <label>
                          Review note
                          <input name="note" maxLength={1000} />
                        </label>
                        <label>
                          Status
                          <select name="status">
                            {(section === "feedback"
                              ? ["investigating", "resolved", "new"]
                              : ["reviewed", "rejected"]
                            )
                              .filter((x) => x !== r.status)
                              .map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                          </select>
                        </label>
                        <button className="button" disabled={busy}>
                          Save decision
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
                  Previous
                </button>
              )}
              {model.cursor && (
                <button
                  onClick={() => load(section, [...stack, model.cursor!])}
                >
                  Next page <ArrowRight size={14} />
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
