"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import {
  onValue,
  ref,
  remove as removeValue,
  set,
  update,
} from "firebase/database";
import { toast, Toaster } from "sonner";
import { Locale, Preferences, Saved } from "@/lib/quranexa/types";
import { dictionary } from "@/lib/quranexa/i18n";
import {
  readerAuths,
  firebaseReady,
  isReader,
  databaseFor,
} from "@/lib/quranexa/firebase";

const defaults: Preferences = {
  translation: "en",
  aiLanguage: "en",
  fontSize: 34,
  translationSize: 17,
  theme: "light",
  readingMode: "both",
  arabicFont: "serif",
  name: "",
};
const LOCAL_KEY = "quran-exa:guest-state:v2";
const safe = (id: string) => encodeURIComponent(id).replace(/\./g, "%2E");
const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
function localItems(): Saved[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
  } catch {
    return [];
  }
}
function writeLocal(items: Saved[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items.slice(0, 250)));
  } catch {}
}

type Context = {
  locale: Locale;
  d: ReturnType<typeof dictionary>;
  prefs: Preferences;
  setPrefs: (v: Preferences) => void;
  items: Saved[];
  signedIn: boolean;
  ready: boolean;
  user: User | null;
  profilePhoto: string;
  save: (id: string, kind: string, value: any) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfilePicture: (dataUrl: string) => Promise<boolean>;
};
const State = createContext<Context>(null!);

