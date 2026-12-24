import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { EraseButton } from "@/components/legal/EraseButton";
import { getLocale } from "@/lib/i18n/server";
import { LEGAL } from "@/lib/i18n/legal";
import { PRIVACY_EXTRA } from "@/lib/i18n/legal-extra";
import { t } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function Page() {
  const locale = await getLocale();
  const text = LEGAL[locale];
  return (
    <LegalPage eyebrow={t(locale, "legal.eyebrow")} title={t(locale, "legal.privacy")} note={`${text.updated}. ${text.review}`} sections={[...text.privacy, ...PRIVACY_EXTRA[locale]]}>
      <EraseButton />
    </LegalPage>
  );
}
