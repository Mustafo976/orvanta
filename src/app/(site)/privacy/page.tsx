import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]">
        <div className="container-shell py-14 md:py-20 max-w-4xl">
          <p className="eyebrow mb-5">{tr("legal.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{tr("legal.privacy")}</h1>
          <p className="text-[#41524a] leading-8">{tr("legal.privacyIntro")}</p>
        </div>
      </section>
      <section className="section-pad">
        <div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#41524a]">
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.whoWeAre")}</h2><p>{tr("legal.whoWeAreBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.dataWeCollect")}</h2><ul className="list-disc ps-5 space-y-2"><li><strong className="text-[#1c2b24]">{tr("legal.accountDataLabel")}</strong> {tr("legal.accountDataBody")}</li><li><strong className="text-[#1c2b24]">{tr("legal.researchDataLabel")}</strong> {tr("legal.researchDataBody")}</li><li><strong className="text-[#1c2b24]">{tr("legal.technicalDataLabel")}</strong> {tr("legal.technicalDataBody")}</li><li><strong className="text-[#1c2b24]">{tr("legal.locationDataLabel")}</strong> {tr("s.privacy")}</li></ul></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.howWeUse")}</h2><p>{tr("legal.howWeUseBody")}</p><p>{tr("y.localOnly")}</p><p>{tr("o.cardPrivacy")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.storageThirdParties")}</h2><p>{tr("legal.storageThirdPartiesBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("x.rightsT")}</h2><p>{tr("x.rights")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("x.ageT")}</h2><p>{tr("x.age")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.yourChoices")}</h2><p>{tr("legal.yourChoicesBody")}</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#1c2b24] mb-3">{tr("legal.importantNotice")}</h2><p>{tr("legal.importantNoticeBody")}</p></div>
        </div>
      </section>
    </div>
  );
}
