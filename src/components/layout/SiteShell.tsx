"use client";
import { usePathname } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { CookieBanner } from "@/components/legal/CookieBanner";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const isWorkspace = usePathname() === "/";
  return (
    <div className={isWorkspace ? "ov-shell ov-shell-fixed" : "ov-shell"}>
      {children}
      {!isWorkspace && <Footer />}
      <CookieBanner />
      <ServiceWorkerRegister />
    </div>
  );
}
