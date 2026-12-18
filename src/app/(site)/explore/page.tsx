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
  return <Suspense fallback={<div className="min-h-screen bg-[#F2F0E8]" />}><ExploreClient userId={userId} initialResult={null} /></Suspense>;
}
