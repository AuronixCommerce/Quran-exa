"use client";
import { sourceLabel } from "@/lib/quranexa/labels";
import { ChangeEvent, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  History,
  UserRound,
  Trash2,
  Settings2,
  LoaderCircle,
  Camera,
  LogOut,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import { Slider } from "@/components/ui/slider";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { useQ } from "./context";
import {
  Search,
  ArrowUpRight,
  BookOpen,
  MessagesSquare,
  ArrowDownUp,
} from "lucide-react";
import { useWords } from "./journey";
import { cleanSearch } from "./picker";
import { PageHead, Choice } from "./controls";
import { SourceCard } from "./passages";
import { languageOptions } from "@/lib/quranexa/i18n";
export function DeleteButton({ id }: { id: string }) {
  const { d, remove } = useQ();
  return (
    <AlertDialog>
      <AlertDialogTrigger className="icon-button" aria-label={d.delete}>
        <Trash2 size={16} />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{d.deleteConfirm}</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{d.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={() => remove(id)}>
            {d.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
export function SavedPage({ kind }: { kind: "bookmark" | "history" }) {
  const { locale, d, items, signedIn, ready } = useQ();
  const t = useWords();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [oldest, setOldest] = useState(false);
  const all = items.filter((x) => x.kind === kind);
  const kinds = [
    ["all", d.all],
    ["quran", d.quran],
    ["dua", d.duas],
    ["hadith", d.hadith],
    ["tafsir", d.tafsir],
    ["kalma", d.kalmas],
  ];
  const rows = all
    .filter(
      (r) =>
        (filter === "all" || r.value.kind === filter) &&
        (!query ||
          cleanSearch(
            [
              r.value.title,
              r.value.arabic,
              r.value.en,
              r.value.ur,
              r.value.surah + ":" + r.value.ayah,
            ].join(" "),
          ).includes(cleanSearch(query))),
    )
    .sort((a, b) => (oldest ? 1 : -1) * (a.updatedAt - b.updatedAt));
  const feature = kind === "bookmark" ? d.bookmarks : d.history;
  return (
    <section className="vault">
      <div className="vault-head">
        <p>
          <Bookmark size={18} />
          {t("My library", "میری لائبریری", "مكتبتي")}
        </p>
        <h1>{feature}</h1>
        <div className="vault-links">
          <Link
            aria-current={kind === "bookmark" ? "page" : undefined}
            href={`/${locale}/bookmarks`}
          >
            {d.bookmarks}
          </Link>
          <Link
            aria-current={kind === "history" ? "page" : undefined}
            href={`/${locale}/history`}
          >
            {d.history}
          </Link>
        </div>
      </div>
      {signedIn && !!all.length && (
        <div className="vault-tools">
          <div className="vault-input">
            <Search size={19} />
            <input
              dir="auto"
              aria-label={d.search}
              placeholder={d.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="order-chip" onClick={() => setOldest((v) => !v)}>
            <ArrowDownUp size={15} />
            {oldest
              ? t("Oldest", "پرانے", "الأقدم")
              : t("Newest", "تازہ ترین", "الأحدث")}
          </button>
          {kind === "bookmark" && (
            <div className="vault-links">
              {kinds
                .filter(
                  ([k]) => k === "all" || all.some((a) => a.value.kind === k),
                )
                .map(([k, l]) => (
                  <button
                    key={k}
                    aria-pressed={filter === k}
                    onClick={() => setFilter(k)}
                  >
                    {l} ·{" "}
                    {
                      all.filter((a) => k === "all" || a.value.kind === k)
                        .length
                    }
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
      {!ready ? (
        <div className="empty-state">
          <LoaderCircle className="spin" />
          {d.loading}
        </div>
      ) : !signedIn ? (
        <SignIn feature={feature} />
      ) : !rows.length ? (
        <div className="empty-state">
          <Bookmark size={32} />
          <p>{all.length ? d.noResults : d.emptySub}</p>
          {!!all.length && (
            <button
              className="text-link"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
            >
              {d.all}
            </button>
          )}
          <Link className="button primary" href={`/${locale}/quran`}>
            {d.read}
          </Link>
        </div>
      ) : (
        <div className="saved-list">
          {rows.map((r) =>
            kind === "bookmark" ? (
              <div key={r.id}>
                <SourceCard source={r.value} />
              </div>
            ) : (
              <div key={r.id} className="history-card">
                <History size={21} />
                <Link href={`/${locale}${r.value.url}`}>
                  <h3>
                    {r.value.surah
                      ? sourceLabel(r.value, locale)
                      : r.value.title}
                  </h3>
                  <p>{new Date(r.updatedAt).toLocaleDateString(locale)}</p>
                </Link>
                <DeleteButton id={r.id} />
              </div>
            ),
          )}
        </div>
      )}
    </section>
  );
}
export function SignIn({ feature }: { feature?: string } = {}) {
  const { locale, d } = useQ();
  const message = feature
    ? locale === "ur"
      ? `${feature} استعمال کرنے کے لیے اپنے قرآن ایکسا کھاتے میں داخل ہوں۔`
      : locale === "ar"
        ? `سجّل الدخول إلى حساب Quran -EXA لاستخدام ${feature}.`
        : `Sign in to your Quran -EXA account to use ${feature}.`
    : d.guest;
  return (
    <div className="empty-state locked-feature">
      <span className="locked-feature-icon">
        <LockKeyhole size={30} />
      </span>
      <h2>
        {locale === "ur"
          ? "داخلہ درکار ہے"
          : locale === "ar"
            ? "تسجيل الدخول مطلوب"
            : "Sign in required"}
      </h2>
      <p>{message}</p>
      <Link className="button primary" href={`/${locale}/login`}>
        {d.signIn}
      </Link>
    </div>
  );
}
async function compressPicture(file: File) {
  const bitmap = await createImageBitmap(file),
    scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height)),
    width = Math.max(1, Math.round(bitmap.width * scale)),
    height = Math.max(1, Math.round(bitmap.height * scale)),
    canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("image");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let quality = 0.84,
    data = canvas.toDataURL("image/jpeg", quality);
  while (data.length > 900000 && quality > 0.45) {
    quality -= 0.08;
    data = canvas.toDataURL("image/jpeg", quality);
  }
  if (data.length > 1100000) throw Error("size");
  return data;
}
export function SettingsPage({ account = false }: { account?: boolean }) {
  const {
    locale,
    d,
    prefs,
    setPrefs,
    save,
    signedIn,
    user,
    profilePhoto,
    logout,
    saveProfilePicture,
    items,
    ready,
  } = useQ();
  const [saving, setSaving] = useState(false),
    [photoBusy, setPhotoBusy] = useState(false);
  const opts = languageOptions(locale);
  const t = useWords();
  const recent = items
    .filter((i) => i.kind === "history")
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const shortcuts = [
    { url: "bookmarks", label: d.bookmarks, kind: "bookmark", icon: Bookmark },
    { url: "history", label: d.history, kind: "history", icon: History },
    { url: "ask", label: d.chats, kind: "chat", icon: MessagesSquare },
  ];
  async function photo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return toast.error(
        locale === "ur" ? "تصویر منتخب کریں۔" : "Choose an image file.",
      );
    setPhotoBusy(true);
    try {
      if (file.size > 6 * 1024 * 1024)
        toast(
          locale === "ur"
            ? "بڑی تصویر کو خودکار طور پر کم کیا جا رہا ہے۔"
            : "Large image detected — compressing automatically.",
        );
      const data = await compressPicture(file);
      if (await saveProfilePicture(data))
        toast.success(
          locale === "ur"
            ? "پروفائل تصویر محفوظ ہوگئی۔"
            : "Profile picture saved.",
        );
    } catch {
      toast.error(
        locale === "ur"
          ? "تصویر کم یا محفوظ نہیں ہو سکی۔"
          : "The image could not be compressed or saved.",
      );
    } finally {
      setPhotoBusy(false);
      e.target.value = "";
    }
  }
  if (account && !ready)
    return (
      <div className="empty-state">
        <LoaderCircle className="spin" />
        {d.loading}
      </div>
    );
  return (
    <section className="my-space">
      <div className="space-title">
        <p>{d.brand}</p>
        <h1>{account ? d.account : d.settings}</h1>
        <Link href={`/${locale}/${account ? "settings" : "profile"}`}>
          {account ? <Settings2 size={18} /> : <UserRound size={18} />}
          {account ? d.settings : d.account}
        </Link>
      </div>
      {account && !signedIn ? (
        <SignIn />
      ) : (
        <div className="settings-panel">
          {account && (
            <>
              <div className="profile-info">
                {profilePhoto ? (
                  <img
                    className="profile-avatar-img"
                    src={profilePhoto}
                    alt={d.account}
                  />
                ) : (
                  <span className="profile-avatar">
                    <UserRound size={25} />
                  </span>
                )}
                <div>
                  <h2>{prefs.name || user?.displayName || d.account}</h2>
                  <p>{user?.email}</p>
                </div>
                <button
                  className="text-link"
                  onClick={async () => {
                    await logout();
                    location.href = `/${locale}`;
                  }}
                >
                  <LogOut size={15} />
                  {d.signOut}
                </button>
              </div>
              <div className="profile-upload">
                <label className="button secondary">
                  <Camera size={16} />
                  {photoBusy
                    ? locale === "ur"
                      ? "تصویر تیار ہو رہی ہے…"
                      : "Preparing image…"
                    : locale === "ur"
                      ? "پروفائل تصویر بدلیں"
                      : "Change profile picture"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={photo}
                    disabled={photoBusy}
                    hidden
                  />
                </label>
                <small>
                  {locale === "ur"
                    ? "تصویر کا حجم خود بخود کم ہو جاتا ہے۔"
                    : "Photos are resized automatically."}
                </small>
              </div>
              <div className="profile-links">
                {shortcuts.map(({ url, label, kind, icon: Icon }) => (
                  <Link href={`/${locale}/${url}`} key={kind}>
                    <Icon size={19} />
                    <b>
                      {items
                        .filter((i) => i.kind === kind)
                        .length.toLocaleString(locale)}
                    </b>
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
              {recent?.value?.url && (
                <Link
                  className="resume-line"
                  href={`/${locale}${recent.value.url}`}
                >
                  <BookOpen size={18} />
                  <span>
                    {t(
                      "Continue reading",
                      "مطالعہ جاری رکھیں",
                      "متابعة القراءة",
                    )}
                  </span>
                  <bdi>
                    {recent.value.surah
                      ? sourceLabel(recent.value, locale)
                      : recent.value.title}
                  </bdi>
                  <ArrowUpRight size={17} />
                </Link>
              )}
            </>
          )}
          <h2 className="pref-section">
            {t(
              "Personal details & languages",
              "ذاتی معلومات اور زبانیں",
              "الملف واللغات",
            )}
          </h2>
          <div className="setting-row">
            <label htmlFor="profile-name">{d.name}</label>
            <input
              id="profile-name"
              maxLength={80}
              value={prefs.name}
              onChange={(e) => setPrefs({ ...prefs, name: e.target.value })}
            />
          </div>
          <div className="setting-row">
            <label>{d.interface}</label>
            <Choice
              label={d.interface}
              value={locale}
              options={opts}
              onChange={(v) => {
                window.location.href = `/${v}/${account ? "profile" : "settings"}`;
              }}
            />
          </div>
          <div className="setting-row">
            <label>{d.translation}</label>
            <Choice
              label={d.translation}
              value={prefs.translation}
              options={opts.filter((x) => x.value !== "ar")}
              onChange={(v) => setPrefs({ ...prefs, translation: v as any })}
            />
          </div>
          <div className="setting-row">
            <label>{d.aiLanguage}</label>
            <Choice
              label={d.aiLanguage}
              value={prefs.aiLanguage}
              options={opts}
              onChange={(v) => setPrefs({ ...prefs, aiLanguage: v as any })}
            />
          </div>
          <h2 className="pref-section">
            {t(
              "Reading & appearance",
              "مطالعہ اور ظاہری شکل",
              "القراءة والمظهر",
            )}
          </h2>
          <div className="setting-row">
            <label>
              {d.font}{" "}
              <span>
                {prefs.fontSize.toLocaleString(locale)}{" "}
                {locale === "ur" ? "پکسل" : "px"}
              </span>
            </label>
            <Slider
              value={[prefs.fontSize]}
              min={24}
              max={64}
              step={2}
              aria-label={d.font}
              onValueChange={([v]) => setPrefs({ ...prefs, fontSize: v })}
            />
          </div>
          <div className="setting-row">
            <label>
              {d.translationFont}{" "}
              <span>
                {prefs.translationSize.toLocaleString(locale)}{" "}
                {locale === "ur" ? "پکسل" : "px"}
              </span>
            </label>
            <Slider
              value={[prefs.translationSize]}
              min={16}
              max={30}
              onValueChange={([v]) =>
                setPrefs({ ...prefs, translationSize: v })
              }
            />
          </div>
          <div className="setting-row">
            <label>{d.appearance}</label>
            <Choice
              label={d.appearance}
              value={prefs.theme}
              options={[
                { value: "light", label: d.light },
                { value: "dark", label: d.dark },
              ]}
              onChange={(v) => setPrefs({ ...prefs, theme: v as any })}
            />
          </div>
          <div className="setting-row">
            <label>{d.readingMode}</label>
            <Choice
              label={d.readingMode}
              value={prefs.readingMode}
              options={[
                { value: "both", label: d.both },
                { value: "arabic", label: d.arabic },
                { value: "translation", label: d.onlyTranslation },
              ]}
              onChange={(v) => setPrefs({ ...prefs, readingMode: v as any })}
            />
          </div>
          <div className="settings-save">
            <button
              className="button primary"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                if (await save("preferences", "preferences", prefs))
                  toast.success(d.themeSaved);
                setSaving(false);
              }}
            >
              {saving ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <Settings2 size={17} />
              )}{" "}
              {d.save}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
