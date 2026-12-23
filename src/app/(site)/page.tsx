import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import ExploreClient from "@/components/explore/ExploreClient";

export const dynamic = "force-dynamic";

async function getUserId() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const userId = await getUserId();
  return (
    <Suspense fallback={<div className="ov-workspace" />}>
      <ExploreClient userId={userId} />
    </Suspense>
  );
}
