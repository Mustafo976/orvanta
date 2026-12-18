import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Globe2, Leaf, Droplets, Building2, ThermometerSun, BarChart3, ShieldCheck } from "lucide-react";
import { categories, publications } from "@/lib/data/research";

const pillars = [
  {
    icon: Globe2,
    title: "Observe",
    text: "Access satellite-derived views of Earth and examine how landscapes change across time and space.",
  },
  {
    icon: BarChart3,
    title: "Measure",
    text: "Use transparent indicators, documented sources, and reproducible methods to turn observations into evidence.",
  },
  {
    icon: ShieldCheck,
    title: "Interpret Responsibly",
    text: "Distinguish measurements from conclusions, and communicate uncertainty with scientific integrity.",
  },
];

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>> = {
  "forest-change": Leaf,
  "water-watch": Droplets,
  "urban-growth": Building2,
  "climate-insights": ThermometerSun,
};

export default function HomePage() {
  const featured = publications.slice(0, 2);

  return (
    <>
      {/* HERO */}
      <section className="relative bg-[#14283D] text-[#F2F0E8] overflow-hidden min-h-[78vh] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop"
            alt="Earth from space showing city lights and atmosphere"
            fill
            priority
            className="object-cover object-center opacity-45"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E1D2E] via-[#14283D]/80 to-[#14283D]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E1D2E]/70 via-transparent to-[#0E1D2E]/20" />
        </div>
        {/* subtle orbital ring */}
        <div className="absolute right-[-5%] top-1/2 -translate-y-1/2 w-[55vw] h-[55vw] max-w-[760px] max-h-[760px] border border-[#D7B875]/20 rounded-full pointer-events-none hidden md:block" />
        <div className="absolute right-[2%] top-1/2 -translate-y-1/2 w-[42vw] h-[42vw] max-w-[580px] max-h-[580px] border border-[#7FA6C5]/15 rounded-full pointer-events-none hidden md:block" />

        <div className="container-shell relative py-24 md:py-32">
          <div className="max-w-3xl">
            <p className="eyebrow mb-8 fade-up">Earth Intelligence &amp; Research</p>
            <h1 className="font-serif text-[42px] sm:text-[56px] md:text-[72px] leading-[1.06] tracking-[-0.02em] mb-8 fade-up-d1">
              Understand Our Planet.
              <span className="block text-[#D7B875]">Discover What Changes.</span>
            </h1>
            <p className="text-[17px] md:text-[20px] leading-8 text-[#D4DFE8] max-w-2xl mb-10 fade-up-d2">
              ORVANTA is an independent platform for exploring Earth&apos;s changing environment through satellite imagery, open data, and responsible scientific analysis.
            </p>
            <div className="flex flex-wrap gap-4 fade-up-d3">
              <Link href="/explore" className="btn-primary">
                Explore Earth <ArrowRight size={16} />
              </Link>
              <Link href="/research" className="btn-outline">
                Discover Our Research
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 bg-[#0E1D2E]/40 backdrop-blur-sm">
          <div className="container-shell py-5 flex flex-wrap gap-x-10 gap-y-3 text-[12px] tracking-[0.08em] uppercase text-[#B7C9D8]">
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D7B875]" />Open satellite data</span>
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D7B875]" />Transparent methods</span>
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#D7B875]" />Independent research</span>
          </div>
        </div>
      </section>

      {/* MISSION STRIP */}
      <section className="bg-[#F2F0E8] section-pad border-b border-[rgba(20,40,61,0.08)]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="eyebrow eyebrow-dark mb-6">Our Mission</p>
            <h2 className="font-serif text-[34px] md:text-[46px] leading-[1.15] text-[#14283D]">
              Seeing change clearly is the first step to understanding it.
            </h2>
          </div>
          <div className="lg:col-span-7 lg:pt-10">
            <p className="text-[17px] leading-8 text-[#3F5263] mb-6">
              Earth is constantly changing—forests shift, waters rise and recede, cities expand, and climate patterns evolve. Much of this change is visible from orbit, but raw imagery alone is not knowledge.
            </p>
            <p className="text-[17px] leading-8 text-[#3F5263] mb-8">
              ORVANTA brings satellite observations, environmental indicators, and careful interpretation together in one place. We focus on evidence, provenance, and limits—so every observation can be understood in context.
            </p>
            <Link href="/about" className="inline-flex items-center gap-2 text-[#14283D] font-semibold text-[14px] tracking-[0.02em] border-b border-[#D7B875] pb-1 hover:text-[#0E1D2E]">
              About our approach <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section className="bg-[#F2F0E8] pb-24">
        <div className="container-shell grid grid-cols-1 md:grid-cols-3 gap-0 border border-[rgba(20,40,61,0.1)] bg-white">
          {pillars.map((p, i) => (
            <div key={p.title} className={`p-10 ${i < pillars.length - 1 ? "md:border-r border-b md:border-b-0 border-[rgba(20,40,61,0.1)]" : ""}`}>
              <p.icon size={28} className="text-[#7FA6C5] mb-6" strokeWidth={1.5} />
              <h3 className="font-serif text-[24px] text-[#14283D] mb-3">{p.title}</h3>
              <p className="text-[15px] leading-7 text-[#526577]">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RESEARCH AREAS */}
      <section className="bg-[#14283D] text-[#F2F0E8] section-pad">
        <div className="container-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
            <div>
              <p className="eyebrow mb-6">Research Areas</p>
              <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.15] max-w-2xl">
                Four lenses on a changing planet.
              </h2>
            </div>
            <Link href="/research" className="inline-flex items-center gap-2 text-[#D7B875] font-semibold text-[14px] hover:text-[#e6d39a] shrink-0">
              View all areas <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-px bg-white/10 border border-white/10">
            {categories.map((cat) => {
              const Icon = iconMap[cat.slug] || Globe2;
              return (
                <Link
                  key={cat.slug}
                  href={`/research/${cat.slug}`}
                  className="group bg-[#14283D] p-8 hover:bg-[#18324c] transition-colors min-h-[260px] flex flex-col"
                >
                  <div className="flex items-center justify-between mb-8">
                    <Icon size={26} className="text-[#D7B875]" strokeWidth={1.5} />
                    <span className="text-[11px] tracking-[0.14em] uppercase text-[#8FA6BA]">0{categories.indexOf(cat) + 1}</span>
                  </div>
                  <h3 className="font-serif text-[26px] text-[#F2F0E8] mb-3 group-hover:text-[#D7B875] transition-colors">{cat.name}</h3>
                  <p className="text-[14px] leading-7 text-[#B7C9D8] mb-8 flex-1">{cat.description}</p>
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#D7B875]">
                    Explore area <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* INTERACTIVE PREVIEW */}
      <section className="section-pad bg-[#EBEAE4]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="relative">
            <div className="aspect-[4/3] bg-[#14283D] relative overflow-hidden border border-[rgba(20,40,61,0.15)]">
              <Image
                src="https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop"
                alt="Satellite view of Earth surface"
                fill
                className="object-cover opacity-80"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14283D]/70 to-transparent" />
              <div className="absolute top-6 left-6 bg-[#14283D]/85 backdrop-blur px-4 py-3 border border-white/10">
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#D7B875] mb-1">Live observation layer</p>
                <p className="text-[13px] text-[#F2F0E8]">NASA GIBS / MODIS NDVI</p>
              </div>
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#B9D3E5] mb-1">Example signal</p>
                  <p className="font-serif text-[28px] text-[#F2F0E8]">Vegetation Index (NDVI)</p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-5 bg-white border border-[rgba(20,40,61,0.1)] p-6 shadow-sm hidden sm:block max-w-[260px]">
              <p className="text-[11px] tracking-[0.14em] uppercase text-[#6A7C8D] mb-2">Data principle</p>
              <p className="text-[14px] leading-6 text-[#3F5263]">Every observation shows its source, date, method, and limitations.</p>
            </div>
          </div>
          <div>
            <p className="eyebrow eyebrow-dark mb-6">Explore Earth</p>
            <h2 className="font-serif text-[34px] md:text-[46px] leading-[1.15] text-[#14283D] mb-6">
              From pixels to understanding.
            </h2>
            <p className="text-[17px] leading-8 text-[#3F5263] mb-6">
              The ORVANTA explorer connects real satellite observations to clear visualizations. Select a location, choose a time range, and examine measured environmental signals—grounded in documented datasets.
            </p>
            <ul className="space-y-4 mb-10">
              {[
                "Real MODIS NDVI observations via NASA/ORNL DAAC",
                "Location and time-range comparison",
                "Map layers with source attribution",
                "Methodology and limitations shown with every result",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-[15px] text-[#3F5263]">
                  <span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-[#D7B875] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link href="/explore" className="btn-primary">
              Open the Explorer <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* LATEST RESEARCH */}
      <section className="section-pad bg-[#F2F0E8]">
        <div className="container-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
            <div>
              <p className="eyebrow eyebrow-dark mb-6">Research Library</p>
              <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.15] text-[#14283D] max-w-2xl">
                Research built on evidence.
              </h2>
            </div>
            <Link href="/library" className="inline-flex items-center gap-2 text-[#14283D] font-semibold text-[14px] border-b border-[#D7B875] pb-1">
              View all publications <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featured.map((pub) => (
              <Link key={pub.slug} href={`/library/${pub.slug}`} className="group bg-white border border-[rgba(20,40,61,0.1)] p-8 md:p-10 hover:border-[#7FA6C5] transition-colors">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6A7C8D]">
                    {pub.is_sample ? "Sample template" : "Publication"}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-[#D7B875]" />
                  <span className="text-[11px] tracking-[0.06em] text-[#6A7C8D]">{pub.analysis_period}</span>
                </div>
                <h3 className="font-serif text-[28px] leading-[1.25] text-[#14283D] mb-4 group-hover:text-[#1f3d5c]">
                  {pub.title}
                </h3>
                <p className="text-[15px] leading-7 text-[#526577] mb-8">{pub.summary}</p>
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#14283D]">
                  Read publication <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST / METHOD */}
      <section className="bg-[#0E1D2E] text-[#F2F0E8] section-pad">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-6">Principles</p>
            <h2 className="font-serif text-[34px] md:text-[44px] leading-[1.2] mb-6">
              Built for trust.
            </h2>
            <p className="text-[16px] leading-8 text-[#B9C9D8]">
              ORVANTA is designed as a scientific platform, not a content feed. We prioritize transparent sourcing, reproducible methods, and honest limits on what the data can support.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
            {[
              { title: "Data transparency", text: "Every dataset is named, dated, and attributed to its source." },
              { title: "Methodological clarity", text: "We document how indicators are calculated and compared." },
              { title: "Scientific integrity", text: "Observations are separated from interpretation. Uncertainty is stated." },
              { title: "Open by design", text: "Built on accessible Earth-observation data and clear, reproducible workflows." },
            ].map((v) => (
              <div key={v.title} className="border-t border-[#D7B875]/40 pt-5">
                <h3 className="font-serif text-[22px] mb-3 text-[#F2F0E8]">{v.title}</h3>
                <p className="text-[14px] leading-7 text-[#B7C9D8]">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#D7B875] text-[#14283D] py-20">
        <div className="container-shell flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h2 className="font-serif text-[34px] md:text-[44px] leading-[1.15] mb-4">Start observing Earth.</h2>
            <p className="text-[17px] leading-7 text-[#2C3E50] max-w-2xl">
              Explore public satellite data, read research, and build your own observations. No account required to begin.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 shrink-0">
            <Link href="/explore" className="inline-flex items-center gap-2 bg-[#14283D] text-[#F2F0E8] px-7 py-4 text-[13px] font-bold tracking-[0.08em] uppercase hover:bg-[#0E1D2E] transition-colors">
              Explore Earth <ArrowRight size={16} />
            </Link>
            <Link href="/library" className="inline-flex items-center gap-2 border border-[#14283D]/40 text-[#14283D] px-7 py-4 text-[13px] font-bold tracking-[0.08em] uppercase hover:bg-[#14283D]/5 transition-colors">
              Read Research
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
