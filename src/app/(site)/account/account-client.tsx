"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogOut, MapPin, Bookmark, Trash2, ExternalLink, User } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

type Profile = { id: string; email: string | null; full_name: string | null; avatar_url: string | null; organization: string | null };
type Observation = { id: string; title: string; region_name: string; lat: number; lon: number; start_date: string; end_date: string; source: string; result_summary: Record<string, unknown>; created_at: string };
type Favorite = { id: string; publication_id: string; created_at: string; research_publications: { slug: string; title: string; summary: string; is_sample: boolean } | { slug: string; title: string; summary: string; is_sample: boolean }[] | null };

function pubFromFav(f: Favorite) {
  const p = f.research_publications;
  if (!p) return null;
  return Array.isArray(p) ? p[0] || null : p;
}

export function AccountClient({ user, profile, initialObservations, initialFavorites }: { user: { id: string; email: string | null }; profile: Profile; initialObservations: Observation[]; initialFavorites: Favorite[] }) {
  const { t, formatDate: formatLocaleDate, formatNumber } = useI18n();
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
    <div className="bg-[#060d18] min-h-screen">
      <section className="bg-[#071425] text-[#eef3f8] py-14 md:py-20">
        <div className="container-shell">
          <p className="eyebrow mb-5">{t("account.account")}</p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-[#1f3a55] border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User size={28} className="text-[#d7b875]" />
                )}
              </div>
              <div>
                <h1 className="font-serif text-[34px] md:text-[46px] leading-[1.1]">{profile.full_name || t("account.yourAccount")}</h1>
                <p className="text-[#b7c9d8] mt-2 text-[15px]">{user.email}</p>
              </div>
            </div>
            <button onClick={signOut} disabled={busy === "signout"} className="inline-flex items-center gap-2 text-[13px] text-[#cfe0ef] border border-white/20 px-5 py-3 hover:border-[#7fd4e6] hover:text-[#9fd3e2] transition-colors self-start">
              <LogOut size={15} /> {busy === "signout" ? t("account.signingOut") : t("account.signOut")}
            </button>
          </div>
        </div>
      </section>

      <div className="container-shell py-10 space-y-8">
        {message && <div className="p-4 bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] text-[14px] text-[#f2b8b1]">{message}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-7">
              <h2 className="font-serif text-[24px] text-[#eef3f8] mb-5">{t("account.profile")}</h2>
              <dl className="space-y-4 text-[14px]">
                <div>
                  <dt className="text-[#93a8bc] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">{t("account.name")}</dt>
                  <dd className="text-[#dbe7f3]">{profile.full_name || t("account.notProvided")}</dd>
                </div>
                <div>
                  <dt className="text-[#93a8bc] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">{t("account.email")}</dt>
                  <dd className="text-[#dbe7f3]">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-[#93a8bc] text-[11px] font-semibold tracking-[0.12em] uppercase mb-1">{t("account.accountId")}</dt>
                  <dd className="text-[#93a8bc] font-mono text-[12px] break-all">{user.id}</dd>
                </div>
              </dl>
              <p className="mt-6 text-[12px] leading-6 text-[#93a8bc]">
                {t("account.profileNote")}
              </p>
            </div>

            <div className="bg-[#071425] text-[#eef3f8] p-7">
              <h3 className="font-serif text-[22px] mb-3">{t("account.exploreMore")}</h3>
              <p className="text-[14px] leading-7 text-[#bfd2e3] mb-5">{t("account.exploreMoreNote")}</p>
              <Link href="/" className="btn-primary !py-3 !px-5 !text-[12px]">{t("account.openWorkspace")}</Link>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-8">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-7">
              <div className="flex items-center gap-3 mb-6">
                <MapPin size={20} className="text-[#7fd4e6]" strokeWidth={1.5} />
                <h2 className="font-serif text-[26px] text-[#eef3f8]">{t("account.savedObservations")}</h2>
                <span className="ml-auto text-[12px] text-[#93a8bc]">{observations.length}</span>
              </div>
              {observations.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[rgba(127,212,230,0.18)] bg-[rgba(10,22,38,0.6)]">
                  <p className="text-[15px] text-[#a9bfd2] mb-2">{t("account.noSavedObservations")}</p>
                  <p className="text-[13px] text-[#93a8bc] mb-5">{t("account.runObservationHint")}</p>
                  <Link href="/" className="text-[13px] font-semibold text-[#eef3f8] underline decoration-[#7fd4e6] underline-offset-4">{t("account.goWorkspace")}</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {observations.map((o) => (
                    <div key={o.id} className="border border-[rgba(127,212,230,0.14)] p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[16px] font-semibold text-[#eef3f8] mb-1">{o.title}</h3>
                        <p className="text-[13px] text-[#9ab0c5] mb-2">{o.region_name}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#93a8bc]">
                          <span>{formatLocaleDate(o.start_date)} {t("account.to")} {formatLocaleDate(o.end_date)}</span>
                          <span>{formatNumber(Number(o.lat),{minimumFractionDigits:4,maximumFractionDigits:4})}, {formatNumber(Number(o.lon),{minimumFractionDigits:4,maximumFractionDigits:4})}</span>
                          {o.result_summary?.delta !== undefined && o.result_summary?.delta !== null && (
                            <span>Δ NDVI: {Number(o.result_summary.delta) > 0 ? "+" : ""}{Number(o.result_summary.delta).toFixed(3)}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#8fa4b8] mt-2">{t("account.saved")} {formatLocaleDate(o.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link href={`/?lat=${o.lat}&lon=${o.lon}&start=${o.start_date}&end=${o.end_date}`} className="p-2 text-[#9ab0c5] hover:text-[#eef3f8] hover:bg-[#060d18]" title={t("account.openInWorkspace")}>
                          <ExternalLink size={16} />
                        </Link>
                        <button onClick={() => deleteObservation(o.id)} disabled={busy === o.id} className="p-2 text-[#8A6A6A] hover:text-[#A44A3F] hover:bg-[rgba(120,40,35,0.18)]" title={t("common.delete")}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-7">
              <div className="flex items-center gap-3 mb-6">
                <Bookmark size={20} className="text-[#7fd4e6]" strokeWidth={1.5} />
                <h2 className="font-serif text-[26px] text-[#eef3f8]">{t("account.favoriteResearch")}</h2>
                <span className="ml-auto text-[12px] text-[#93a8bc]">{favorites.length}</span>
              </div>
              {favorites.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[rgba(127,212,230,0.18)] bg-[rgba(10,22,38,0.6)]">
                  <p className="text-[15px] text-[#a9bfd2] mb-2">{t("account.noFavorites")}</p>
                  <p className="text-[13px] text-[#93a8bc] mb-5">{t("workspace.openLibrary")}</p>
                  <Link href="/library" className="text-[13px] font-semibold text-[#eef3f8] underline decoration-[#7fd4e6] underline-offset-4">{t("account.browseLibrary")}</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {favorites.map((f) => {
                    const p = pubFromFav(f);
                    if (!p) return null;
                    return (
                      <div key={f.id} className="border border-[rgba(127,212,230,0.14)] p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                        <div className="flex-1">
                          <p className="text-[11px] tracking-[0.12em] uppercase text-[#93a8bc] mb-2">{p.is_sample ? t("home.sampleTemplate") : t("home.publication")}</p>
                          <Link href={`/library/${p.slug}`} className="text-[16px] font-semibold text-[#eef3f8] hover:underline decoration-[#7fd4e6] underline-offset-4">{p.title}</Link>
                          <p className="text-[13px] text-[#9ab0c5] mt-2 line-clamp-2">{p.summary}</p>
                        </div>
                        <button onClick={() => removeFavorite(f.id)} disabled={busy === f.id} className="p-2 text-[#8A6A6A] hover:text-[#A44A3F] hover:bg-[rgba(120,40,35,0.18)] shrink-0" title={t("account.remove")}>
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
