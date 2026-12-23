import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publications } from "@/lib/data/research";
import { intlLocale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Research Library",
  description: "ORVANTA research publications, methods notes, and observation templates grounded in real Earth-observation data.",
};

export default async function LibraryPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  const formatDate = (value: string) => new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium" }).format(new Date(`${value}T00:00:00Z`));

  return (
    <>
      <section className="relative overflow-hidden bg-[#eef5f0] text-[#1c2b24] py-20 md:py-28 border-b border-[#dbe5df]">
                <div className="container-shell relative">
          <p className="eyebrow mb-6">{tr("library.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] max-w-4xl mb-6">
            {tr("library.heroTitle")}
          </h1>
          <p className="text-[18px] leading-8 text-[#41524a] max-w-2xl">
            {tr("library.heroText")}
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#f4f8f5]">
        <div className="container-shell">
          <div className="space-y-6">
            {publications.map((pub) => (
              <Link
                key={pub.slug}
                href={`/library/${pub.slug}`}
                className="group block bg-white backdrop-blur border border-[#dbe5df] p-8 md:p-10 hover:border-[#8a5a00] transition-colors"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-3">
                    <div className="flex flex-wrap gap-x-3 gap-y-2 items-center mb-3">
                      <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#5f7268]">
                        {pub.is_sample ? tr("home.sampleTemplate") : tr("home.publication")}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#5f7268]">{formatDate(pub.published_at)}</p>
                    <p className="text-[13px] text-[#5f7268] mt-1">{pub.author}</p>
                  </div>
                  <div className="lg:col-span-9">
                    <h2 className="font-serif text-[28px] md:text-[34px] leading-[1.2] text-[#1c2b24] mb-4 group-hover:text-[#8a5a00]">
                      {pub.title}
                    </h2>
                    <p className="text-[16px] leading-8 text-[#4f6158] mb-5 max-w-3xl">{pub.summary}</p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#5f7268] mb-6">
                      <span><span className="text-[#5f7268]">{tr("library.region")}</span> {pub.region}</span>
                      <span><span className="text-[#5f7268]">{tr("library.period")}</span> {pub.analysis_period}</span>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1c2b24]">
                      {tr("library.readPublication")} <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
