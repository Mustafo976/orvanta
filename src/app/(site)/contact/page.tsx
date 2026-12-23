import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Contact" };
// Set NEXT_PUBLIC_CONTACT_EMAIL to a mailbox you really read; until then requests go to GitHub.
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const ISSUES = "https://github.com/Mustafo976/orvanta/issues";

export default async function ContactPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">{tr("legal.contactEyebrow")}</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{tr("legal.contact")}</h1><p className="text-[#41524a] leading-8">{tr("legal.contactIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#41524a]">
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#1c2b24] mb-2">{EMAIL ? tr("legal.email") : "GitHub"}</h2><p><a className="text-[#8a5a00] underline break-all" href={EMAIL ? `mailto:${EMAIL}` : ISSUES}>{EMAIL || ISSUES}</a></p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#1c2b24] mb-2">{tr("legal.dataPrivacyRequests")}</h2><p>{tr("legal.contactRequestBody")}</p></div>
      </div></section>
    </div>
  );
}
