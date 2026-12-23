"use client";
import { usePathname } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { LanguageSuggestion } from "@/components/i18n/LanguageSuggestion";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspace = pathname === "/";
  const isSignIn = pathname === "/auth/sign-in";
  return (
    <div className={isWorkspace ? "h-screen flex flex-col overflow-hidden bg-[#060d18] text-[#eef3f8]" : isSignIn ? "min-h-screen flex flex-col bg-[#f4f8f5] text-[#243b53]" : "min-h-screen flex flex-col bg-[#060d18] text-[#eef3f8]"}>
      {children}
      {!isWorkspace && !isSignIn && <Footer />}
      <LanguageSuggestion />
      <CookieBanner />
      <ServiceWorkerRegister />
    </div>
  );
}
