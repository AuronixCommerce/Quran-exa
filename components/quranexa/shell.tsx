"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Search,
  Globe2,
  UserRound,
  Sun,
  Moon,
  Menu,
  Bookmark,
  History,
  Settings,
  Compass,
  BookText,
  Library,
  HandHeart,
  LockKeyhole,
  House,
  Orbit,
  CircleDotDashed,
  Clock3,
  Flower2,
} from "lucide-react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { useQ } from "./context";
import { Choice } from "./controls";
import { languageOptions } from "@/lib/quranexa/i18n";
import { SelectionAsk } from "./selection-ask";

export function Shell({ children }: { children: React.ReactNode }) {
  const { locale, d, signedIn, profilePhoto, prefs, setPrefs, save } = useQ();
  const path = usePathname();
  const chatting = /\/ask\/?$/.test(path);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (chatting) return;
    const sync = () =>
      bar.current?.classList.toggle("is-floating", window.scrollY > 12);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [chatting]);
  const icons = [
    House,
    BookOpen,
    Library,
    HandHeart,
    BookText,
    Compass,
    Search,
    Bookmark,
    History,
    Settings,
    Clock3,
    CircleDotDashed,
    Flower2,
    Orbit,
  ];
  const word = (en: string, ur: string, ar: string) =>
    locale === "ur" ? ur : locale === "ar" ? ar : en;
  const tools = [
    ["prayer", word("Prayer times", "نماز کے اوقات", "مواقيت الصلاة")],
    ["tasbih", word("Tasbih", "تسبیح", "التسبيح")],
    ["khatm", word("Khatm plan", "ختم کا منصوبہ", "خطة الختمة")],
    ["sky", word("Sky of Surahs", "سورتوں کا آسمان", "سماء السور")],
  ];
  const nav = [
    ["quran", d.quran],
    ["hadith", d.hadith],
    ["duas", d.duas],
    ["kalmas", d.kalmas],
    ["ask", d.ask],
  ];
  const mobile = [
    ["", d.home],
    ...nav,
    ["search", d.search],
    ["bookmarks", d.bookmarks],
    ["history", d.history],
    ["settings", d.settings],
    ...tools,
  ];
  const isActive = (p: string) =>
    p
      ? path.includes("/" + p)
      : path === `/${locale}` || path === `/${locale}/`;
  const activeDock = [
    "",
    "quran",
    "ask",
    "bookmarks",
    signedIn ? "profile" : "login",
  ].findIndex(isActive);
  const protectedIcon = (kind: "bookmarks" | "history") =>
    !signedIn ? (
      <LockKeyhole size={17} />
    ) : kind === "bookmarks" ? (
      <Bookmark size={17} />
    ) : (
      <History size={17} />
    );

  const toggleTheme = () => {
    const next = {
      ...prefs,
      theme: prefs.theme === "dark" ? ("light" as const) : ("dark" as const),
    };
    setPrefs(next);
    void save("preferences", "preferences", next);
  };
  const appearance =
    locale === "ur"
      ? "تھیم بدلیں"
      : locale === "ar"
        ? "تبديل المظهر"
        : "Toggle dark mode";
  return (
    <>
      <a className="skip-link" href="#main-content">
        {locale === "en"
          ? "Skip to content"
          : locale === "ur"
            ? "مواد پر جائیں"
            : "انتقل إلى المحتوى"}
      </a>
      <header ref={bar} className="site-header exa-nav">
        <div className="header-inner">
          <Link
            href={"/" + locale}
            className="brand"
            aria-label={d.brand + " · " + d.home}
          >
            <span className="seal" />
            <bdi>
              {locale === "ur" ? (
                <>
                  قرآن <span>ایکسا</span>
                </>
              ) : (
                <>
                  Quran <span>-EXA</span>
                </>
              )}
            </bdi>
          </Link>

          <nav className="desktop-nav" aria-label={d.home}>
            {nav.map(([p, t]) => (
              <Link
                key={p}
                href={`/${locale}/${p}`}
                aria-current={isActive(p) ? "page" : undefined}
                className={isActive(p) ? "active" : ""}
              >
                {p === "ask" && <span className="exa-ai nav-ai" aria-hidden />}
                <span>{t}</span>
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <button
              aria-label={appearance}
              aria-pressed={prefs.theme === "dark"}
              className="icon-button theme-key"
              onClick={toggleTheme}
            >
              {prefs.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link
              href={`/${locale}/search`}
              aria-label={d.search}
              className="icon-button"
            >
              <Search size={18} />
            </Link>
            <Link
              href={`/${locale}/bookmarks`}
              aria-label={
                !signedIn ? `${d.bookmarks} — ${d.signIn}` : d.bookmarks
              }
              className="icon-button desktop-protected-action"
            >
              {protectedIcon("bookmarks")}
            </Link>
            <Link
              href={`/${locale}/history`}
              aria-label={!signedIn ? `${d.history} — ${d.signIn}` : d.history}
              className="icon-button desktop-protected-action"
            >
              {protectedIcon("history")}
            </Link>
            <div className="language-picker">
              <Globe2 size={16} />
              <Choice
                label={d.interface}
                value={locale}
                onChange={(l) => {
                  window.location.href =
                    path.replace(/^\/(en|ur|ar)/, "/" + l) +
                    window.location.search;
                }}
                options={languageOptions(locale)}
              />
            </div>
            <Link
              href={`/${locale}/${signedIn ? "profile" : "login"}`}
              className="account-button"
              aria-label={signedIn ? d.account : d.signIn}
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  className="profile-avatar-img"
                  style={{ width: 28, height: 28, borderRadius: 9 }}
                  alt=""
                />
              ) : (
                <UserRound size={17} />
              )}
              <span>{signedIn ? d.account : d.signIn}</span>
            </Link>
            <Sheet>
              <SheetTrigger
                className="mobile-menu icon-button"
                aria-label={d.more}
              >
                <Menu size={20} />
              </SheetTrigger>
              <SheetContent
                side={locale === "en" ? "right" : "left"}
                className="mobile-sheet"
                dir={locale === "en" ? "ltr" : "rtl"}
              >
                <SheetTitle className="menu-title">
                  <span className="seal" />
                  {d.brand}
                </SheetTitle>
                <div className="sheet-lang">
                  <Globe2 size={17} />
                  <Choice
                    label={d.interface}
                    value={locale}
                    onChange={(l) => {
                      window.location.href =
                        path.replace(/^\/(en|ur|ar)/, "/" + l) +
                        window.location.search;
                    }}
                    options={languageOptions(locale)}
                  />
                </div>
                <nav>
                  {mobile.map(([p, t], i) => {
                    const Icon = icons[i];
                    return (
                      <SheetClose asChild key={p}>
                        <Link
                          href={`/${locale}/${p}`}
                          aria-current={isActive(p) ? "page" : undefined}
                          style={{ animationDelay: i * 28 + "ms" }}
                        >
                          {p === "ask" ? (
                            <span aria-hidden className="exa-ai nav-ai" />
                          ) : (
                            <Icon size={18} aria-hidden />
                          )}
                          {!signedIn &&
                            (p === "bookmarks" || p === "history") && (
                              <LockKeyhole size={14} />
                            )}
                          <span>{t}</span>
                        </Link>
                      </SheetClose>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className={chatting ? "main-container chat-main" : "main-container"}
        tabIndex={-1}
      >
        {children}
      </main>

      <nav className="mobile-dock" aria-label={d.home} data-tab={activeDock}>
        <Link
          aria-current={activeDock === 0 ? "page" : undefined}
          href={`/${locale}`}
          className={isActive("") ? "active" : ""}
        >
          <House />
          <span>{d.home}</span>
        </Link>
        <Link
          aria-current={activeDock === 1 ? "page" : undefined}
          href={`/${locale}/quran`}
          className={isActive("quran") ? "active" : ""}
        >
          <BookOpen />
          <span>{d.quran}</span>
        </Link>
        <Link
          aria-current={activeDock === 2 ? "page" : undefined}
          href={`/${locale}/ask`}
          className={isActive("ask") ? "active" : ""}
        >
          <span className="exa-ai nav-ai" aria-hidden />
          <span>{d.ask}</span>
        </Link>
        <Link
          aria-current={activeDock === 3 ? "page" : undefined}
          href={`/${locale}/bookmarks`}
          className={isActive("bookmarks") ? "active" : ""}
        >
          {signedIn ? <Bookmark /> : <LockKeyhole />}
          <span>{d.bookmarks}</span>
        </Link>
        <Link
          aria-current={activeDock === 4 ? "page" : undefined}
          href={`/${locale}/${signedIn ? "profile" : "login"}`}
          className={isActive(signedIn ? "profile" : "login") ? "active" : ""}
        >
          {profilePhoto ? (
            <img src={profilePhoto} className="dock-avatar" alt="" />
          ) : (
            <UserRound />
          )}
          <span>
            {signedIn
              ? d.account
              : locale === "en"
                ? "Sign in"
                : locale === "ur"
                  ? "داخل ہوں"
                  : "دخول"}
          </span>
        </Link>
      </nav>

      {!chatting && (
        <>
          <SelectionAsk locale={locale} />

          <footer>
            <div className="footer-top">
              <Link href={"/" + locale} className="brand">
                <span className="seal" />
                <bdi>
                  {locale === "ur" ? (
                    <>
                      قرآن <span>ایکسا</span>
                    </>
                  ) : (
                    <>
                      Quran <span>-EXA</span>
                    </>
                  )}
                </bdi>
              </Link>
              <span>{d.tagline}</span>
              <nav>
                {tools.map(([p, label]) => (
                  <Link key={p} href={`/${locale}/${p}`}>
                    {label}
                  </Link>
                ))}
                <Link href={`/${locale}/settings`}>{d.settings}</Link>
                <Link href={`/${locale}/kalmas`}>{d.kalmas}</Link>
                <Link href={`/${locale}/sources`}>{d.sourcePolicy}</Link>
                <Link href={`/${locale}/privacy`}>{d.privacy}</Link>
                <Link href={`/${locale}/terms`}>
                  {locale === "ur"
                    ? "استعمال کی شرائط"
                    : locale === "ar"
                      ? "شروط الخدمة"
                      : "Terms of Service"}
                </Link>
              </nav>
            </div>
            <div className="footer-bottom">
              <span>
                © {new Date().getFullYear()} {d.brand}
              </span>
              <span>{d.sourcePrivacy}</span>
            </div>
          </footer>
        </>
      )}
    </>
  );
}