export function Provider({
  locale,
  children,
}: {
  locale: Locale;
  user?: boolean;
  children: ReactNode;
}) {
  const [prefs, setPrefs] = useState<Preferences>({
    ...defaults,
    translation: locale === "ur" ? "ur" : "en",
    aiLanguage: locale,
  });
  const [bookmarks, setBookmarks] = useState<Saved[]>([]);
  const [mainItems, setMainItems] = useState<Saved[]>([]),
    [chatItems, setChatItems] = useState<Saved[]>([]),
    [guestItems, setGuestItems] = useState<Saved[]>([]);
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [profilePhoto, setProfilePhoto] = useState("");
  const raw = dictionary(locale);
  const d = useMemo(
    () => ({
      ...raw,
      brand: locale === "ur" ? "قرآن ایکسا" : "Quran -EXA",
      ask:
        locale === "ur"
          ? "قرآن ایکسا سے پوچھیں"
          : locale === "ar"
            ? "اسأل Quran -EXA"
            : "Ask Quran -EXA",
      signIn:
        locale === "ur"
          ? "داخل ہوں"
          : locale === "ar"
            ? "تسجيل الدخول"
            : "Sign in",
      signOut:
        locale === "ur"
          ? "کھاتے سے نکلیں"
          : locale === "ar"
            ? "تسجيل الخروج"
            : "Sign out",
      loginToSave:
        locale === "ur"
          ? "تمام آلات پر ہم آہنگی کے لیے داخل ہوں"
          : locale === "ar"
            ? "سجل الدخول للمزامنة عبر أجهزتك"
            : "Sign in to sync across devices",
      guestChatNote:
        locale === "ur"
          ? "مہمان گفتگو اسی براؤزر میں محفوظ رہتی ہے۔ داخل ہونے پر گفتگو آپ کے قرآن ایکسا کھاتے سے ہم آہنگ ہو جاتی ہے۔"
          : locale === "ar"
            ? "تُحفظ محادثات الضيف على هذا المتصفح، وعند تسجيل الدخول تُزامن مع حساب Quran -EXA."
            : "Guest chats are saved on this browser. Sign in to sync conversations with your Quran -EXA account.",
      googleUnavailable:
        locale === "ur"
          ? "گوگل کے ذریعے داخلہ دستیاب ہے۔"
          : locale === "ar"
            ? "تسجيل الدخول عبر Google متاح."
            : "Google sign-in is available.",
      tryAgain:
        locale === "ur"
          ? "قرآن ایکسا یہ درخواست مکمل نہیں کر سکا۔ دوبارہ کوشش کریں۔"
          : locale === "ar"
            ? "تعذر على Quran -EXA إكمال الطلب. حاول مرة أخرى."
            : "Quran -EXA couldn’t complete this request. Please try again.",
      noEvidence:
        locale === "ur"
          ? "قرآن ایکسا کو قابلِ اعتماد حوالہ کافی مقدار میں نہیں ملا۔"
          : locale === "ar"
            ? "لم يجد Quran -EXA مصادر موثوقة كافية للإجابة بثقة."
            : "Quran -EXA couldn’t verify enough reliable sources to answer this confidently.",
      aiUnavailable:
        locale === "ur"
          ? "قرآن ایکسا اے آئی اس وقت دستیاب نہیں۔ قرآن اور ماخذ کا مطالعہ جاری رکھا جا سکتا ہے۔"
          : locale === "ar"
            ? "Quran -EXA AI غير متاح حاليًا. يمكنك متابعة القراءة والبحث."
            : "Quran -EXA AI is temporarily unavailable. You can still read and search the source library.",
      accountNote:
        locale === "ur"
          ? "آپ کا قرآن ایکسا کھاتا آپ کی ترجیحات، محفوظ آیات، مطالعے کی تاریخ اور گفتگو ہم آہنگ کرتا ہے۔"
          : locale === "ar"
            ? "يزامن حساب Quran -EXA تفضيلاتك ومحفوظاتك وسجل القراءة والمحادثات."
            : "Your Quran -EXA account syncs preferences, bookmarks, reading history and chats.",
      ceoRole:
        locale === "ur"
          ? "سربراہِ ادارہ · قرآن ایکسا"
          : locale === "ar"
            ? "الرئيس التنفيذي · قرآن ایکسا"
            : "Chief Executive Officer · Quran -EXA",
      ceoMessage:
        locale === "ur"
          ? "ہم چاہتے ہیں کہ قرآن ایکسا بامقصد مطالعے کو آسان بنائے؛ ایک پُرسکون جگہ جہاں آپ قرآن پڑھ سکیں، سوچ سمجھ کر سوال کر سکیں اور اصل مآخذ کی طرف رجوع کر سکیں۔ نئی ٹیکنالوجی کو عاجزی اور احتیاط کے ساتھ فہم کی خدمت کرنی چاہیے۔ ہمارا عزم ہے کہ اصل متن کو مرکز میں رکھیں، حوالے واضح کریں اور جس بات کی تصدیق نہ کر سکیں اسے تسلیم کریں۔"
          : locale === "ar"
            ? "نريد أن يجعل قرآن ایکسا الدراسة الهادفة أكثر سهولة: مساحة هادئة لقراءة القرآن وطرح الأسئلة والرجوع إلى المصادر. يجب أن تخدم التقنية الفهم بتواضع وعناية، مع إبقاء النص الأصلي في المركز وإظهار المراجع بوضوح."
            : "We want Quran -EXA to make meaningful study easier: a calm space to read the Quran, ask thoughtful questions, and return to the sources. Technology should support understanding with humility and care. Our commitment is to keep the original text at the center, make references clear, and acknowledge what we cannot verify.",
    }),
    [raw, locale],
  ) as ReturnType<typeof dictionary>;
  const signedIn = !!user;
  const items = signedIn
    ? [...chatItems, ...bookmarks, ...mainItems]
    : guestItems;

  useEffect(() => {
    setGuestItems(localItems());
    const cached = localItems().find((x) => x.kind === "preferences");
    if (cached)
      setPrefs({
        ...defaults,
        ...cached.value,
        ...(locale === "ur" ? { aiLanguage: "ur", translation: "ur" } : {}),
      });
  }, []);

  async function chatRequest(current: User, init?: RequestInit) {
    const token = await current.getIdToken();
    return fetch("/api/chats", {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
  }

  useEffect(() => {
    if (!firebaseReady) {
      setReady(true);
      return;
    }
    let cancel = () => {};
    let active: User | null | undefined = undefined;
    const initialized = new Set<number>();
    function sync(current: User | null) {
      if (current === active) return;
      active = current;
      cancel();
      let running = true;
      const cleanup: (() => void)[] = [];
      cancel = () => {
        running = false;
        for (const stop of cleanup) stop();
      };
      setUser(current);
      setMainItems([]);
      setBookmarks([]);
      setChatItems([]);
      setProfilePhoto("");
      setPrefs({
        ...defaults,
        translation: locale === "ur" ? "ur" : "en",
        aiLanguage: locale,
      });
      if (!current) {
        const cached = localItems();
        setGuestItems(cached);
        const pref = cached.find((x) => x.kind === "preferences");
        if (pref)
          setPrefs({
            ...defaults,
            ...pref.value,
            ...(locale === "ur" ? { aiLanguage: "ur", translation: "ur" } : {}),
          });
        setReady(true);
        return;
      }
      setReady(false);
      const uid = current.uid,
        db = databaseFor(current);
      function failSync() {
        if (running) toast.error(d.tryAgain);
      }
      cleanup.push(
        onValue(
          ref(db, `users/${uid}/state`),
          (snap) => {
            if (!running) return;
            const rows = (Object.values(snap.val() || {}) as Saved[]).filter(
              (x) =>
                x &&
                typeof x.id === "string" &&
                ["preferences", "history", "bookmark"].includes(x.kind),
            );
            setMainItems(rows.sort((a, b) => b.updatedAt - a.updatedAt));
            const saved = rows.find((x) => x.kind === "preferences");
            if (saved)
              setPrefs({
                ...defaults,
                ...saved.value,
                ...(locale === "ur"
                  ? { aiLanguage: "ur", translation: "ur" }
                  : {}),
              });
          },
          failSync,
        ),
      );
      cleanup.push(
        onValue(
          ref(db, `users/${uid}/profile`),
          (snap) => {
            if (!running) return;
            const profile = snap.val() || {};
            setProfilePhoto(profile.photoDataUrl || "");
            if (profile.name) setPrefs((p) => ({ ...p, name: profile.name }));
          },
          failSync,
        ),
      );
      if (isReader(current)) {
        void import("@/lib/quranexa/bookmarks")
          .then(({ watchBookmarks }) => {
            if (running)
              cleanup.push(
                watchBookmarks(
                  uid,
                  (rows) => {
                    if (running) setBookmarks(rows);
                  },
                  failSync,
                ),
              );
          })
          .catch(failSync);
      }
      const reader = current;
      void (async () => {
        try {
          const guests = localItems().filter((x) => x.kind === "chat");
          if (guests.length) {
            const merged = await chatRequest(reader, {
              method: "POST",
              body: JSON.stringify({ items: guests, mergeOnly: true }),
            });
            if (merged.ok && running) {
              const imported = new Set<string>(
                (await merged.json()).accepted || [],
              );
              const keep = localItems().filter((g) => !imported.has(g.id));
              writeLocal(keep);
              setGuestItems(keep);
            }
          }
          if (!running) return;
          const response = await chatRequest(reader);
          if (!response.ok) throw Error("sync");
          const data = await response.json();
          if (running)
            setChatItems(
              (data.items || []).sort(
                (a: Saved, b: Saved) => (b.updatedAt || 0) - (a.updatedAt || 0),
              ),
            );
        } catch {
          failSync();
        } finally {
          if (running) setReady(true);
        }
      })();
    }
    const stops = readerAuths.map((a, i) =>
      onAuthStateChanged(a, () => {
        initialized.add(i);
        if (initialized.size === readerAuths.length)
          sync(readerAuths.find((a) => a.currentUser)?.currentUser ?? null);
      }),
    );
    return () => {
      cancel();
      stops.forEach((stop) => stop());
    };
  }, [d.tryAgain, locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "en" ? "ltr" : "rtl";
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");
  }, [locale, prefs.theme]);

  async function save(id: string, kind: string, value: any) {
    const item: Saved = {
      id,
      kind,
      value: clean(value),
      updatedAt: Date.now(),
    };
    if (!user) {
      const next = [item, ...localItems().filter((x) => x.id !== id)];
      writeLocal(next);
      setGuestItems(next);
      return true;
    }
    try {
      if (kind === "chat") {
        const response = await chatRequest(user, {
          method: "POST",
          body: JSON.stringify({ item }),
        });
        if (!response.ok) throw new Error("chat");
        if (readerAuths.some((a) => a.currentUser === user))
          setChatItems((prev) =>
            [item, ...prev.filter((x) => x.id !== id)].sort(
              (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0),
            ),
          );
      } else if (kind === "bookmark" && isReader(user)) {
        const { putBookmark } = await import("@/lib/quranexa/bookmarks");
        await putBookmark(user.uid, item);
      } else {
        await set(
          ref(databaseFor(user), `users/${user.uid}/state/${safe(id)}`),
          item,
        );
      }
      return true;
    } catch {
      toast.error(d.tryAgain);
      return false;
    }
  }

  async function remove(id: string) {
    if (!user) {
      const next = localItems().filter((x) => x.id !== id);
      writeLocal(next);
      setGuestItems(next);
      return true;
    }
    try {
      const isChat = id.startsWith("chat:");
      if (isChat) {
        const response = await chatRequest(user, {
          method: "DELETE",
          body: JSON.stringify({ id }),
        });
        if (!response.ok) throw new Error("chat");
        if (readerAuths.some((a) => a.currentUser === user))
          setChatItems((prev) => prev.filter((x) => x.id !== id));
      } else if (id.startsWith("bookmark:") && isReader(user)) {
        const { dropBookmark } = await import("@/lib/quranexa/bookmarks");
        await dropBookmark(user.uid, id);
      } else {
        await removeValue(
          ref(databaseFor(user), `users/${user.uid}/state/${safe(id)}`),
        );
      }
      return true;
    } catch {
      toast.error(d.tryAgain);
      return false;
    }
  }

  async function logout() {
    await Promise.all(readerAuths.map((a) => signOut(a)));
  }
  async function saveProfilePicture(dataUrl: string) {
    if (!user) return false;
    try {
      await update(ref(databaseFor(user), `users/${user.uid}/profile`), {
        photoDataUrl: dataUrl,
        name: prefs.name || user.displayName || "",
        updatedAt: Date.now(),
      });
      setProfilePhoto(dataUrl);
      return true;
    } catch {
      toast.error(d.tryAgain);
      return false;
    }
  }

  return (
    <State.Provider
      key={
        user ? (isReader(user) ? "reader:" : "original:") + user.uid : "guest"
      }
      value={{
        locale,
        d,
        prefs,
        setPrefs,
        items,
        signedIn,
        ready,
        user,
        profilePhoto,
        save,
        remove,
        logout,
        saveProfilePicture,
      }}
    >
      {children}
      <Toaster
        position="bottom-center"
        richColors
        dir={locale === "en" ? "ltr" : "rtl"}
      />
    </State.Provider>
  );
}
export const useQ = () => useContext(State);
