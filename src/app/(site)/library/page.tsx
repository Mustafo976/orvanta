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
      <section className="relative overflow-hidden bg-[#071425] text-[#eef3f8] py-20 md:py-28 border-b border-[rgba(127,212,230,0.12)]">
        <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(1px 1px at 15% 30%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 45% 65%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 75% 25%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 88% 60%, rgba(255,255,255,0.35), transparent), radial-gradient(ellipse 700px 360px at 80% 40%, rgba(46,120,180,0.18), transparent 70%), linear-gradient(180deg, #09182a 0%, #060d18 100%)'}} />
        <div className="container-shell relative">
          <p className="eyebrow mb-6">{tr("library.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] max-w-4xl mb-6">
            {tr("library.heroTitle")}
          </h1>
          <p className="text-[18px] leading-8 text-[#c5d7e8] max-w-2xl">
            {tr("library.heroText")}
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#060d18]">
        <div className="container-shell">
          <div className="space-y-6">
            {publications.map((pub) => (
              <Link
                key={pub.slug}
                href={`/library/${pub.slug}`}
                className="group block bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-8 md:p-10 hover:border-[#7fd4e6] transition-colors"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-3">
                    <div className="flex flex-wrap gap-x-3 gap-y-2 items-center mb-3">
                      <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc]">
                        {pub.is_sample ? tr("home.sampleTemplate") : tr("home.publication")}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#93a8bc]">{formatDate(pub.published_at)}</p>
                    <p className="text-[13px] text-[#93a8bc] mt-1">{pub.author}</p>
                  </div>
                  <div className="lg:col-span-9">
                    <h2 className="font-serif text-[28px] md:text-[34px] leading-[1.2] text-[#eef3f8] mb-4 group-hover:text-[#c8edf5]">
                      {pub.title}
                    </h2>
                    <p className="text-[16px] leading-8 text-[#a9bfd2] mb-5 max-w-3xl">{pub.summary}</p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#93a8bc] mb-6">
                      <span><span className="text-[#8fa4b8]">{tr("library.region")}</span> {pub.region}</span>
                      <span><span className="text-[#8fa4b8]">{tr("library.period")}</span> {pub.analysis_period}</span>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#eef3f8]">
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
