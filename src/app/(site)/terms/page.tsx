import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Terms of Service" };
export default async function TermsPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">{tr("legal.eyebrow")}</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{tr("legal.terms")}</h1><p className="text-[#41524a] leading-8">{tr("legal.termsIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#41524a]">
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.usePlatform")}</h2><p>{tr("legal.usePlatformBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.scientificDisclaimer")}</h2><p>{tr("legal.scientificDisclaimerBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.accountsContent")}</h2><p>{tr("legal.accountsContentBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.availability")}</h2><p>{tr("legal.availabilityBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("x.rulesT")}</h2><p>{tr("x.rules")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("x.mapsT")}</h2><p>{tr("x.maps")}</p></div>
        <div className="space-panel p-7"><p>{tr("x.emergency")}</p></div>
      </div></section>
    </div>
  );
}
