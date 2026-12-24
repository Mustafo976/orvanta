import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { CONTACT_EMAIL } from "@/lib/config";
import { getLocale } from "@/lib/i18n/server";
import { LEGAL } from "@/lib/i18n/legal";
import { t } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const locale = await getLocale();
  const text = LEGAL[locale];
  return (
    <LegalPage eyebrow={t(locale, "legal.contactEyebrow")} title={t(locale, "legal.contact")} sections={text.contact}>
      <div className="space-panel p-7">
        {CONTACT_EMAIL
          ? <p><a className="text-[#8a5a00] underline break-all" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
          : <p><strong>{text.noEmail}</strong></p>}
      </div>
    </LegalPage>
  );
}
