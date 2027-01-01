"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ShieldCheck, LockKeyhole, MailCheck, AlertCircle, LoaderCircle } from "lucide-react";
import { auth, hasReaderProject } from "@/lib/quranexa/firebase";
import {
  actionError,
  actionLocale,
  completeEmailAction,
  isDedicatedReaderAuth,
  parseEmailAction,
  validateEmailAction,
  type ActionLocale,
  type EmailActionRequest,
} from "@/lib/quranexa/email-action";
import styles from "./email-action.module.css";

const copy = {
  en: {
    security: "ACCOUNT SECURITY", reset: "Reset your password", resetText: "Choose a new password for your Quran -EXA account.",
    verify: "Verify your email", verifyText: "Confirm your email address to secure your Quran -EXA account.",
    recover: "Restore your email", recoverText: "Confirm that you want to undo the recent change to your account email address.",
    checking: "Checking your secure link…", invalid: "This link is invalid or has expired.", invalidText: "Please return to sign in and request a new link, if needed.",
    network: "We could not complete the request. Please try again.", retry: "Try again", password: "New password", confirmPassword: "Confirm new password",
    hint: "Use at least 8 characters and a password you do not use elsewhere.", weak: "Please choose a stronger password (at least 8 characters).",
    mismatch: "Your passwords do not match.", save: "Set new password", applyVerify: "Confirm email address", applyRecover: "Restore original email",
    working: "Please wait…", done: "Account updated", resetDone: "Your password has been changed. You can now sign in with your new password.",
    verifyDone: "Your email address has been verified.", recoverDone: "Your original email address has been restored. We recommend changing your password to protect your account.",
    login: "Back to sign in", privacy: "Privacy policy", secure: "Secure, one-time account link", owner: "An Auronix Commerce LLC product",
  },
  ur: {
    security: "اکاؤنٹ کی حفاظت", reset: "اپنا پاس ورڈ تبدیل کریں", resetText: "قرآن ایکسا اکاؤنٹ کے لیے نیا پاس ورڈ منتخب کریں۔",
    verify: "اپنے ای میل کی تصدیق کریں", verifyText: "قرآن ایکسا اکاؤنٹ کی حفاظت کے لیے اپنی ای میل کی تصدیق کریں۔",
    recover: "اپنا ای میل بحال کریں", recoverText: "تصدیق کریں کہ آپ اپنے اکاؤنٹ کے ای میل میں ہونے والی حالیہ تبدیلی واپس لینا چاہتے ہیں۔",
    checking: "محفوظ لنک کی جانچ ہو رہی ہے…", invalid: "یہ لنک غلط ہے یا اس کی مدت ختم ہو چکی ہے۔", invalidText: "سائن اِن پر واپس جائیں اور ضرورت پڑنے پر نیا لنک طلب کریں۔",
    network: "درخواست مکمل نہیں ہو سکی۔ دوبارہ کوشش کریں۔", retry: "دوبارہ کوشش کریں", password: "نیا پاس ورڈ", confirmPassword: "نئے پاس ورڈ کی تصدیق",
    hint: "کم از کم 8 حروف کا ایسا پاس ورڈ استعمال کریں جو کہیں اور استعمال نہ کیا ہو۔", weak: "زیادہ مضبوط پاس ورڈ منتخب کریں (کم از کم 8 حروف)۔",
    mismatch: "پاس ورڈ ایک جیسے نہیں ہیں۔", save: "نیا پاس ورڈ محفوظ کریں", applyVerify: "ای میل کی تصدیق کریں", applyRecover: "اصل ای میل بحال کریں",
    working: "براہ کرم انتظار کریں…", done: "اکاؤنٹ اپ ڈیٹ ہو گیا", resetDone: "پاس ورڈ تبدیل ہو گیا ہے۔ اب آپ نئے پاس ورڈ سے سائن اِن کر سکتے ہیں۔",
    verifyDone: "آپ کے ای میل کی تصدیق ہو گئی ہے۔", recoverDone: "آپ کا اصل ای میل بحال ہو گیا ہے۔ اکاؤنٹ کی حفاظت کے لیے پاس ورڈ تبدیل کرنے کی تجویز ہے۔",
    login: "سائن اِن پر واپس جائیں", privacy: "رازداری کی پالیسی", secure: "محفوظ، ایک بار استعمال ہونے والا لنک", owner: "Auronix Commerce LLC کی ایک سروس",
  },
  ar: {
    security: "أمان الحساب", reset: "إعادة تعيين كلمة المرور", resetText: "اختر كلمة مرور جديدة لحسابك في قرآن إكسا.",
    verify: "تأكيد بريدك الإلكتروني", verifyText: "أكد عنوان بريدك الإلكتروني لتأمين حسابك في قرآن إكسا.",
    recover: "استعادة بريدك الإلكتروني", recoverText: "أكد أنك تريد التراجع عن التغيير الأخير في بريد حسابك الإلكتروني.",
    checking: "جارٍ التحقق من الرابط الآمن…", invalid: "هذا الرابط غير صالح أو انتهت صلاحيته.", invalidText: "ارجع إلى تسجيل الدخول واطلب رابطًا جديدًا عند الحاجة.",
    network: "تعذر إكمال الطلب. يرجى المحاولة مرة أخرى.", retry: "حاول مرة أخرى", password: "كلمة المرور الجديدة", confirmPassword: "تأكيد كلمة المرور الجديدة",
    hint: "استخدم 8 أحرف على الأقل وكلمة مرور غير مستخدمة في مكان آخر.", weak: "اختر كلمة مرور أقوى (8 أحرف على الأقل).",
    mismatch: "كلمتا المرور غير متطابقتين.", save: "حفظ كلمة المرور الجديدة", applyVerify: "تأكيد البريد الإلكتروني", applyRecover: "استعادة البريد الأصلي",
    working: "يرجى الانتظار…", done: "تم تحديث الحساب", resetDone: "تم تغيير كلمة مرورك. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.",
    verifyDone: "تم تأكيد عنوان بريدك الإلكتروني.", recoverDone: "تمت استعادة بريدك الإلكتروني الأصلي. نوصي بتغيير كلمة المرور لحماية حسابك.",
    login: "العودة إلى تسجيل الدخول", privacy: "سياسة الخصوصية", secure: "رابط حساب آمن للاستخدام مرة واحدة", owner: "إحدى خدمات Auronix Commerce LLC",
  },
};

