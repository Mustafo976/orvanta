import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Database, FlaskConical, AlertTriangle, BookOpen } from "lucide-react";
import { publications, getPublication, getCategory } from "@/lib/data/research";
import { intlLocale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ACCOUNTS_ENABLED } from "@/lib/config";
import { FavoriteButton } from "./FavoriteButton";

export function generateStaticParams() {
  return publications.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pub = getPublication(slug);
  if (!pub) return {};
  return { title: pub.title, description: pub.summary };
}

function Section({ icon: Icon, label, children }: { icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>; label: string; children: React.ReactNode }) {
  return (
    <div className="py-8 border-t border-[#dbe5df]">
      <div className="flex items-center gap-3 mb-4">
        <Icon size={18} className="text-[#8a5a00]" strokeWidth={1.6} />
        <h2 className="text-[12px] font-bold tracking-[0.16em] uppercase text-[#5f7268]">{label}</h2>
      </div>
      <div className="text-[16px] leading-8 text-[#41524a]">{children}</div>
    </div>
  );
}

export default async function PublicationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  const formatDate = (value: string) => new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium" }).format(new Date(`${value}T00:00:00Z`));
  const pub = getPublication(slug);
  if (!pub) notFound();
  const category = pub.category_slug ? getCategory(pub.category_slug) : null;
  let userId: string | null = null;
  let isFavorite = false;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
    if (userId) {
      const { data } = await supabase.from("favorites").select("id").eq("user_id", userId).eq("publication_id", pub.id).maybeSingle();
      isFavorite = !!data;
    }
  } catch { /* public page */ }

  return (
    <>
      <section className="relative overflow-hidden bg-[#eef5f0] text-[#1c2b24] py-16 md:py-24 border-b border-[#dbe5df]">
                <div className="container-shell relative max-w-5xl">
          <Link href="/library" className="inline-flex items-center gap-2 text-[13px] text-[#41524a] hover:text-[#8a5a00] mb-8">
            <ArrowLeft size={14} /> {tr("library.back")}
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8a5a00]">
              {pub.is_sample ? tr("home.sampleTemplate") : tr("home.publication")}
            </span>
            {category && (
              <>
                <span className="w-1 h-1 rounded-full bg-[#2f7a57]" />
                <Link href={`/research/${category.slug}`} className="text-[11px] tracking-[0.1em] uppercase text-[#41524a] hover:text-[#8a5a00]">
                  {category.name}
                </Link>
              </>
            )}
          </div>
          <h1 className="font-serif text-[36px] md:text-[54px] leading-[1.12] mb-8 max-w-4xl">{pub.title}</h1>
          <p className="text-[18px] leading-8 text-[#41524a] max-w-3xl mb-10">{pub.summary}</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-[13px] text-[#41524a] border-t border-white/10 pt-6">
            <span className="flex items-center gap-2"><Calendar size={14} /> {formatDate(pub.published_at)}</span>
            <span className="flex items-center gap-2"><MapPin size={14} /> {pub.region}</span>
            <span className="flex items-center gap-2"><BookOpen size={14} /> {pub.author}</span>
          </div>
        </div>
      </section>

      <section className="bg-[#f4f8f5] section-pad">
        <div className="container-shell max-w-5xl">
          {pub.is_sample && (
            <div className="bg-[#fbf4e4] border border-[#8a5a00]/30 p-6 mb-10">
              <p className="text-[14px] leading-7 text-[#8a5a00]">
                <span className="font-semibold">{tr("library.sampleNoticeTitle")}</span> {tr("library.sampleNoticeText")}
              </p>
            </div>
          )}

          <div className="bg-white backdrop-blur border border-[#dbe5df] p-8 md:p-12">
            <p className="text-[11px] text-[#5f7268] mb-4">{tr("common.originalEnglish")}</p>
            <Section icon={FlaskConical} label={tr("library.researchQuestion")}>
              <p>{pub.research_question}</p>
            </Section>

            <Section icon={MapPin} label={tr("library.regionPeriod")}>
              <p><span className="font-semibold text-[#1c2b24]">{tr("library.region")}</span> {pub.region}</p>
              <p className="mt-2"><span className="font-semibold text-[#1c2b24]">{tr("library.analysisPeriod")}</span> {pub.analysis_period}</p>
            </Section>

            <Section icon={Database} label={tr("library.datasetSources")}>
              <ul className="space-y-2">
                {pub.dataset_sources.map((s) => (
                  <li key={s} className="flex gap-3"><span className="text-[#8a5a00] mt-1">—</span><span>{s}</span></li>
                ))}
              </ul>
            </Section>

            <Section icon={FlaskConical} label={tr("library.methodology")}>
              <p className="whitespace-pre-line">{pub.methodology}</p>
            </Section>

            <Section icon={BookOpen} label={tr("library.results")}>
              <p className="whitespace-pre-line">{pub.results}</p>
            </Section>

            <Section icon={AlertTriangle} label={tr("library.limitations")}>
              <p className="whitespace-pre-line">{pub.limitations}</p>
            </Section>

            <div className="py-8 border-t border-[#dbe5df]">
              <h2 className="text-[12px] font-bold tracking-[0.16em] uppercase text-[#5f7268] mb-4">{tr("library.references")}</h2>
              <ul className="space-y-2 text-[14px] leading-7 text-[#4f6158]">
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#1c2b24]" href="https://modis.gsfc.nasa.gov/data/dataprod/mod13.php" target="_blank" rel="noreferrer">NASA MODIS MOD13Q1 Product</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#1c2b24]" href="https://modis.ornl.gov/data/modis_webservice.html" target="_blank" rel="noreferrer">ORNL DAAC MODIS/VIIRS Subset API</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#1c2b24]" href="https://www.earthdata.nasa.gov/data/projects/gibs" target="_blank" rel="noreferrer">NASA GIBS (Global Imagery Browse Services)</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#1c2b24]" href="https://power.larc.nasa.gov/" target="_blank" rel="noreferrer">NASA POWER Project</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap gap-4 items-start">
            <Link href="/" className="btn-primary">{tr("library.runLive")}</Link>
            {ACCOUNTS_ENABLED && <FavoriteButton publicationId={pub.id} userId={userId} initialSaved={isFavorite} />}
            <Link href="/library" className="btn-outline-dark">{tr("library.backToLibrary")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
