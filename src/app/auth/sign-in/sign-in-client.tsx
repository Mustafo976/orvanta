"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignInClient() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account";
  const errorParam = searchParams.get("error");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "auth_callback_error"
      ? "Authentication could not be completed. Please try again."
      : errorParam === "missing_code"
        ? "The sign-in link was incomplete. Please try again."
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
      setError(e instanceof Error ? e.message : "Sign-in failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060d18] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{backgroundImage:'radial-gradient(1px 1px at 15% 20%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 70% 30%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 85% 70%, rgba(255,255,255,0.5), transparent), radial-gradient(ellipse 700px 360px at 70% 40%, rgba(46,120,180,0.16), transparent 70%)'}} />
      <div className="p-6 relative">
        <Link href="/" className="inline-block">
          <Image src="/logo-orvanta-light.svg" alt="ORVANTA" width={200} height={46} className="h-9 w-auto" />
        </Link>
      </div>
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative">
        <div className="w-full max-w-[480px] bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-10 md:p-12">
          <p className="eyebrow eyebrow-dark mb-5">Account</p>
          <h1 className="font-serif text-[36px] text-[#eef3f8] leading-[1.15] mb-4">Sign in to ORVANTA</h1>
          <p className="text-[15px] leading-7 text-[#a9bfd2] mb-8">
            Save observations, keep favorite research, and build your personal Earth-observation collection.
          </p>

          {error && (
            <div className="mb-6 p-4 bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] text-[14px] text-[#f2b8b1] leading-6">
              {error}
              {error.toLowerCase().includes("provider") || error.toLowerCase().includes("oauth") ? (
                <p className="mt-2 text-[13px] text-[#e7c2bc]">
                  Google sign-in requires OAuth configuration in the Supabase project dashboard. See docs/PRODUCTION_STATUS.md for setup steps.
                </p>
              ) : null}
            </div>
          )}

          <button
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-[#071425] text-[#eef3f8] px-6 py-4 text-[14px] font-semibold tracking-[0.01em] hover:bg-[#081321] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"/>
              <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"/>
              <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.582C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"/>
            </svg>
            {loading ? "Redirecting..." : "Continue with Google"}
          </button>

          <p className="mt-6 text-[12px] leading-6 text-[#93a8bc] text-center">
            By signing in, you agree to use ORVANTA responsibly. Your account is used only for authentication and saving your own observations.
          </p>

          <hr className="hairline my-8" />

          <div className="text-center">
            <p className="text-[14px] text-[#a9bfd2] mb-3">Just exploring?</p>
            <Link href="/explore" className="text-[14px] font-semibold text-[#eef3f8] underline decoration-[#7fd4e6] underline-offset-4 hover:text-[#c8edf5]">
              Continue as guest
            </Link>
          </div>
        </div>
      </div>
      <div className="p-6 text-center text-[12px] text-[#93a8bc] relative">
        <Link href="/" className="hover:text-[#eef3f8]">← Back to home</Link>
      </div>
    </div>
  );
}
