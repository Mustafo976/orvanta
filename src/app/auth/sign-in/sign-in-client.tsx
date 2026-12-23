"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ShieldCheck, Globe2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import { CookieBanner } from "@/components/legal/CookieBanner";

const MAP_BACKGROUND = {
  backgroundImage: [
    "radial-gradient(ellipse 680px 480px at 18% 22%, rgba(47,122,87,0.13), transparent 70%)",
    "radial-gradient(ellipse 620px 460px at 84% 74%, rgba(127,184,201,0.18), transparent 70%)",
    "radial-gradient(ellipse 480px 340px at 78% 16%, rgba(184,134,43,0.10), transparent 70%)",
    "linear-gradient(rgba(47,122,87,0.045) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(47,122,87,0.045) 1px, transparent 1px)",
    "linear-gradient(160deg, #f6faf7 0%, #eef5f1 48%, #f4f7f2 100%)",
  ].join(", "),
  backgroundSize: "auto, auto, auto, 44px 44px, 44px 44px, auto",
};

export function SignInClient() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account";
  const errorParam = searchParams.get("error");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "auth_callback_error"
      ? t("auth.errorAuth")
      : errorParam === "missing_code"
        ? t("auth.errorLink")
        : null,
  );

  const signInWithGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
      }
      // On success the browser redirects to Google.
    } catch (e) {
      setError(e instanceof Error ? e.message : t("auth.errorFailed"));
      setLoading(false);
    }
  };

  return (
    <div className="relative" style={{...MAP_BACKGROUND, minHeight:"100vh", width:"100%", display:"flex", alignItems:"center", justifyContent:"center", padding:"56px 16px 40px", overflowX:"hidden", overflowY:"auto"}}>
      <div style={{position:'absolute', top:16, right:16, zIndex:30, maxWidth:'calc(100% - 32px)'}}><LanguageSelector /></div>
      {/* soft map contours / graticule */}
      <svg aria-hidden="true" className="pointer-events-none opacity-[0.55]" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style={{position:'absolute', inset:0, width:'100%', height:'100%'}}>
        <defs>
          <radialGradient id="glowWarm" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#B8862B" stopOpacity="0.16" /><stop offset="100%" stopColor="#B8862B" stopOpacity="0" /></radialGradient>
          <radialGradient id="glowCool" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#2F7A57" stopOpacity="0.12" /><stop offset="100%" stopColor="#2F7A57" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="720" cy="450" r="430" fill="url(#glowWarm)" />
        <circle cx="300" cy="720" r="360" fill="url(#glowCool)" />
        <g fill="none" stroke="#8E6417" strokeOpacity="0.13" strokeWidth="1">
          <ellipse cx="720" cy="450" rx="520" ry="240" transform="rotate(-18 720 450)" />
          <ellipse cx="720" cy="450" rx="430" ry="190" transform="rotate(-18 720 450)" />
          <ellipse cx="720" cy="450" rx="340" ry="145" transform="rotate(-18 720 450)" />
          <circle cx="720" cy="450" r="330" strokeDasharray="4 8" />
          <circle cx="720" cy="450" r="520" strokeDasharray="2 10" />
          <path d="M0 450 H1440 M720 0 V900" strokeOpacity="0.08" />
        </g>
        <g fill="#8E6417" fillOpacity="0.22">
          <circle cx="1080" cy="260" r="4" />
          <circle cx="340" cy="640" r="3" />
          <circle cx="980" cy="700" r="3" />
        </g>
      </svg>

      {/* Centered square entrance card */}
      <div
        className="relative z-10 flex flex-col items-center justify-center text-center"
        data-signin-card="true"
        style={{
          width: "min(440px, calc(100vw - 32px))",
          minHeight: "min(440px, calc(100vw - 32px))",
          padding: "40px 36px 32px",
          borderRadius: 24,
          margin: "0 auto",
          background: "linear-gradient(180deg, rgba(255,255,255,0.985), rgba(248,252,249,0.96))",
          border: "1px solid #dce8e1",
          boxShadow: "0 32px 84px rgba(31,58,46,0.13), 0 8px 22px rgba(31,58,46,0.06), inset 0 1px 0 #ffffff",
          backdropFilter: "blur(14px)",
        }}
      >
        <div style={{width:48, height:3, borderRadius:99, background:"linear-gradient(90deg,#2f7a57,#b8862b)"}} className="mb-6" />

        <Link href="/" className="inline-flex flex-col items-center gap-2" aria-label="ORVANTA home">
          <Image src="/logo-orvanta.svg" alt="ORVANTA" width={210} height={48} priority className="h-[52px] w-auto" />
        </Link>

        <div className="w-full" style={{height:1, background:"linear-gradient(90deg,transparent,#e2eae4,transparent)"}} />

        <p className="mt-6 mb-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E6417]">
          <Globe2 size={13} /> {t("auth.account")}
        </p>
        <h1 className="font-serif text-[34px] leading-[1.15] text-[#243b53] mb-3">{t("auth.title")}</h1>
        <p className="text-[14px] leading-7 text-[#5f7268] mb-7 max-w-[340px]">{t("auth.subtitle")}</p>

        {error && (
          <div className="w-full mb-5 p-3.5 rounded-xl bg-[#fff5f5] border border-[#f2d6d6] text-[13px] text-[#a33] leading-6">
            {error}
            {error.toLowerCase().includes("provider") || error.toLowerCase().includes("oauth") ? (
              <p className="mt-1.5 text-[12px] text-[#a55]">{t("auth.oauthConfig")}</p>
            ) : null}
          </div>
        )}

        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white text-[#243b53] px-6 py-3.5 rounded-xl text-[14px] font-semibold border border-[#d4e0d9] hover:border-[#b8862b] hover:shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          style={{boxShadow:"0 2px 8px rgba(31,58,46,0.05)"}}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"/>
            <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.582C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"/>
          </svg>
          {loading ? t("auth.redirecting") : t("auth.google")}
        </button>

        <p className="mt-5 inline-flex items-start gap-2 text-[11px] leading-5 text-[#7a8a82] max-w-[340px] text-center">
          <ShieldCheck size={14} className="shrink-0 mt-0.5 text-[#2f7a57]" />
          <span>{t("auth.terms")}</span>
        </p>

        <div className="w-full my-6" style={{height:1, background:"linear-gradient(90deg,transparent,#e2eae4,transparent)"}} />

        <p className="text-[13px] text-[#5f7268] mb-2">{t("auth.exploring")}</p>
        <Link href="/" className="inline-block text-[14px] font-semibold text-[#8E6417] underline decoration-[#b8862b] underline-offset-4 hover:text-[#6f4e11]">
          {t("auth.guest")}
        </Link>

        <Link href="/" className="mt-7 inline-flex items-center gap-1.5 text-[12px] text-[#6f8379] hover:text-[#2f7a57]">
          <ArrowLeft size={13} className="rtl:rotate-180" /> {t("auth.back")}
        </Link>
      </div>
      <CookieBanner />
    </div>
  );
}
