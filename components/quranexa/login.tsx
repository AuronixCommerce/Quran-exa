"use client";

import { FormEvent, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  auth as readerAuth,
  firebaseReady,
  googleProvider,
} from "@/lib/quranexa/firebase";
import { useQ } from "./context";
import "./google-signin-status.css";

function authMessage(error: unknown, locale: string) {
  const code = String((error as { code?: string })?.code || "");
  const ur = locale === "ur",
    ar = locale === "ar";
  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  )
    return ur
      ? "ای میل یا خفیہ لفظ درست نہیں۔"
      : ar
        ? "Quran -EXA Auth: البريد الإلكتروني أو كلمة المرور غير صحيحة."
        : "Quran -EXA Auth: Incorrect email or password.";
  if (code.includes("email-already-in-use"))
    return ur
      ? "یہ ای میل پہلے سے استعمال ہو رہی ہے۔"
      : ar
        ? "Quran -EXA Auth: هذا البريد مستخدم بالفعل."
        : "Quran -EXA Auth: This email is already in use.";
  if (code.includes("weak-password"))
    return ur
      ? "زیادہ مضبوط خفیہ لفظ استعمال کریں۔"
      : ar
        ? "Quran -EXA Auth: استخدم كلمة مرور أقوى."
        : "Quran -EXA Auth: Please use a stronger password.";
  if (code.includes("popup-closed") || code.includes("cancelled-popup"))
    return ur
      ? "داخلہ منسوخ کر دیا گیا۔"
      : ar
        ? "Quran -EXA Auth: تم إلغاء تسجيل الدخول."
        : "Quran -EXA Auth: Sign-in was cancelled.";
  if (code.includes("network"))
    return ur
      ? "رابطہ قائم نہیں ہو سکا۔"
      : ar
        ? "Quran -EXA Auth: تعذر الاتصال."
        : "Quran -EXA Auth: Could not connect. Check your internet connection.";
  return ur
    ? "درخواست مکمل نہیں ہو سکی۔ دوبارہ کوشش کریں۔"
    : ar
      ? "Quran -EXA Auth: تعذر إكمال الطلب. حاول مرة أخرى."
      : "Quran -EXA Auth: Could not complete the request. Please try again.";
}

export function GoogleSignInStatus({ locale }: { locale: string }) {
  const tr = (en: string, ur: string, ar: string) =>
    locale === "ur" ? ur : locale === "ar" ? ar : en;
  return (
    <div
      className="google-signin-overlay"
      lang={locale}
      dir={locale === "en" ? "ltr" : "rtl"}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="google-signin-status">
        <div className="google-signin-brand">
          <span className="seal" aria-hidden="true" />
          <bdi lang="en" dir="ltr">Quran -EXA</bdi>
        </div>
        <div className="google-signin-track" aria-hidden="true">
          <span />
        </div>
        <p className="google-signin-title">
          {tr(
            "Redirecting to Google Sign-In…",
            "گوگل سائن اِن پر منتقل کیا جا رہا ہے…",
            "جارٍ الانتقال إلى تسجيل الدخول باستخدام Google…",
          )}
        </p>
        <p className="google-signin-note">
          {tr(
            "Complete sign-in in the Google window to continue.",
            "جاری رکھنے کے لیے گوگل کی ونڈو میں سائن اِن مکمل کریں۔",
            "أكمل تسجيل الدخول في نافذة Google للمتابعة.",
          )}
        </p>
      </div>
    </div>
  );
}

