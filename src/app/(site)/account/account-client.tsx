"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogOut, MapPin, Bookmark, Trash2, ExternalLink, User } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Profile = { id: string; email: string | null; full_name: string | null; avatar_url: string | null; organization: string | null };
type Observation = { id: string; title: string; region_name: string; lat: number; lon: number; start_date: string; end_date: string; source: string; result_summary: Record<string, unknown>; created_at: string };
type Favorite = { id: string; publication_id: string; created_at: string; research_publications: { slug: string; title: string; summary: string; is_sample: boolean } | { slug: string; title: string; summary: string; is_sample: boolean }[] | null };

function pubFromFav(f: Favorite) {
  const p = f.research_publications;
  if (!p) return null;
  return Array.isArray(p) ? p[0] || null : p;
}

export function AccountClient({ user, profile, initialObservations, initialFavorites }: { user: { id: string; email: string | null }; profile: Profile; initialObservations: Observation[]; initialFavorites: Favorite[] }) {
  const router = useRouter();
  const [observations, setObservations] = useState(initialObservations);
  const [favorites, setFavorites] = useState(initialFavorites);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const signOut = async () => {
    setBusy("signout");
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const deleteObservation = async (id: string) => {
    setBusy(id);
    const supabase = createClient();
    const { error } = await supabase.from("saved_observations").delete().eq("id", id).eq("user_id", user.id);
    if (!error) setObservations((prev) => prev.filter((o) => o.id !== id));
    else setMessage(error.message);
    setBusy(null);
  };

  const removeFavorite = async (id: string) => {
    setBusy(id);
    const supabase = createClient();
    const { error } = await supabase.from("favorites").delete().eq("id", id).eq("user_id", user.id);
    if (!error) setFavorites((prev) => prev.filter((f) => f.id !== id));
    else setMessage(error.message);
    setBusy(null);
  };

  return (
    <div className="bg-[#F2F0E8] min-h-screen">
      <section className="bg-[#14283D] text-[#F2F0E8] py-14 md:py-20">
        <div className="container-shell">
          <p className="eyebrow mb-5">Account</p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-[#1f3a55] border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User size={28} className="text-[#D7B875]" />
                )}
              </div>
              <div>
                <h1 className="font-serif text-[34px] md:text-[46px] leading-[1.1]">{profile.full_name || "Your account"}</h1>
                <p className="text-[#B9C9D8] mt-2 text-[15px]">{user.email}</p>
              </div>
            </div>
            <button onClick={signOut} disabled={busy === "signout"} className="inline-flex items-center gap-2 text-[13px] text-[#D4DFE8] border border-white/20 px-5 py-3 hover:border-[#D7B875] hover:text-[#D7B875] transition-colors self-start">
              <LogOut size={15} /> {busy === "signout" ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </section>

      <div className="container-shell py-10 space-y-8">
        {message && <div className="p-4 bg-[#FDF3F1] border border-[#E8CFC9] text-[14px] text-[#7A2E25]">{message}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-[rgba(20,40,61,0.1)] p-7">
              <h2 className="font-serif text-[24px] text-[#14283D] mb-5">Profile</h2>
              <dl className="space-y-4 text-[14px]">
                <div>
                  <dt className="text-[#6A7C8D] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">Name</dt>
                  <dd className="text-[#22384A]">{profile.full_name || "Not provided"}</dd>
                </div>
                <div>
                  <dt className="text-[#6A7C8D] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">Email</dt>
                  <dd className="text-[#22384A]">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-[#6A7C8D] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">Account ID</dt>
                  <dd className="text-[#6A7C8D] font-mono text-[12px] break-all">{user.id}</dd>
                </div>
              </dl>
              <p className="mt-6 text-[12px] leading-6 text-[#7A8A99]">
                Profile details are sourced from your Google account via Supabase Auth. Personal data is protected by Row Level Security.
              </p>
            </div>

            <div className="bg-[#14283D] text-[#F2F0E8] p-7">
              <h3 className="font-serif text-[22px] mb-3">Explore more</h3>
              <p className="text-[14px] leading-7 text-[#C2D3E1] mb-5">Run a new observation and save it to your collection.</p>
              <Link href="/explore" className="btn-primary !py-3 !px-5 !text-[12px]">Open Explorer</Link>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white border border-[rgba(20,40,61,0.1)] p-7">
              <div className="flex items-center gap-3 mb-6">
                <MapPin size={20} className="text-[#7FA6C5]" strokeWidth={1.5} />
                <h2 className="font-serif text-[26px] text-[#14283D]">Saved observations</h2>
                <span className="ml-auto text-[12px] text-[#6A7C8D]">{observations.length}</span>
              </div>
              {observations.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[rgba(20,40,61,0.15)] bg-[#FAFAF7]">
                  <p className="text-[15px] text-[#526577] mb-2">No saved observations yet.</p>
                  <p className="text-[13px] text-[#7A8A99] mb-5">Run an observation in Explore Earth and save it here.</p>
                  <Link href="/explore" className="text-[13px] font-semibold text-[#14283D] underline decoration-[#D7B875] underline-offset-4">Go to Explore Earth</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {observations.map((o) => (
                    <div key={o.id} className="border border-[rgba(20,40,61,0.1)] p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[16px] font-semibold text-[#14283D] mb-1">{o.title}</h3>
                        <p className="text-[13px] text-[#5A6E80] mb-2">{o.region_name}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6A7C8D]">
                          <span>{o.start_date} to {o.end_date}</span>
                          <span>{Number(o.lat).toFixed(4)}, {Number(o.lon).toFixed(4)}</span>
                          {o.result_summary?.delta !== undefined && o.result_summary?.delta !== null && (
                            <span>Δ NDVI: {Number(o.result_summary.delta) > 0 ? "+" : ""}{Number(o.result_summary.delta).toFixed(3)}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#8A9AA8] mt-2">Saved {formatDate(o.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link href={`/explore?lat=${o.lat}&lon=${o.lon}&start=${o.start_date}&end=${o.end_date}`} className="p-2 text-[#5A6E80] hover:text-[#14283D] hover:bg-[#F2F0E8]" title="Open in explorer">
                          <ExternalLink size={16} />
                        </Link>
                        <button onClick={() => deleteObservation(o.id)} disabled={busy === o.id} className="p-2 text-[#8A6A6A] hover:text-[#A44A3F] hover:bg-[#FDF3F1]" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[rgba(20,40,61,0.1)] p-7">
              <div className="flex items-center gap-3 mb-6">
                <Bookmark size={20} className="text-[#7FA6C5]" strokeWidth={1.5} />
                <h2 className="font-serif text-[26px] text-[#14283D]">Favorite research</h2>
                <span className="ml-auto text-[12px] text-[#6A7C8D]">{favorites.length}</span>
              </div>
              {favorites.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[rgba(20,40,61,0.15)] bg-[#FAFAF7]">
                  <p className="text-[15px] text-[#526577] mb-2">No favorites saved yet.</p>
                  <p className="text-[13px] text-[#7A8A99] mb-5">Save publications from the Research Library to find them here.</p>
                  <Link href="/library" className="text-[13px] font-semibold text-[#14283D] underline decoration-[#D7B875] underline-offset-4">Browse the library</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {favorites.map((f) => {
                    const p = pubFromFav(f);
                    if (!p) return null;
                    return (
                      <div key={f.id} className="border border-[rgba(20,40,61,0.1)] p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                        <div className="flex-1">
                          <p className="text-[11px] tracking-[0.12em] uppercase text-[#6A7C8D] mb-2">{p.is_sample ? "Sample template" : "Publication"}</p>
                          <Link href={`/library/${p.slug}`} className="text-[16px] font-semibold text-[#14283D] hover:underline decoration-[#D7B875] underline-offset-4">{p.title}</Link>
                          <p className="text-[13px] text-[#5A6E80] mt-2 line-clamp-2">{p.summary}</p>
                        </div>
                        <button onClick={() => removeFavorite(f.id)} disabled={busy === f.id} className="p-2 text-[#8A6A6A] hover:text-[#A44A3F] hover:bg-[#FDF3F1] shrink-0" title="Remove">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
