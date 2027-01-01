import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/quranexa/site-origin";
import "./ui.css";
import "./sakinah.css";
import "./study.css";
import "./compact.css";
import "./journey.css";
import "./conversation.css";
import "./studio.css";
import { Manrope, Noto_Sans_Arabic } from "next/font/google";
const latin = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--latin",
});
const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  variable: "--arabic-ui",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Quran -EXA — Ask. Read. Understand.",
  description:
    "Read the Quran in Arabic, English and Urdu. Explore source-grounded Islamic knowledge with Quran -EXA.",
  other: {
    google: "notranslate",
  },
  icons: {
    icon: "/brand/rosette.svg",
    shortcut: "/brand/rosette.svg",
    apple: "/brand/rosette.svg",
  },
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale?: string }>;
}>) {
  const { locale } = await params;
  const lang = locale && ["en", "ur", "ar"].includes(locale) ? locale : "en";
  return (
    <html
      className={latin.variable + " " + arabic.variable}
      lang={lang}
      dir={lang === "en" ? "ltr" : "rtl"}
      suppressHydrationWarning
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
