import Link from "next/link";
import { ArrowRight, Leaf, Droplets, Building2, ThermometerSun } from "lucide-react";
import { categories } from "@/lib/data/research";
import type { Metadata } from "next";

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

export default function ResearchPage() {
  return (
    <>
      <section className="bg-[#14283D] text-[#F2F0E8] py-20 md:py-28">
        <div className="container-shell">
          <p className="eyebrow mb-6">Research Areas</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] max-w-4xl mb-6">
            Four lenses on a changing planet.
          </h1>
          <p className="text-[18px] leading-8 text-[#C9D8E5] max-w-2xl">
            ORVANTA organizes its work around four environmental domains. Each area combines satellite observations, documented methods, and careful interpretation.
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#F2F0E8]">
        <div className="container-shell">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {categories.map((cat, i) => {
              const Icon = iconMap[cat.slug] || Leaf;
              return (
                <Link
                  key={cat.slug}
                  href={`/research/${cat.slug}`}
                  className="group bg-white border border-[rgba(20,40,61,0.1)] p-10 hover:border-[#7FA6C5] transition-all"
                >
                  <div className="flex items-start justify-between gap-4 mb-8">
                    <div className="w-14 h-14 bg-[#F2F0E8] flex items-center justify-center">
                      <Icon size={28} className="text-[#14283D]" strokeWidth={1.4} />
                    </div>
                    <span className="text-[12px] tracking-[0.16em] uppercase text-[#7A8A99]">0{i + 1}</span>
                  </div>
                  <h2 className="font-serif text-[32px] text-[#14283D] mb-4 group-hover:text-[#1f3d5c]">{cat.name}</h2>
                  <p className="text-[16px] leading-8 text-[#4F6272] mb-8">{cat.description}</p>
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.04em] text-[#14283D] border-b border-[#D7B875] pb-1">
                    Explore {cat.name.toLowerCase()} <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white border-t border-[rgba(20,40,61,0.08)] py-16">
        <div className="container-shell max-w-4xl">
          <p className="eyebrow eyebrow-dark mb-5">A note on scope</p>
          <p className="text-[16px] leading-8 text-[#445565]">
            ORVANTA&apos;s research areas define the platform&apos;s focus, not completed claims. Where an area page includes a live observation workflow (such as vegetation/NDVI in Explore Earth), results are generated from real data at the time of analysis. Where workflows are still being developed, the page states that clearly. We do not publish fabricated findings.
          </p>
        </div>
      </section>
    </>
  );
}
