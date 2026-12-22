import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]">
        <div className="container-shell py-14 md:py-20 max-w-4xl">
          <p className="eyebrow mb-5">{tr("legal.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.privacy")}</h1>
          <p className="text-[#b7c9da] leading-8">{tr("legal.privacyIntro")}</p>
        </div>
      </section>
      <section className="section-pad">
        <div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#c5d6e6]">
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.whoWeAre")}</h2><p>{tr("legal.whoWeAreBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.dataWeCollect")}</h2><ul className="list-disc ps-5 space-y-2"><li><strong className="text-[#eef3f8]">{tr("legal.accountDataLabel")}</strong> {tr("legal.accountDataBody")}</li><li><strong className="text-[#eef3f8]">{tr("legal.researchDataLabel")}</strong> {tr("legal.researchDataBody")}</li><li><strong className="text-[#eef3f8]">{tr("legal.technicalDataLabel")}</strong> {tr("legal.technicalDataBody")}</li><li><strong className="text-[#eef3f8]">{tr("legal.locationDataLabel")}</strong> {tr("legal.locationDataBody")}</li></ul></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.howWeUse")}</h2><p>{tr("legal.howWeUseBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.storageThirdParties")}</h2><p>{tr("legal.storageThirdPartiesBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.yourChoices")}</h2><p>{tr("legal.yourChoicesBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.importantNotice")}</h2><p>{tr("legal.importantNoticeBody")}</p></div>
        </div>
      </section>
    </div>
  );
}
