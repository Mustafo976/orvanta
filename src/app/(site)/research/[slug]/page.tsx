import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowLeft, Leaf, Droplets, Building2, ThermometerSun, Map } from "lucide-react";
import { categories, getCategory, getPublicationsByCategory } from "@/lib/data/research";
import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number; strokeWidth?: number }>> = {
  "forest-change": Leaf,
  "water-watch": Droplets,
  "urban-growth": Building2,
  "climate-insights": ThermometerSun,
};

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat) return {};
  return { title: cat.name, description: cat.description };
}

const areaContent: Record<string, { questions: string[]; indicators: string[]; datasets: string[]; status: string; workflowAvailable: boolean }> = {
  "forest-change": {
    questions: [
      "Where is vegetation signal declining or increasing over time?",
      "How do seasonal patterns differ from longer-term change?",
      "Which observed changes warrant higher-resolution investigation?",
    ],
    indicators: ["NDVI (Normalized Difference Vegetation Index)", "Multi-date surface reflectance context", "Period-over-period mean NDVI comparison"],
    datasets: ["NASA MODIS MOD13Q1 (250 m, 16-day)", "NASA GIBS imagery layers", "NASA POWER climate context (supporting)"],
    status: "A first live workflow is available in Explore Earth: real MODIS NDVI observation for a user-selected point and time range.",
    workflowAvailable: true,
  },
  "water-watch": {
    questions: [
      "How do surface-water extents vary across seasons and years?",
      "Which regions show persistent water stress signals?",
      "How do precipitation patterns relate to observed surface-water changes?",
    ],
    indicators: ["Surface-water presence indicators (planned)", "Precipitation and temperature context (NASA POWER)", "Multi-date visual comparison"],
    datasets: ["NASA GIBS imagery", "NASA POWER (precipitation/temperature)", "Additional surface-water datasets (planned integration)"],
    status: "Foundational area page established. A dedicated water-index workflow is planned; current platform supports contextual climate and imagery exploration.",
    workflowAvailable: false,
  },
  "urban-growth": {
    questions: [
      "Where is built-up area expanding into surrounding landscapes?",
      "What is the pace and direction of urban expansion?",
      "How does growth intersect with vegetation or water systems?",
    ],
    indicators: ["Built-up/land-cover change indicators (planned)", "Nighttime/imagery visual comparison", "Vegetation signal context near urban edges"],
    datasets: ["NASA GIBS imagery", "Landsat/Sentinel-derived products (planned integration)", "Supporting contextual datasets"],
    status: "Foundational area page established. Urban land-use classification workflow is planned; current platform provides imagery context and vegetation-signal observation.",
    workflowAvailable: false,
  },
  "climate-insights": {
    questions: [
      "How do temperature and precipitation patterns vary in a selected location?",
      "How do climate variables provide context for observed land-surface change?",
      "What long-term signals are visible in open climate records?",
    ],
    indicators: ["Near-surface air temperature (T2M, NASA POWER)", "Precipitation (PRECTOTCORR, NASA POWER)", "Long-term observation context"],
    datasets: ["NASA POWER Daily API (open, no key required)", "NASA GIBS climate-related imagery layers"],
    status: "NASA POWER climate context is integrated in the platform's data layer. A dedicated climate-trends visualization workflow is being expanded.",
    workflowAvailable: false,
  },
};

