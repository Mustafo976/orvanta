import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Database, FlaskConical, AlertTriangle, BookOpen } from "lucide-react";
import { publications, getPublication, getCategory } from "@/lib/data/research";
import { formatDate } from "@/lib/utils";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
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
    <div className="py-8 border-t border-[rgba(127,212,230,0.14)]">
      <div className="flex items-center gap-3 mb-4">
        <Icon size={18} className="text-[#7fd4e6]" strokeWidth={1.6} />
        <h2 className="text-[12px] font-bold tracking-[0.16em] uppercase text-[#9ab0c5]">{label}</h2>
      </div>
      <div className="text-[16px] leading-8 text-[#b7c9da]">{children}</div>
    </div>
  );
}

export default async function PublicationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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
      <section className="relative overflow-hidden bg-[#071425] text-[#eef3f8] py-16 md:py-24 border-b border-[rgba(127,212,230,0.12)]">
        <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(1px 1px at 15% 30%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 45% 65%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 75% 25%, rgba(255,255,255,0.6), transparent), radial-gradient(ellipse 700px 360px at 80% 40%, rgba(46,120,180,0.18), transparent 70%), linear-gradient(180deg, #09182a 0%, #060d18 100%)'}} />
        <div className="container-shell relative max-w-5xl">
          <Link href="/library" className="inline-flex items-center gap-2 text-[13px] text-[#b7c9d8] hover:text-[#9fd3e2] mb-8">
            <ArrowLeft size={14} /> Research Library
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#d7b875]">
              {pub.is_sample ? "Sample template" : "Publication"}
            </span>
            {category && (
              <>
                <span className="w-1 h-1 rounded-full bg-[#7FA6C5]" />
                <Link href={`/research/${category.slug}`} className="text-[11px] tracking-[0.1em] uppercase text-[#b7c9d8] hover:text-[#9fd3e2]">
                  {category.name}
                </Link>
              </>
            )}
          </div>
          <h1 className="font-serif text-[36px] md:text-[54px] leading-[1.12] mb-8 max-w-4xl">{pub.title}</h1>
          <p className="text-[18px] leading-8 text-[#c5d7e8] max-w-3xl mb-10">{pub.summary}</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-[13px] text-[#b7c9d8] border-t border-white/10 pt-6">
            <span className="flex items-center gap-2"><Calendar size={14} /> {formatDate(pub.published_at)}</span>
            <span className="flex items-center gap-2"><MapPin size={14} /> {pub.region}</span>
            <span className="flex items-center gap-2"><BookOpen size={14} /> {pub.author}</span>
          </div>
        </div>
      </section>

      <section className="bg-[#060d18] section-pad">
        <div className="container-shell max-w-5xl">
          {pub.is_sample && (
            <div className="bg-[rgba(215,184,117,0.08)] border border-[#D7B875]/30 p-6 mb-10">
              <p className="text-[14px] leading-7 text-[#e8d8a8]">
                <span className="font-semibold">Sample template notice:</span> This entry demonstrates how ORVANTA documents a study. It does not claim a completed, peer-reviewed original finding. Real observation results are generated in Explore Earth using live data sources.
              </p>
            </div>
          )}

          <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-8 md:p-12">
            <Section icon={FlaskConical} label="Research Question">
              <p>{pub.research_question}</p>
            </Section>

            <Section icon={MapPin} label="Geographic Region & Period">
              <p><span className="font-semibold text-[#eef3f8]">Region:</span> {pub.region}</p>
              <p className="mt-2"><span className="font-semibold text-[#eef3f8]">Analysis period:</span> {pub.analysis_period}</p>
            </Section>

            <Section icon={Database} label="Dataset Sources">
              <ul className="space-y-2">
                {pub.dataset_sources.map((s) => (
                  <li key={s} className="flex gap-3"><span className="text-[#7fd4e6] mt-1">—</span><span>{s}</span></li>
                ))}
              </ul>
            </Section>

            <Section icon={FlaskConical} label="Methodology">
              <p className="whitespace-pre-line">{pub.methodology}</p>
            </Section>

            <Section icon={BookOpen} label="Results">
              <p className="whitespace-pre-line">{pub.results}</p>
            </Section>

            <Section icon={AlertTriangle} label="Limitations">
              <p className="whitespace-pre-line">{pub.limitations}</p>
            </Section>

            <div className="py-8 border-t border-[rgba(127,212,230,0.14)]">
              <h2 className="text-[12px] font-bold tracking-[0.16em] uppercase text-[#9ab0c5] mb-4">References & Data Access</h2>
              <ul className="space-y-2 text-[14px] leading-7 text-[#a9bfd2]">
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#eef3f8]" href="https://modis.gsfc.nasa.gov/data/dataprod/mod13.php" target="_blank" rel="noreferrer">NASA MODIS MOD13Q1 Product</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#eef3f8]" href="https://modis.ornl.gov/data/modis_webservice.html" target="_blank" rel="noreferrer">ORNL DAAC MODIS/VIIRS Subset API</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#eef3f8]" href="https://www.earthdata.nasa.gov/data/projects/gibs" target="_blank" rel="noreferrer">NASA GIBS (Global Imagery Browse Services)</a></li>
                <li><a className="underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#eef3f8]" href="https://power.larc.nasa.gov/" target="_blank" rel="noreferrer">NASA POWER Project</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap gap-4 items-start">
            <Link href="/explore" className="btn-primary">Run a live observation</Link>
            <FavoriteButton publicationId={pub.id} userId={userId} initialSaved={isFavorite} />
            <Link href="/library" className="btn-outline-dark">Back to library</Link>
          </div>
        </div>
      </section>
    </>
  );
}
