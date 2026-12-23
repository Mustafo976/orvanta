import Link from "next/link";
import { ArrowRight, Leaf, Droplets, Building2, ThermometerSun } from "lucide-react";
import { categories } from "@/lib/data/research";
import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";

export const metadata: Metadata = {
  title: "Research Areas",
  description: "Explore ORVANTA's four research areas: Forest Change, Water Watch, Urban Growth, and Climate Insights.",
};

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>> = {
  "forest-change": Leaf,
  "water-watch": Droplets,
  "urban-growth": Building2,
  "climate-insights": ThermometerSun,
};

export default async function ResearchPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);

  return (
    <>
      <section className="relative overflow-hidden bg-[#eef5f0] text-[#1c2b24] py-20 md:py-28 border-b border-[#dbe5df]">
                <div className="container-shell relative">
          <p className="eyebrow mb-6">{tr("research.eyebrow")}</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] max-w-4xl mb-6">
            {tr("research.heroTitle")}
          </h1>
          <p className="text-[18px] leading-8 text-[#41524a] max-w-2xl">
            {tr("research.heroText")}
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#f4f8f5]">
        <div className="container-shell">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {categories.map((cat, i) => {
              const Icon = iconMap[cat.slug] || Leaf;
              return (
                <Link
                  key={cat.slug}
                  href={`/research/${cat.slug}`}
                  className="group bg-white backdrop-blur border border-[#dbe5df] p-10 hover:border-[#8a5a00] transition-all"
                >
                  <div className="flex items-start justify-between gap-4 mb-8">
                    <div className="w-14 h-14 bg-[#f4f8f5] flex items-center justify-center">
                      <Icon size={28} className="text-[#1c2b24]" strokeWidth={1.4} />
                    </div>
                    <span className="text-[12px] tracking-[0.16em] uppercase text-[#5f7268]">0{i + 1}</span>
                  </div>
                  <h2 className="font-serif text-[32px] text-[#1c2b24] mb-4 group-hover:text-[#8a5a00]">{tr(`research.cat.${cat.slug}.name`)}</h2>
                  <p className="text-[16px] leading-8 text-[#4f6158] mb-8">{tr(`research.cat.${cat.slug}.description`)}</p>
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.04em] text-[#1c2b24] border-b border-[#8a5a00] pb-1">
                    {tr("research.explore")} {tr(`research.cat.${cat.slug}.name`)} <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white backdrop-blur border-t border-[#dbe5df] py-16">
        <div className="container-shell max-w-4xl">
          <p className="eyebrow eyebrow-dark mb-5">{tr("research.noteScopeTitle")}</p>
          <p className="text-[16px] leading-8 text-[#41524a]">
            {tr("research.noteScopeText")}
          </p>
        </div>
      </section>
    </>
  );
}
