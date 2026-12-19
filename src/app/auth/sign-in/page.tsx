import { Suspense } from "react";
import { SignInClient } from "./sign-in-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to ORVANTA to save observations and build your personal research collection.",
};

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060d18]" />}>
      <SignInClient />
    </Suspense>
  );
}
