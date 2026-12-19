import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { fetchModisNdvi } from "@/lib/data/ndvi";
import ExploreClient from "@/components/explore/ExploreClient";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publications } from "@/lib/data/research";

export const dynamic = "force-dynamic";

async function getInitialData() {
  try {
    const [result, supabase] = await Promise.all([
      fetchModisNdvi({ lat: 41.2995, lon: 69.2401, startDate: "2023-01-01", endDate: "2023-12-31" }),
      createClient(),
    ]);
    const { data: { user } } = await supabase.auth.getUser();
    return { result, userId: user?.id ?? null };
  } catch {
    return { result: null, userId: null };
  }
}

export default async function HomePage() {
  const { result, userId } = await getInitialData();
  const featured = publications.slice(0, 3);

  return (
    <>
      {/* MAP-FIRST WORKSPACE (immediate, no hero/landing gate) */}
      <section className="bg-[#060d18] border-b border-[rgba(127,212,230,0.1)]">
        <Suspense fallback={<div className="min-h-[70vh] bg-[#060d18]" />}>
          <ExploreClient userId={userId} initialResult={result} />
        </Suspense>
      </section>

      {/* Secondary content below the map (does not block first screen) */}
      <section className="bg-[#081321] section-pad border-b border-[rgba(127,212,230,0.1)]">
        <div className="container-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <p className="eyebrow mb-4">Research & guides</p>
              <h2 className="font-serif text-[30px] md:text-[42px] leading-[1.15] text-[#f0f5fa]">Evidence, methods, and context.</h2>
            </div>
            <Link href="/library" className="inline-flex items-center gap-2 text-[#9fd3e2] text-[14px]">Open Research Library <ArrowRight size={15}/></Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((pub) => (
              <Link key={pub.slug} href={`/library/${pub.slug}`} className="group space-panel p-7 hover:border-[rgba(127,212,230,0.35)] transition-colors">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#8fa6ba] mb-4">{pub.is_sample ? "Sample template" : "Publication"}</p>
                <h3 className="font-serif text-[22px] leading-[1.3] text-[#f0f5fa] mb-3 group-hover:text-[#9fd3e2]">{pub.title}</h3>
                <p className="text-[14px] leading-7 text-[#a9bfd2]">{pub.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
