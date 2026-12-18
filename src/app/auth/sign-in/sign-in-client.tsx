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
    <div className="min-h-screen bg-[#F2F0E8] flex flex-col">
      <div className="p-6">
        <Link href="/" className="inline-block">
          <Image src="/logo-orvanta.svg" alt="ORVANTA" width={200} height={46} className="h-9 w-auto" />
        </Link>
      </div>
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[480px] bg-white border border-[rgba(20,40,61,0.1)] p-10 md:p-12">
          <p className="eyebrow eyebrow-dark mb-5">Account</p>
          <h1 className="font-serif text-[36px] text-[#14283D] leading-[1.15] mb-4">Sign in to ORVANTA</h1>
          <p className="text-[15px] leading-7 text-[#526577] mb-8">
            Save observations, keep favorite research, and build your personal Earth-observation collection.
          </p>

          {error && (
            <div className="mb-6 p-4 bg-[#FDF3F1] border border-[#E8CFC9] text-[14px] text-[#7A2E25] leading-6">
              {error}
              {error.toLowerCase().includes("provider") || error.toLowerCase().includes("oauth") ? (
                <p className="mt-2 text-[13px] text-[#6A3A33]">
                  Google sign-in requires OAuth configuration in the Supabase project dashboard. See docs/PRODUCTION_STATUS.md for setup steps.
                </p>
              ) : null}
            </div>
          )}

          <button
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-[#14283D] text-[#F2F0E8] px-6 py-4 text-[14px] font-semibold tracking-[0.01em] hover:bg-[#0E1D2E] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"/>
              <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"/>
              <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.582C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"/>
            </svg>
            {loading ? "Redirecting..." : "Continue with Google"}
          </button>

          <p className="mt-6 text-[12px] leading-6 text-[#7A8A99] text-center">
            By signing in, you agree to use ORVANTA responsibly. Your account is used only for authentication and saving your own observations.
          </p>

          <hr className="hairline my-8" />

          <div className="text-center">
            <p className="text-[14px] text-[#526577] mb-3">Just exploring?</p>
            <Link href="/explore" className="text-[14px] font-semibold text-[#14283D] underline decoration-[#D7B875] underline-offset-4 hover:text-[#0E1D2E]">
              Continue as guest
            </Link>
          </div>
        </div>
      </div>
      <div className="p-6 text-center text-[12px] text-[#7A8A99]">
        <Link href="/" className="hover:text-[#14283D]">← Back to home</Link>
      </div>
    </div>
  );
}
