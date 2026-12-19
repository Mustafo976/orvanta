import { Suspense } from "react";
import ExploreClient from "@/components/explore/ExploreClient";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore Earth",
  description: "Explore real satellite-derived NDVI observations on an interactive map. Select a location and time range to see measured vegetation signals.",
};

export default async function ExplorePage() {
  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    // public access
  }
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="relative overflow-hidden border-b border-[rgba(127,212,230,0.12)] bg-[#071425]">
        <div className="absolute inset-0" style={{backgroundImage:'radial-gradient(1px 1px at 12% 25%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 35% 60%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 70% 20%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 85% 55%, rgba(255,255,255,0.35), transparent), radial-gradient(ellipse 700px 320px at 75% 40%, rgba(46,120,180,0.18), transparent 70%), linear-gradient(180deg, #081525 0%, #060d18 100%)'}} />
        <div className="container-shell relative py-14 md:py-18">
          <p className="eyebrow mb-5">Explore Earth</p>
          <h1 className="font-serif text-[38px] md:text-[58px] leading-[1.08] text-[#f0f5fa] max-w-4xl mb-5">Observe real environmental signals.</h1>
          <p className="text-[17px] leading-8 text-[#b7c9da] max-w-2xl">Select a location and time range to run a live NDVI observation from NASA MODIS data. Guest access is open—sign in only when you want to save your observation.</p>
        </div>
      </section>
      <Suspense fallback={<div className="min-h-[60vh] bg-[#060d18]" />}><ExploreClient userId={userId} initialResult={null} /></Suspense>
    </div>
  );
}
