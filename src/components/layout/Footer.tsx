"use client";

import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { ACCOUNTS_ENABLED } from "@/lib/config";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#e9f1ec] text-[#2a3b33] border-t border-[#dbe5df]">
      <div className="container-shell py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="lg:col-span-5">
            <Image src="/logo-orvanta.svg" alt="ORVANTA" width={220} height={50} className="h-10 w-auto mb-6" />
            <p className="text-[15px] leading-7 text-[#41524a] max-w-md">{t("footer.tagline")}</p>
            <p className="mt-6 text-[13px] leading-6 text-[#5f7268] max-w-md">{t("footer.independent")}</p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8a5a00] mb-5">{t("footer.platform")}</h3>
              <ul className="space-y-3">
                <li><Link href="/" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.workspace")}</Link></li>
                <li><Link href="/research" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.research")}</Link></li>
                <li><Link href="/library" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.library")}</Link></li>
                <li><Link href="/about" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.about")}</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8a5a00] mb-5">{t("footer.research")}</h3>
              <ul className="space-y-3">
                <li><Link href="/research/forest-change" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("research.cat.forest-change.name")}</Link></li>
                <li><Link href="/research/water-watch" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("research.cat.water-watch.name")}</Link></li>
                <li><Link href="/research/urban-growth" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("research.cat.urban-growth.name")}</Link></li>
                <li><Link href="/research/climate-insights" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("research.cat.climate-insights.name")}</Link></li>
              </ul>
            </div>
            {ACCOUNTS_ENABLED && (
              <div>
                <h3 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8a5a00] mb-5">{t("footer.account")}</h3>
                <ul className="space-y-3">
                  <li><Link href="/auth/sign-in" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.signIn")}</Link></li>
                  <li><Link href="/account" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("nav.account")}</Link></li>
                </ul>
              </div>
            )}
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8a5a00] mb-5">{t("footer.legal")}</h3>
              <ul className="space-y-3">
                <li><Link href="/privacy" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("legal.privacy")}</Link></li>
                <li><Link href="/cookies" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("legal.cookies")}</Link></li>
                <li><Link href="/terms" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("legal.terms")}</Link></li>
                <li><Link href="/data-attribution" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("legal.data")}</Link></li>
                <li><Link href="/contact" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("legal.contact")}</Link></li>
                <li><Link href="/methods" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("g.methods")}</Link></li>
                <li><Link href="/licenses" className="text-[14px] text-[#41524a] hover:text-[#1c2b24] transition-colors">{t("g.licenses")}</Link></li>
              </ul>
            </div>
          </div>
        </div>
        <hr className="hairline my-2" />
        <div className="flex flex-col md:flex-row justify-between gap-4 text-[12px] text-[#5f7268] tracking-[0.01em] pt-6">
          <p>© {new Date().getFullYear()} ORVANTA. {t("footer.builtBy")}</p>
          <p>{t("footer.credit")}</p>
        </div>
      </div>
    </footer>
  );
}
