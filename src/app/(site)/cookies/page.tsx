import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Cookie Policy" };
export default async function CookiesPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">{tr("legal.eyebrow")}</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{tr("legal.cookies")}</h1><p className="text-[#41524a] leading-8">{tr("legal.cookiesIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#41524a]">
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.essential")}</h2><p>{tr("legal.essentialBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.functionalPrefs")}</h2><p>{tr("legal.functionalPrefsBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.analyticsMarketing")}</h2><p>{tr("legal.analyticsMarketingBody")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.managing")}</h2><p>{tr("legal.managingBody")}</p></div>
      </div></section>
    </div>
  );
}