export default async function ResearchAreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat) notFound();
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  const content = areaContent[slug];
  const Icon = iconMap[slug] || Leaf;
  const pubs = getPublicationsByCategory(slug);

  return (
    <>
      <section className="relative overflow-hidden bg-[#071425] text-[#eef3f8] py-20 md:py-28 border-b border-[rgba(127,212,230,0.12)]">
        <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(1px 1px at 15% 30%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 45% 65%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 75% 25%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 88% 60%, rgba(255,255,255,0.35), transparent), radial-gradient(ellipse 700px 360px at 80% 40%, rgba(46,120,180,0.18), transparent 70%), linear-gradient(180deg, #09182a 0%, #060d18 100%)'}} />
        <div className="container-shell relative">
          <Link href="/research" className="inline-flex items-center gap-2 text-[13px] text-[#b7c9d8] hover:text-[#9fd3e2] mb-8">
            <ArrowLeft size={14} /> {tr("research.allAreas")}
          </Link>
          <div className="flex items-start gap-5 mb-6">
            <div className="w-14 h-14 border border-white/15 flex items-center justify-center shrink-0">
              <Icon size={28} className="text-[#d7b875]" strokeWidth={1.4} />
            </div>
            <div>
              <p className="eyebrow mb-4">{tr("research.area")}</p>
              <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1]">{tr(`research.cat.${slug}.name`)}</h1>
            </div>
          </div>
          <p className="text-[18px] leading-8 text-[#c5d7e8] max-w-3xl mt-6">{tr(`research.cat.${slug}.description`)}</p>
        </div>
      </section>

      <section className="section-pad bg-[#060d18]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="eyebrow eyebrow-dark mb-5">{tr("research.questions")}</p>
            <h2 className="font-serif text-[32px] text-[#eef3f8] mb-8">{tr("research.whatInvestigates")}</h2>
            <ul className="space-y-5">
              {content.questions.map((q) => (
                <li key={q} className="flex gap-4 text-[16px] leading-7 text-[#b7c9da]">
                  <span className="mt-[10px] w-1.5 h-1.5 rounded-full bg-[#D7B875] shrink-0" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>

            <hr className="hairline my-12" />
            <p className="text-[11px] text-[#8fa4b8] mb-4">{tr("common.originalEnglish")}</p>

            <p className="eyebrow eyebrow-dark mb-5">{tr("research.currentStatus")}</p>
            <p className="text-[16px] leading-8 text-[#b7c9da] mb-8">{content.status}</p>

            {content.workflowAvailable ? (
              <Link href="/" className="btn-primary">
                {tr("research.openNdvi")} <ArrowRight size={16} />
              </Link>
            ) : (
              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                <p className="text-[14px] leading-7 text-[#a9bfd2]">
                  <span className="font-semibold text-[#eef3f8]">{tr("research.workflowDevelopment")}</span> {tr("research.workflowDevText")}{" "}
                  <Link href="/" className="text-[#eef3f8] underline decoration-[#7fd4e6] underline-offset-4">{tr("nav.workspace")}</Link>{" "}
                  {tr("research.workflowDevText2")}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-8 mb-6">
              <h3 className="font-serif text-[22px] text-[#eef3f8] mb-5">{tr("research.indicators")}</h3>
              <ul className="space-y-3">
                {content.indicators.map((ind) => (
                  <li key={ind} className="text-[14px] leading-6 text-[#a9bfd2] flex gap-3">
                    <span className="text-[#7fd4e6] mt-0.5">—</span>{ind}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-8">
              <h3 className="font-serif text-[22px] text-[#eef3f8] mb-5">{tr("research.dataSources")}</h3>
              <ul className="space-y-3">
                {content.datasets.map((ds) => (
                  <li key={ds} className="text-[14px] leading-6 text-[#a9bfd2] flex gap-3">
                    <span className="text-[#7fd4e6] mt-0.5">—</span>{ds}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {pubs.length > 0 && (
        <section className="bg-[rgba(16,30,50,0.72)] backdrop-blur border-t border-[rgba(127,212,230,0.1)] section-pad">
          <div className="container-shell">
            <p className="eyebrow eyebrow-dark mb-5">{tr("research.relatedPublications")}</p>
            <h2 className="font-serif text-[32px] text-[#eef3f8] mb-10">{tr("research.fromLibrary")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {pubs.map((pub) => (
                <Link key={pub.slug} href={`/library/${pub.slug}`} className="group border border-[rgba(127,212,230,0.14)] p-8 hover:border-[#7fd4e6] transition-colors">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-4">
                    {pub.is_sample ? tr("home.sampleTemplate") : tr("home.publication")}
                  </p>
                  <h3 className="font-serif text-[24px] text-[#eef3f8] mb-3 group-hover:text-[#c8edf5]">{pub.title}</h3>
                  <p className="text-[15px] leading-7 text-[#a9bfd2] mb-5">{pub.summary}</p>
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#eef3f8]">{tr("research.read")} <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-[#081321] py-14 border-t border-[rgba(127,212,230,0.1)]">
        <div className="container-shell flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <Map className="text-[#eef3f8] mt-1 shrink-0" size={24} strokeWidth={1.5} />
            <div>
              <h3 className="font-serif text-[24px] text-[#eef3f8] mb-1">{tr("research.seeDataTitle")}</h3>
              <p className="text-[15px] text-[#a9bfd2]">{tr("research.seeDataText")}</p>
            </div>
          </div>
          <Link href="/" className="btn-primary shrink-0">{tr("nav.workspace")} <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
