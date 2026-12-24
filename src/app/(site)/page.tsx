import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ACCOUNTS_ENABLED } from "@/lib/config";
import ExploreClient from "@/components/explore/ExploreClient";

export const dynamic = "force-dynamic";

async function getUserId() {
  if (!ACCOUNTS_ENABLED) return null;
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
