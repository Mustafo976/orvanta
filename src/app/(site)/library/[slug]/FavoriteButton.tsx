"use client";
import { useState } from "react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/i18n/LocaleProvider";

export function FavoriteButton({ publicationId, userId, initialSaved }: { publicationId: string; userId: string | null; initialSaved: boolean }) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const toggle = async () => {
    if (!userId) { setMsg(t("workspace.signInToSave")); setNeedsSignIn(true); return; }
    setBusy(true); setMsg(null); setNeedsSignIn(false);
    const supabase = createClient();
    try {
      if (saved) {
        const { error } = await supabase.from("favorites").delete().eq("user_id", userId).eq("publication_id", publicationId);
        if (error) throw error;
        setSaved(false);
      } else {
        const { error } = await supabase.from("favorites").insert({ user_id: userId, publication_id: publicationId });
        if (error) throw error;
        setSaved(true);
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Error");
    } finally { setBusy(false); }
  };

  return (
    <div>
      <button onClick={toggle} disabled={busy} className="btn-outline-dark !py-3 !px-5 !text-[12px]">
        {busy ? <Loader2 size={15} className="animate-spin" /> : saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        {saved ? t("library.saved") : t("library.saveFavorite")}
      </button>
      {msg && <p className="mt-3 text-[13px] text-[#e8d8a8] bg-[rgba(20,38,60,0.7)] border border-[#D7CDAA] p-3">{msg} {needsSignIn && <a href="/auth/sign-in?next=/library" className="underline font-semibold">{t("common.signIn")}</a>}</p>}
    </div>
  );
}