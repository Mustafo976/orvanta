import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Terms of Service" };
export default async function TermsPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">Legal</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.terms")}</h1><p className="text-[#b7c9da] leading-8">{tr("legal.termsIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#c5d6e6]">
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.usePlatform")}</h2><p>ORVANTA provides Earth observation tools and research workflows for informational and educational purposes. You may use it lawfully and responsibly. Do not attempt to disrupt, abuse, or access data you do not own.</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.scientificDisclaimer")}</h2><p>Observations are based on third-party datasets and automated calculations. They may contain uncertainty, gaps, or errors. ORVANTA does not provide certified environmental, legal, or emergency assessments. Users are responsible for independent verification before making decisions.</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.accountsContent")}</h2><p>You are responsible for your account activity. You retain rights to content you create (notes/projects/reports) and grant ORVANTA the limited right to store/process it to provide the service. Public publishing features, if enabled later, will require explicit user action.</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.availability")}</h2><p>The service is provided “as is” and may change. External data sources may be unavailable or change without notice.</p></div>
      </div></section>
    </div>
  );
}
