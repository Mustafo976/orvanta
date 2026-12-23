"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import { CookieBanner } from "@/components/legal/CookieBanner";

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

  // Only offer providers that are actually switched on for this project.
  const [google, setGoogle] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((res) => res.json())
      .then((data) => setGoogle(Boolean(data.external?.google)))
      .catch(() => {});
  }, []);

  const signInWithEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (error) setError(error.message);
      else setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth.errorFailed"));
    }
    setLoading(false);
  };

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
    <div className="ov-signin">
      <div className="ov-signin-lang"><LanguageSelector /></div>

      {/* Earth with graticule and orbit */}
      <svg aria-hidden="true" className="ov-signin-art" viewBox="0 0 900 900">
        <g fill="none" stroke="#1f6a45" strokeOpacity="0.16">
          <circle cx="450" cy="450" r="300" />
          {[60, 150, 240].map((rx) => <ellipse key={rx} cx="450" cy="450" rx={rx} ry="300" />)}
          {[75, 160, 240].map((h) => <path key={h} d={`M${450 - Math.round(Math.sqrt(90000 - h * h))} ${450 - h}H${450 + Math.round(Math.sqrt(90000 - h * h))}M${450 - Math.round(Math.sqrt(90000 - h * h))} ${450 + h}H${450 + Math.round(Math.sqrt(90000 - h * h))}`} />)}
          <path d="M150 450H750" />
        </g>
        <g className="ov-signin-orbit">
          <circle cx="450" cy="450" r="390" fill="none" stroke="#9a6500" strokeOpacity="0.3" strokeDasharray="4 10" />
          <circle cx="450" cy="60" r="9" fill="#9a6500" />
          <circle cx="450" cy="840" r="6" fill="#2c8fd6" />
          <circle cx="840" cy="450" r="5" fill="#d94f2a" />
        </g>
      </svg>

      <div className="ov-signin-card" data-signin-card="true">
        <Link href="/" aria-label="ORVANTA home"><Image className="ov-signin-logo" src="/logo-mark.svg" alt="" width={84} height={84} priority unoptimized /></Link>
        <div className="ov-signin-name" dir="ltr">ORVANTA</div>
        <div className="ov-signin-tag">Earth Intelligence</div>
        <h1>{t("auth.title")}</h1>
        <p>{t("auth.subtitle")}</p>

        {error && (
          <div className="ov-error" role="alert">
            {error}
            {error.toLowerCase().includes("provider") || error.toLowerCase().includes("oauth") ? <p>{t("auth.oauthConfig")}</p> : null}
          </div>
        )}

        {sent ? (
          <p className="ov-signin-sent" role="status">✉️ {t("app.emailSent")}</p>
        ) : (
          <form className="ov-signin-form" onSubmit={signInWithEmail}>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("app.email")} aria-label={t("app.email")} />
            <button type="submit" disabled={loading}>{loading ? t("common.loading") : t("app.emailSend")}</button>
          </form>
        )}

        {google && <button className="ov-signin-google" onClick={signInWithGoogle} disabled={loading}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"/>
            <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.582C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"/>
          </svg>
          {loading ? t("auth.redirecting") : t("auth.google")}
        </button>}
        <Link href="/" className="ov-signin-guest">{t("auth.guest")}</Link>
        <div className="ov-signin-terms"><ShieldCheck size={15} /><span>{t("auth.terms")}</span></div>
        <Link href="/" className="ov-signin-back">{t("auth.back")}</Link>
      </div>
      <CookieBanner />
    </div>
  );
}
