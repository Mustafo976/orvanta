import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { fetchModisNdvi } from "@/lib/data/ndvi";
import ExploreClient from "@/components/explore/ExploreClient";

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
  return (
    <Suspense fallback={<div className="h-[calc(100vh-72px)] bg-[#060d18]" />}>
      <ExploreClient userId={userId} initialResult={result} />
    </Suspense>
  );
}