type State = "checking" | "ready" | "saving" | "done" | "invalid" | "network";
type FormError = "weak" | "mismatch" | "network" | null;

export function EmailAction({ locale }: { locale: ActionLocale }) {
  const [language, setLanguage] = useState(locale);
  const [action, setAction] = useState<EmailActionRequest | null>(null);
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<FormError>(null);
  const [attempt, setAttempt] = useState(0);
  const submitting = useRef(false);
  const capturedQuery = useRef<string | null>(null);
  const d = copy[language];

  useEffect(() => {
    let active = true;
    if (capturedQuery.current === null) {
      capturedQuery.current = window.location.search;
      // Do not leave one-use credentials in the visible URL or subsequent
      // navigation history. Keep the code only in this page's memory.
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
    const query = capturedQuery.current;
    setLanguage(actionLocale(new URLSearchParams(query).get("lang"), locale));
    const request = hasReaderProject && isDedicatedReaderAuth(auth)
      ? parseEmailAction(query, auth.app.options.apiKey || "") : null;
    setAction(request);
    if (!request) {
      setState("invalid");
      return;
    }
    setState("checking");
    validateEmailAction(auth, request)
      .then(() => { if (active) setState("ready"); })
      .catch((failure: unknown) => {
        if (active) setState(actionError(failure) === "network" ? "network" : "invalid");
      });
    return () => { active = false; };
  }, [locale, attempt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || state !== "ready" || submitting.current) return;
    if (action.mode === "resetPassword") {
      if (password.length < 8) { setError("weak"); return; }
      if (confirmation !== password) { setError("mismatch"); return; }
    }
    submitting.current = true;
    setError(null);
    setState("saving");
    try {
      await completeEmailAction(auth, action, password);
      setPassword("");
      setConfirmation("");
      // The completion action is one-time; discard credentials after use.
      capturedQuery.current = "";
      setAction({ mode: action.mode, code: "" });
      setState("done");
    } catch (failure) {
      const problem = actionError(failure);
      if (problem === "invalid") {
        capturedQuery.current = "";
        setPassword("");
        setConfirmation("");
        setAction(null);
        setState("invalid");
      } else {
        setError(problem);
        setState("ready");
      }
    } finally {
      submitting.current = false;
    }
  }

  const mode = action?.mode;
  const title = mode === "verifyEmail" ? d.verify : mode === "recoverEmail" ? d.recover : d.reset;
  const description = mode === "verifyEmail" ? d.verifyText : mode === "recoverEmail" ? d.recoverText : d.resetText;
  const successText = mode === "verifyEmail" ? d.verifyDone : mode === "recoverEmail" ? d.recoverDone : d.resetDone;
  const isBusy = state === "checking" || state === "saving";

  return (
    <main className={styles.page} dir={language === "en" ? "ltr" : "rtl"} lang={language}>
      <header className={styles.header}>
        <a href={`/${language}/`} className={styles.brand} referrerPolicy="no-referrer">
          {/* Local brand asset; no third-party tracking or remote images. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/rosette.svg" alt="" width={38} height={38} />
          <span dir="ltr">Quran -EXA</span>
        </a>
        <span className={styles.secure}><ShieldCheck size={17} aria-hidden="true" />{d.secure}</span>
      </header>
      <section className={styles.card} aria-labelledby="account-action-title" aria-busy={isBusy}>
        <span className={styles.icon}>
          {state === "done" ? <Check aria-hidden="true" /> : state === "invalid" || state === "network" ? <AlertCircle aria-hidden="true" /> : isBusy ? <LoaderCircle className={styles.spinner} aria-hidden="true" /> : mode === "resetPassword" ? <LockKeyhole aria-hidden="true" /> : <MailCheck aria-hidden="true" />}
        </span>
        <p className={styles.eyebrow}>{d.security}</p>
        <h1 id="account-action-title">{state === "done" ? d.done : state === "invalid" ? d.invalid : title}</h1>
        {state === "checking" ? <p role="status">{d.checking}</p> : state === "invalid" ? <p role="alert">{d.invalidText}</p> : state === "network" ? (
          <><p role="alert">{d.network}</p><button className={styles.button} type="button" onClick={() => setAttempt((previous) => previous + 1)}>{d.retry}</button></>
        ) : state === "done" ? (
          <p role="status">{successText}</p>
        ) : (
          <>
            <p>{description}</p>
            <form onSubmit={submit} className={styles.form} noValidate>
              {mode === "resetPassword" && (
                <>
                  <label htmlFor="new-password">{d.password}</label>
                  <input type="password" id="new-password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" dir="ltr" minLength={8} required disabled={isBusy} aria-describedby="password-hint" />
                  <small id="password-hint">{d.hint}</small>
                  <label htmlFor="confirm-password">{d.confirmPassword}</label>
                  <input type="password" id="confirm-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" dir="ltr" minLength={8} required disabled={isBusy} />
                </>
              )}
              {error && <p role="alert" className={styles.error}>{d[error]}</p>}
              <button type="submit" className={styles.button} disabled={isBusy}>{state === "saving" ? d.working : mode === "verifyEmail" ? d.applyVerify : mode === "recoverEmail" ? d.applyRecover : d.save}</button>
            </form>
          </>
        )}
        <a className={styles.login} href={`/${language}/login`} referrerPolicy="no-referrer">{d.login}</a>
      </section>
      <footer className={styles.footer}>
        <span>{d.owner}</span><a href={`/${language}/privacy`} referrerPolicy="no-referrer">{d.privacy}</a>
      </footer>
    </main>
  );
}
