import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLocale } from "@/lib/i18n/server";
import { LEGAL } from "@/lib/i18n/legal";
import { t } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Cookie Policy" };

export default async function Page() {
  const locale = await getLocale();
  const text = LEGAL[locale];
  return (
    <LegalPage eyebrow={t(locale, "legal.eyebrow")} title={t(locale, "legal.cookies")} note={`${text.updated}. ${text.review}`} sections={text.cookies}></LegalPage>
  );
}
