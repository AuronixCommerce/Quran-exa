import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmailAction } from "@/components/quranexa/email-action";

export const metadata: Metadata = {
  title: "Secure account action — Quran -EXA",
  description: "Securely manage your Quran -EXA account.",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ur" && locale !== "ar") notFound();
  return <EmailAction locale={locale} />;
}
