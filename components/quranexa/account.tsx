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
  const rows = items.filter((x) => x.kind === kind),
    feature = kind === "bookmark" ? d.bookmarks : d.history;
  return (
    <>
      <PageHead
        title={feature}
        description={kind === "bookmark" ? d.emptyBookmarks : d.emptyHistory}
      />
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
          <p>{d.emptySub}</p>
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
    </>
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
  } = useQ();
  const [saving, setSaving] = useState(false),
    [photoBusy, setPhotoBusy] = useState(false);
  const opts = languageOptions(locale);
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
  return (
    <>
      <PageHead
        title={account ? d.account : d.settings}
        description={account ? d.accountNote : d.sourcePrivacy}
      />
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
                    alt="Profile"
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
                    ? "چھ میگا بائٹ سے بڑی تصویر کا حجم خود بخود کم ہو جاتا ہے۔ تمام تصاویر کو ذخیرہ کرنے کے لیے موزوں بنایا جاتا ہے۔"
                    : "Images over 6 MB are compressed automatically; all profile images are optimized further for RTDB storage."}
                </small>
              </div>
            </>
          )}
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
                window.location.href = `/${v}/settings`;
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
    </>
  );
}
