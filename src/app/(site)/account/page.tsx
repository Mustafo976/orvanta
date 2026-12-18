import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountClient } from "./account-client";
import type { SavedObservation } from "@/types";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Account",
  description: "Your ORVANTA account, saved observations, and favorite research.",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in?next=/account");

  const [profileRes, observationsRes, favoritesRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("saved_observations").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("favorites").select("id, created_at, publication_id, research_publications(slug,title,summary,is_sample)").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
  ]);

  const profile = profileRes.data || {
    id: user.id,
    email: user.email,
    full_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
    avatar_url: user.user_metadata?.avatar_url || null,
    organization: null,
  };

  return (
    <AccountClient
      user={{ id: user.id, email: user.email || null }}
      profile={profile}
      initialObservations={(observationsRes.data || []) as SavedObservation[]}
      initialFavorites={(favoritesRes.data || []) as unknown as Parameters<typeof AccountClient>[0]["initialFavorites"]}
    />
  );
}
