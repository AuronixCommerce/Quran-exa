import type { Metadata } from "next";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/noto-sans-arabic/wght.css";
import "@fontsource/amiri-quran/arabic.css";
import "./ui.css";
import "./sakinah.css";
import "./study.css";
import "./compact.css";
import "./journey.css";
import "./conversation.css";
import "./studio.css";
import "./reading.css";
import "./companion.css";
import "./chamber.css";
export const metadata: Metadata = {
  metadataBase: new URL("https://quran-exa.auronixcommerce.com"),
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
      lang={lang}
      dir={lang === "en" ? "ltr" : "rtl"}
      suppressHydrationWarning
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
