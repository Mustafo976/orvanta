import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About ORVANTA",
  description: "Learn about ORVANTA's mission, vision, and principles for transparent Earth-observation research.",
};

export default async function AboutPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <>
      <section className="relative overflow-hidden bg-[#eef5f0] text-[#1c2b24] py-20 md:py-28 border-b border-[#dbe5df]">
                <div className="container-shell relative max-w-5xl">
          <p className="eyebrow mb-6">{tr("about.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] mb-8 max-w-4xl">
            {tr("about.heroTitle")}
          </h1>
          <p className="text-[20px] leading-9 text-[#41524a] max-w-3xl">
            {tr("about.heroText")}
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#f4f8f5]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-5">{tr("about.mission")}</p>
            <h2 className="font-serif text-[34px] text-[#1c2b24] leading-[1.2]">
              {tr("about.missionTitle")}
            </h2>
          </div>
          <div className="lg:col-span-8 prose-note text-[17px]">
            <p>{tr("about.missionP1")}</p>
            <p>{tr("about.missionP2")}</p>
            <p>{tr("about.missionP3")}</p>
          </div>
        </div>
      </section>

      <section className="space-bg section-pad border-y border-[#dbe5df]">
        <div className="container-shell grid grid-cols-1 md:grid-cols-2 gap-14">
          <div>
            <p className="eyebrow mb-5">{tr("about.vision")}</p>
            <h2 className="font-serif text-[32px] text-[#1c2b24] mb-5 leading-[1.2]">{tr("about.visionTitle")}</h2>
            <p className="text-[16px] leading-8 text-[#41524a]">{tr("about.visionText")}</p>
          </div>
          <div>
            <p className="eyebrow mb-5">{tr("about.independence")}</p>
            <h2 className="font-serif text-[32px] text-[#1c2b24] mb-5 leading-[1.2]">{tr("about.independenceTitle")}</h2>
            <p className="text-[16px] leading-8 text-[#41524a]">{tr("about.independenceText")}</p>
          </div>
        </div>
      </section>

      <section className="section-pad bg-[#f4f8f5]">
        <div className="container-shell">
          <p className="eyebrow mb-5">{tr("about.principles")}</p>
          <h2 className="font-serif text-[36px] md:text-[44px] text-[#1c2b24] mb-14 max-w-3xl leading-[1.15]">{tr("about.principlesTitle")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="border-t border-[#8a5a00]/30 pt-6">
                <h3 className="font-serif text-[24px] text-[#1c2b24] mb-3">{tr(`about.principle${n}Title`)}</h3>
                <p className="text-[15px] leading-8 text-[#4f6158]">{tr(`about.principle${n}Text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#eef5f0] text-[#1c2b24] py-20 border-t border-[#dbe5df]">
        <div className="container-shell flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h2 className="font-serif text-[34px] md:text-[42px] mb-4">{tr("about.exploreTitle")}</h2>
            <p className="text-[17px] leading-7 text-[#41524a] max-w-2xl">{tr("about.exploreText")}</p>
          </div>
          <Link href="/" className="btn-primary shrink-0">{tr("nav.workspace")} <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
