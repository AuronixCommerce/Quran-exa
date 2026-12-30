import type { Metadata } from "next";
import "./ui.css";
import "./sakinah.css";
import "./study.css";

export const metadata: Metadata = {
  title: "Quran -EXA — Ask. Read. Understand.",
  description: "Read the Quran in Arabic, English and Urdu. Explore source-grounded Islamic knowledge with Quran -EXA.",
  other: {
    "google": "notranslate",
  },
  icons: {
    icon: "/brand/rosette.svg",
    shortcut: "/brand/rosette.svg",
    apple: "/brand/rosette.svg",
  },
};

export default async function RootLayout({
  children, params,
}: Readonly<{
  children: React.ReactNode; params: Promise<{locale?: string}>;
}>) {
  const {locale} = await params;
  const lang = locale && ["en","ur","ar"].includes(locale) ? locale : "en";
  return (
    <html lang={lang} dir={lang === "en" ? "ltr" : "rtl"} suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