export function Login() {
  const { locale, d, signedIn, user } = useQ();
  const router = useRouter();
  const auth = readerAuth;
  const tr = (en: string, ur: string, ar: string) =>
    locale === "ur" ? ur : locale === "ar" ? ar : en;
  const [mode, setMode] = useState<"login" | "signup">("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [googlePending, setGooglePending] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return toast.error(
        tr(
          "Enter a valid email address.",
          "درست ای میل درج کریں۔",
          "أدخل بريدًا إلكترونيًا صالحًا.",
        ),
      );
    if (!password || (mode === "signup" && password.length < 6))
      return toast.error(
        tr(
          "Enter a password of at least 6 characters.",
          "کم از کم چھ حروف کا خفیہ لفظ درج کریں۔",
          "أدخل كلمة مرور من ستة أحرف على الأقل.",
        ),
      );
    if (!firebaseReady) return toast.error(authMessage(null, locale));
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        if (name.trim())
          await updateProfile(result.user, { displayName: name.trim() });
      } else await signInWithEmailAndPassword(auth, email.trim(), password);
      toast.success(
        mode === "signup"
          ? locale === "ur"
            ? "قرآن ایکسا کھاتا بن گیا۔"
            : "Quran -EXA account created."
          : locale === "ur"
            ? "قرآن ایکسا میں داخل ہو گئے۔"
            : "Signed in to Quran -EXA.",
      );
      router.push(`/${locale}/ask`);
    } catch (error) {
      toast.error(authMessage(error, locale));
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    if (busy) return;
    if (!firebaseReady) return toast.error(authMessage(null, locale));
    setBusy(true);
    setGooglePending(true);
    try {
      // Start the real popup in the click handler, without delaying user activation.
      await signInWithPopup(auth, googleProvider);
      router.push(`/${locale}/ask`);
    } catch (error) {
      toast.error(authMessage(error, locale));
    } finally {
      setGooglePending(false);
      setBusy(false);
    }
  }
  async function reset() {
    if (!email.trim())
      return toast.error(
        locale === "ur" ? "پہلے اپنی ای میل لکھیں۔" : "Enter your email first.",
      );
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success(
        locale === "ur"
          ? "خفیہ لفظ تبدیل کرنے کی ای میل بھیج دی گئی۔"
          : "Password reset email sent.",
      );
    } catch (error) {
      toast.error(authMessage(error, locale));
    } finally {
      setBusy(false);
    }
  }
  if (signedIn)
    return (
      <section className="auth-shell entry-shell">
        <div className="auth-card auth-success">
          <span className="auth-orb">
            <ShieldCheck />
          </span>
          <p className="eyebrow">{d.brand}</p>
          <h1>{locale === "ur" ? "آپ داخل ہیں" : "You’re signed in"}</h1>
          <p>{user?.email}</p>
          <Link className="button secondary" href={`/${locale}/profile`}>
            {d.account}
          </Link>
          <Link className="button secondary" href={`/${locale}/bookmarks`}>
            {d.bookmarks}
          </Link>
          <Link className="login-button" href={`/${locale}/ask`}>
            {d.ask}
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    );
  return (
    <section className="auth-shell entry-shell">
      <div className="auth-visual">
        <div className="auth-brand">
          <span className="seal" aria-hidden="true" />
          <bdi>{d.brand}</bdi>
        </div>
        <p className="eyebrow">
          {tr("Your library", "آپ کی لائبریری", "مكتبتك")}
        </p>
        <h1>
          {locale === "ur"
            ? "قرآن کے ساتھ اپنا سفر محفوظ رکھیں۔"
            : locale === "ar"
              ? "رحلتك مع القرآن في مكان واحد."
              : "Pick up where you left off."}
        </h1>
        <p>
          {locale === "ur"
            ? "گفتگو، محفوظ آیات، مطالعے کی تاریخ اور ترجیحات اپنے کھاتے کے ساتھ ہم آہنگ کریں۔"
            : locale === "ar"
              ? "زامن المحادثات والمحفوظات وسجل القراءة والتفضيلات عبر أجهزتك."
              : "Keep your saved verses, reading history and conversations together across devices."}
        </p>
        <div className="auth-trust">
          <ShieldCheck />
          <span>
            {locale === "ur"
              ? "نجی کھاتا · محفوظ ہم آہنگی"
              : locale === "ar"
                ? "حساب خاص · مزامنة آمنة"
                : "Private account · secure sync"}
          </span>
        </div>
      </div>
      {googlePending &&
        createPortal(<GoogleSignInStatus locale={locale} />, document.body)}
      <div className="auth-card" aria-busy={busy} inert={googlePending}>
        <div className="auth-card-head">
          <span className="seal login-mark" aria-hidden="true" />
          <div>
            <bdi className="login-word">{d.brand}</bdi>
            <h2>
              {mode === "login"
                ? locale === "ur"
                  ? "خوش آمدید"
                  : locale === "ar"
                    ? "مرحبًا بعودتك"
                    : "Welcome back"
                : locale === "ur"
                  ? "نیا کھاتا"
                  : locale === "ar"
                    ? "أنشئ حسابك"
                    : "Create your account"}
            </h2>
          </div>
        </div>
        <div className="auth-switch">
          <button
            className={mode === "login" ? "active" : ""}
            aria-pressed={mode === "login"}
            disabled={busy}
            onClick={() => {
              setMode("login");
              setShow(false);
              setPassword("");
            }}
          >
            {locale === "ur"
              ? "داخل ہوں"
              : locale === "ar"
                ? "تسجيل الدخول"
                : "Sign in"}
          </button>
          <button
            className={mode === "signup" ? "active" : ""}
            aria-pressed={mode === "signup"}
            disabled={busy}
            onClick={() => {
              setMode("signup");
              setShow(false);
              setPassword("");
            }}
          >
            {locale === "ur"
              ? "کھاتا بنائیں"
              : locale === "ar"
                ? "إنشاء حساب"
                : "Sign up"}
          </button>
        </div>
        <button className="google-auth" disabled={busy} onClick={google}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 18 18">
            <path
              fill="#4285f4"
              d="M17.64 9.2c0-.63-.06-1.24-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9a8.77 8.77 0 0 0 2.7-6.62Z"
            />
            <path
              fill="#34a853"
              d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.85.86-3.05.86a5.4 5.4 0 0 1-5.06-3.73H.93v2.33A9 9 0 0 0 9 18Z"
            />
            <path
              fill="#fbbc05"
              d="M3.94 10.69a5.4 5.4 0 0 1 0-3.38V4.98H.93a9 9 0 0 0 0 8.04Z"
            />
            <path
              fill="#ea4335"
              d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.62 8.62 0 0 0 9 0 9 9 0 0 0 .93 4.98l3.01 2.33A5.4 5.4 0 0 1 9 3.58Z"
            />
          </svg>
          {locale === "ur"
            ? "گوگل کے ذریعے جاری رکھیں"
            : locale === "ar"
              ? "المتابعة باستخدام Google"
              : "Continue with Google"}
        </button>
        <div className="auth-divider">
          <span>{locale === "ur" ? "یا" : locale === "ar" ? "أو" : "or"}</span>
        </div>
        <form onSubmit={submit} className="auth-form" key={mode} noValidate>
          {mode === "signup" && (
            <label>
              <span>
                {locale === "ur" ? "نام" : locale === "ar" ? "الاسم" : "Name"}
              </span>
              <div className="auth-field">
                <Sparkles size={17} />
                <input
                  autoComplete="name"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    locale === "ur"
                      ? "آپ کا نام"
                      : locale === "ar"
                        ? "اسمك"
                        : "Your name"
                  }
                />
              </div>
            </label>
          )}
          <label>
            <span>
              {locale === "ur"
                ? "ای میل"
                : locale === "ar"
                  ? "البريد الإلكتروني"
                  : "Email"}
            </span>
            <div className="auth-field">
              <Mail size={17} />
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
          </label>
          <label>
            <span>
              {locale === "ur"
                ? "خفیہ لفظ"
                : locale === "ar"
                  ? "كلمة المرور"
                  : "Password"}
            </span>
            <div className="auth-field">
              <LockKeyhole size={17} />
              <input
                required
                minLength={6}
                type={show ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                aria-label={tr(
                  "Toggle password",
                  "خفیہ لفظ دکھائیں یا چھپائیں",
                  "إظهار أو إخفاء كلمة المرور",
                )}
                onClick={() => setShow((v) => !v)}
              >
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {mode === "login" && (
            <button className="forgot-auth" type="button" onClick={reset}>
              {locale === "ur"
                ? "خفیہ لفظ بھول گئے؟"
                : locale === "ar"
                  ? "هل نسيت كلمة المرور؟"
                  : "Forgot password?"}
            </button>
          )}
          <button className="login-button" disabled={busy} type="submit">
            {busy ? <LoaderCircle className="spin" size={18} /> : null}
            {mode === "login"
              ? locale === "ur"
                ? "داخل ہوں"
                : locale === "ar"
                  ? "تسجيل الدخول"
                  : "Sign in"
              : locale === "ur"
                ? "کھاتا بنائیں"
                : locale === "ar"
                  ? "إنشاء حساب"
                  : "Create account"}
            <ArrowRight size={18} />
          </button>
        </form>
        <Link className="login-guest" href={`/${locale}/ask`}>
          {locale === "ur"
            ? "بطور مہمان جاری رکھیں"
            : locale === "ar"
              ? "المتابعة كضيف"
              : "Continue as guest"}
        </Link>
        <p className="auth-legal">
          {locale === "ur"
            ? "جاری رکھ کر آپ استعمال کی شرائط سے اتفاق کرتے ہیں۔ ہماری رازداری کی پالیسی بھی پڑھیں۔"
            : locale === "ar"
              ? "بالمتابعة فإنك توافق على شروط الخدمة. يرجى قراءة سياسة الخصوصية."
              : "By continuing, you agree to the Terms of Service."}{" "}
          <Link href={`/${locale}/terms`}>
            {tr("Terms of Service", "استعمال کی شرائط", "شروط الخدمة")}
          </Link>
          {" · "}
          <Link href={`/${locale}/privacy`}>{d.privacy}</Link>
        </p>
      </div>
    </section>
  );
}
