import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Globe2, Leaf, Droplets, Building2, ThermometerSun, BarChart3, ShieldCheck, Satellite, Radar } from "lucide-react";
import { categories, publications } from "@/lib/data/research";

const pillars = [
  { icon: Globe2, title: "Observe", text: "Access satellite-derived views of Earth and examine how landscapes change across time and space." },
  { icon: BarChart3, title: "Measure", text: "Use transparent indicators, documented sources, and reproducible methods to turn observations into evidence." },
  { icon: ShieldCheck, title: "Interpret Responsibly", text: "Distinguish measurements from conclusions, and communicate uncertainty with scientific integrity." },
];

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>> = {
  "forest-change": Leaf, "water-watch": Droplets, "urban-growth": Building2, "climate-insights": ThermometerSun,
};

export default function HomePage() {
  const featured = publications.slice(0, 2);
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden min-h-[88vh] flex items-center bg-[#060d18]">
        <div className="absolute inset-0">
          <Image src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop" alt="Earth from space showing city lights and atmosphere" fill priority className="object-cover object-center opacity-40" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040a14] via-[#081321]/82 to-[#081321]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-[#060d18]/30" />
          <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(1px 1px at 10% 20%, rgba(255,255,255,0.8), transparent), radial-gradient(1px 1px at 30% 65%, rgba(255,255,255,0.5), transparent), radial-gradient(1px 1px at 55% 15%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 75% 45%, rgba(255,255,255,0.35), transparent), radial-gradient(1px 1px at 88% 25%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 92% 70%, rgba(255,255,255,0.4), transparent)'}} />
        </div>
        {/* orbital rings */}
        <div className="absolute right-[-4%] top-1/2 -translate-y-1/2 w-[58vw] h-[58vw] max-w-[820px] max-h-[820px] border border-[#7fd4e6]/15 rounded-full pointer-events-none hidden md:block" />
        <div className="absolute right-[3%] top-1/2 -translate-y-1/2 w-[42vw] h-[42vw] max-w-[590px] max-h-[590px] border border-[#d7b875]/15 rounded-full pointer-events-none hidden md:block" />
        <div className="absolute right-[10%] top-1/2 -translate-y-1/2 w-[26vw] h-[26vw] max-w-[360px] max-h-[360px] border border-[#7fd4e6]/10 rounded-full pointer-events-none hidden md:block" />
        <div className="absolute right-[18%] top-[28%] w-2 h-2 rounded-full bg-[#d7b875] shadow-[0_0_18px_rgba(215,184,117,0.9)] hidden md:block" />

        <div className="container-shell relative py-24 md:py-32">
          <div className="max-w-3xl">
            <p className="eyebrow mb-8 fade-up">Earth Intelligence &amp; Research</p>
            <h1 className="font-serif text-[44px] sm:text-[58px] md:text-[76px] leading-[1.04] tracking-[-0.02em] mb-8 fade-up-d1 text-[#f3f7fb]">
              Understand Our Planet.
              <span className="block text-[#9fd3e2]">Discover What Changes.</span>
            </h1>
            <p className="text-[17px] md:text-[20px] leading-8 text-[#c5d8ea] max-w-2xl mb-10 fade-up-d2">
              ORVANTA is an independent platform for exploring Earth&apos;s changing environment through satellite imagery, open data, and responsible scientific analysis.
            </p>
            <div className="flex flex-wrap gap-4 fade-up-d3">
              <Link href="/explore" className="btn-primary">Explore Earth <ArrowRight size={16} /></Link>
              <Link href="/research" className="btn-outline">Discover Our Research</Link>
            </div>
            <div className="mt-14 grid grid-cols-2 sm:grid-cols-3 gap-6 max-w-xl fade-up-d4">
              {[{k:'Data sources',v:'NASA MODIS / GIBS / POWER'},{k:'Analysis mode',v:'Real-time observation'},{k:'Access',v:'Open for guests'}].map(s=>(
                <div key={s.k} className="border-l border-[#7fd4e6]/30 pl-4">
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#8fa9bf] mb-1">{s.k}</p>
                  <p className="text-[13px] text-[#e6eff7]">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 border-t border-[rgba(127,212,230,0.12)] bg-[#081321]/45 backdrop-blur-md">
          <div className="container-shell py-5 flex flex-wrap gap-x-10 gap-y-3 text-[12px] tracking-[0.08em] uppercase text-[#a9bfd4]">
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#7fd4e6] shadow-[0_0_10px_rgba(127,212,230,0.8)]" />Open satellite data</span>
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#7fd4e6] shadow-[0_0_10px_rgba(127,212,230,0.8)]" />Transparent methods</span>
            <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#7fd4e6] shadow-[0_0_10px_rgba(127,212,230,0.8)]" />Independent research</span>
          </div>
        </div>
      </section>

      {/* MISSION */}
      <section className="space-bg section-pad border-b border-[rgba(127,212,230,0.1)]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-6">Our Mission</p>
            <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.12] text-[#f0f5fa]">Seeing change clearly is the first step to understanding it.</h2>
          </div>
          <div className="lg:col-span-7 lg:pt-10">
            <p className="text-[17px] leading-8 text-[#b7c9da] mb-6">Earth is constantly changing—forests shift, waters rise and recede, cities expand, and climate patterns evolve. Much of this change is visible from orbit, but raw imagery alone is not knowledge.</p>
            <p className="text-[17px] leading-8 text-[#b7c9da] mb-8">ORVANTA brings satellite observations, environmental indicators, and careful interpretation together in one place. We focus on evidence, provenance, and limits—so every observation can be understood in context.</p>
            <Link href="/about" className="inline-flex items-center gap-2 text-[#9fd3e2] font-semibold text-[14px] tracking-[0.02em] border-b border-[#7fd4e6]/50 pb-1 hover:text-[#c8edf5]">About our approach <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section className="bg-[#081321] pb-24 pt-0">
        <div className="container-shell grid grid-cols-1 md:grid-cols-3 gap-6 -mt-0">
          {pillars.map((p) => (
            <div key={p.title} className="space-panel p-10">
              <p.icon size={28} className="text-[#7fd4e6] mb-6" strokeWidth={1.5} />
              <h3 className="font-serif text-[24px] text-[#f0f5fa] mb-3">{p.title}</h3>
              <p className="text-[15px] leading-7 text-[#a9bfd2]">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE PLATFORM PREVIEW */}
      <section className="section-pad bg-[#060d18] border-y border-[rgba(127,212,230,0.1)]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="relative">
            <div className="space-panel p-3 glow-line">
              <div className="aspect-[4/3] bg-[#0a1a2d] relative overflow-hidden border border-[rgba(127,212,230,0.12)]">
                <Image src="https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop" alt="Satellite view of Earth surface" fill className="object-cover opacity-70" sizes="(max-width: 1024px) 100vw, 50vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060d18]/80 via-transparent to-[#060d18]/20" />
                <div className="absolute top-5 left-5 space-panel-soft px-4 py-3">
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#9fd3e2] mb-1">Live observation layer</p>
                  <p className="text-[13px] text-[#eef3f8]">NASA GIBS / MODIS NDVI</p>
                </div>
                <div className="absolute top-5 right-5 flex items-center gap-2 space-panel-soft px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#5ee39a] shadow-[0_0_10px_rgba(94,227,154,0.9)]" />
                  <span className="text-[11px] text-[#d6e6f5]">Real data active</span>
                </div>
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] tracking-[0.14em] uppercase text-[#9fd3e2] mb-1">Primary signal</p>
                    <p className="font-serif text-[30px] text-[#f0f5fa]">Vegetation Index (NDVI)</p>
                  </div>
                  <div className="hidden sm:block space-panel-soft px-4 py-3">
                    <p className="text-[10px] tracking-[0.14em] uppercase text-[#8fa9bf] mb-1">Source</p>
                    <p className="text-[12px] text-[#dbe8f4]">NASA / ORNL DAAC</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div>
            <p className="eyebrow mb-6">Explore Earth</p>
            <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.12] text-[#f0f5fa] mb-6">From pixels to understanding.</h2>
            <p className="text-[17px] leading-8 text-[#b7c9da] mb-8">The ORVANTA explorer connects real satellite observations to clear visualizations. Select a location, choose a time range, and examine measured environmental signals—grounded in documented datasets.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              {[{icon:Satellite,t:'Real satellite layers'},{icon:Radar,t:'NDVI time-series analysis'},{icon:Globe2,t:'Location-based observation'},{icon:BarChart3,t:'Transparent methodology'}].map(item=>(
                <div key={item.t} className="flex gap-3 items-start p-4 bg-[rgba(127,212,230,0.04)] border border-[rgba(127,212,230,0.1)]">
                  <item.icon size={18} className="text-[#7fd4e6] mt-0.5 shrink-0" />
                  <span className="text-[14px] text-[#c8d9e8]">{item.t}</span>
                </div>
              ))}
            </div>
            <Link href="/explore" className="btn-primary">Open the Explorer <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* RESEARCH AREAS */}
      <section className="space-bg section-pad">
        <div className="container-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
            <div>
              <p className="eyebrow mb-6">Research Areas</p>
              <h2 className="font-serif text-[34px] md:text-[50px] leading-[1.12] max-w-2xl text-[#f0f5fa]">Four lenses on a changing planet.</h2>
            </div>
            <Link href="/research" className="inline-flex items-center gap-2 text-[#9fd3e2] font-semibold text-[14px] hover:text-[#c8edf5] shrink-0">View all areas <ArrowRight size={15} /></Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {categories.map((cat, i) => {
              const Icon = iconMap[cat.slug] || Globe2;
              return (
                <Link key={cat.slug} href={`/research/${cat.slug}`} className="group space-panel p-8 hover:border-[rgba(127,212,230,0.35)] transition-all min-h-[280px] flex flex-col">
                  <div className="flex items-center justify-between mb-8">
                    <div className="w-12 h-12 bg-[rgba(127,212,230,0.08)] border border-[rgba(127,212,230,0.14)] flex items-center justify-center">
                      <Icon size={24} className="text-[#7fd4e6]" strokeWidth={1.5} />
                    </div>
                    <span className="text-[11px] tracking-[0.14em] uppercase text-[#7f96ab]">0{i + 1}</span>
                  </div>
                  <h3 className="font-serif text-[27px] text-[#f0f5fa] mb-3 group-hover:text-[#9fd3e2] transition-colors">{cat.name}</h3>
                  <p className="text-[14px] leading-7 text-[#a9bfd2] mb-8 flex-1">{cat.description}</p>
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#9fd3e2]">Explore area <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* LATEST RESEARCH */}
      <section className="section-pad bg-[#081321] border-t border-[rgba(127,212,230,0.1)]">
        <div className="container-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
            <div>
              <p className="eyebrow mb-6">Research Library</p>
              <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.15] text-[#f0f5fa] max-w-2xl">Research built on evidence.</h2>
            </div>
            <Link href="/library" className="inline-flex items-center gap-2 text-[#9fd3e2] font-semibold text-[14px] border-b border-[#7fd4e6]/40 pb-1">View all publications <ArrowRight size={15} /></Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featured.map((pub) => (
              <Link key={pub.slug} href={`/library/${pub.slug}`} className="group space-panel p-8 md:p-10 hover:border-[rgba(127,212,230,0.35)] transition-colors">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8fa6ba]">{pub.is_sample ? "Sample template" : "Publication"}</span>
                  <span className="w-1 h-1 rounded-full bg-[#7fd4e6]" />
                  <span className="text-[11px] tracking-[0.06em] text-[#8fa6ba]">{pub.analysis_period}</span>
                </div>
                <h3 className="font-serif text-[28px] leading-[1.25] text-[#f0f5fa] mb-4 group-hover:text-[#9fd3e2]">{pub.title}</h3>
                <p className="text-[15px] leading-7 text-[#a9bfd2] mb-8">{pub.summary}</p>
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#9fd3e2]">Read publication <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* MISSION SNAPSHOT */}
      <section className="section-pad bg-[#060d18] border-t border-[rgba(127,212,230,0.1)]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-6">Live Mission Snapshot</p>
            <h2 className="font-serif text-[34px] md:text-[46px] leading-[1.12] text-[#f0f5fa] mb-6">A platform, not just a page.</h2>
            <p className="text-[17px] leading-8 text-[#b7c9da] mb-8">ORVANTA connects a real interactive map, documented datasets, and observation workflows. Guests can explore openly; signed-in users can save observations to a personal research collection.</p>
            <div className="space-y-4">
              {[['Forest Change','NDVI workflow live with real MODIS data.'],['Water Watch','Indicator workflow planned — imagery/context available.'],['Urban Growth','Land-use workflow planned — imagery/context available.'],['Climate Insights','NASA POWER context integrated; trend view expanding.']].map(([name,status])=> (
                <div key={name} className="flex items-start justify-between gap-6 border-b border-[rgba(127,212,230,0.1)] pb-3">
                  <span className="text-[14px] text-[#e6eff7]">{name}</span>
                  <span className="text-[12px] text-[#9ab0c5] text-right">{status}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 space-panel p-6 md:p-8 glow-line">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#9fd3e2] mb-1">Featured observation example</p>
                <h3 className="font-serif text-[28px] text-[#f0f5fa]">Tashkent region vegetation signal</h3>
              </div>
              <span className="hidden sm:inline-flex items-center gap-2 px-3 py-2 bg-[rgba(127,212,230,0.06)] border border-[rgba(127,212,230,0.14)] text-[11px] text-[#bfeaf3]"><span className="w-1.5 h-1.5 rounded-full bg-[#5ee39a]"></span>Live data source</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[['Region','Tashkent, Uzbekistan'],['Sensor','MODIS MOD13Q1'],['Resolution','250 m / 16-day'],['Mode','Point observation']].map(([k,v])=> (
                <div key={k} className="bg-[rgba(127,212,230,0.04)] border border-[rgba(127,212,230,0.1)] p-4">
                  <p className="text-[10px] tracking-[0.14em] uppercase text-[#8fa9bf] mb-2">{k}</p>
                  <p className="text-[13px] text-[#eef3f8] leading-5">{v}</p>
                </div>
              ))}
            </div>
            <div className="bg-[#081523] border border-[rgba(127,212,230,0.12)] p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[12px] text-[#9ab0c5]">NDVI signal (example range shown in explorer)</p>
                <p className="text-[12px] text-[#7fd4e6]">Open Explorer to run your own</p>
              </div>
              <div className="h-40 flex items-end gap-2">
                {[0.22,0.24,0.28,0.35,0.41,0.46,0.44,0.39,0.33,0.29,0.26,0.24].map((v,i)=> (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full rounded-sm bg-gradient-to-t from-[#2f8f72] to-[#7fd4e6]" style={{height:`${Math.max(10,v*100)}%`}} />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between text-[10px] text-[#7f96ab]"><span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Dec</span></div>
            </div>
            <p className="mt-4 text-[12px] leading-6 text-[#8fa4b8]">This snapshot illustrates the interface. Actual values shown in Explore Earth come from the live NASA MODIS/ORNL DAAC workflow for the location and dates you select.</p>
          </div>
        </div>
      </section>

      {/* TRUST / METHOD */}
      <section className="bg-[#040a14] text-[#eef3f8] section-pad border-t border-[rgba(127,212,230,0.1)]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-6">Principles</p>
            <h2 className="font-serif text-[34px] md:text-[46px] leading-[1.15] mb-6 text-[#f0f5fa]">Built for trust.</h2>
            <p className="text-[16px] leading-8 text-[#a9bfd2]">ORVANTA is designed as a scientific platform, not a content feed. We prioritize transparent sourcing, reproducible methods, and honest limits on what the data can support.</p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
            {[{ title: "Data transparency", text: "Every dataset is named, dated, and attributed to its source." },{ title: "Methodological clarity", text: "We document how indicators are calculated and compared." },{ title: "Scientific integrity", text: "Observations are separated from interpretation. Uncertainty is stated." },{ title: "Open by design", text: "Built on accessible Earth-observation data and clear, reproducible workflows." }].map((v) => (
              <div key={v.title} className="border-t border-[#7fd4e6]/30 pt-5">
                <h3 className="font-serif text-[22px] mb-3 text-[#f0f5fa]">{v.title}</h3>
                <p className="text-[14px] leading-7 text-[#a9bfd2]">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-20 overflow-hidden border-t border-[rgba(127,212,230,0.12)]">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d2842] via-[#123a5a] to-[#0d2842]" />
        <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(circle at 20% 50%, rgba(127,212,230,0.12), transparent 35%), radial-gradient(circle at 80% 30%, rgba(215,184,117,0.1), transparent 30%)'}} />
        <div className="container-shell relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <p className="eyebrow mb-4">Start Exploring</p>
            <h2 className="font-serif text-[34px] md:text-[46px] leading-[1.15] mb-4 text-[#f0f5fa]">Start observing Earth.</h2>
            <p className="text-[17px] leading-7 text-[#bfd2e3] max-w-2xl">Explore public satellite data, read research, and build your own observations. No account required to begin.</p>
          </div>
          <div className="flex flex-wrap gap-4 shrink-0">
            <Link href="/explore" className="btn-primary">Explore Earth <ArrowRight size={16} /></Link>
            <Link href="/library" className="btn-outline">Read Research</Link>
          </div>
        </div>
      </section>
    </>
  );
}
