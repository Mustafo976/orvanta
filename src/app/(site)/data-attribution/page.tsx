import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Data & Attribution" };
export default async function DataAttributionPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">{tr("legal.transparency")}</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.data")}</h1><p className="text-[#b7c9da] leading-8">{tr("legal.dataIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#c5d6e6]">
        {[
          [tr("legal.sourceGibs"), tr("legal.sourceGibsDesc")],
          [tr("legal.sourceOrnl"), tr("legal.sourceOrnlDesc")],
          [tr("legal.sourcePower"), tr("legal.sourcePowerDesc")],
          [tr("legal.sourceOsm"), tr("legal.sourceOsmDesc")],
          [tr("legal.sourceEsri"), tr("legal.sourceEsriDesc")],
        ].map(([name,desc])=> (
          <div key={name} className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{name}</h2><p>{desc}</p></div>
        ))}
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{tr("legal.limitations")}</h2><p>{tr("legal.limitationsBody")}</p></div>
      </div></section>
    </div>
  );
}
