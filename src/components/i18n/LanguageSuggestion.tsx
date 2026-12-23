"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { functionalStorageAllowed } from "@/lib/i18n/consent";
import { useI18n } from "./LocaleProvider";

function detectLocale(): Locale | null {
  const raw = (navigator.languages?.[0] || navigator.language || "").toLowerCase();
  const base = raw.split("-")[0];
  if (base === "zh") return "zh";
  return (LOCALES.find((l) => l.code === base)?.code as Locale) || null;
}

export function LanguageSuggestion() {
  const { locale, setLocale, t } = useI18n();
  const pathname = usePathname();
  const light = pathname === "/" || pathname === "/auth/sign-in";
  const [suggestion, setSuggestion] = useState<Locale | null>(null);

  useEffect(() => {
    const hasExplicit = document.cookie.split("; ").some((c) => c.startsWith(`${LOCALE_COOKIE}=`));
    const detected = detectLocale();
    if (!hasExplicit && detected && detected !== locale) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time browser-language suggestion
      setSuggestion(detected);
    }
  }, [locale]);

  if (!suggestion) return null;
  const native = LOCALES.find((l) => l.code === suggestion)?.native || suggestion;
  const choose = () => {
    setLocale(suggestion);
    if (functionalStorageAllowed()) {
      document.cookie = `${LOCALE_COOKIE}=${suggestion}; path=/; max-age=31536000; samesite=lax`;
    }
    setSuggestion(null);
  };

  return (
    <div className={light ? "fixed top-20 right-4 z-[2500] max-w-xs bg-white/97 border border-[#dbe5df] shadow-xl rounded-xl p-3 text-[12px] text-[#355246]" : "fixed top-20 right-4 z-[2500] max-w-xs bg-[#0d1e33]/95 border border-[rgba(127,212,230,0.2)] shadow-xl p-3 text-[12px] text-[#cfe0ef]"}>
      <p>{t("language.suggest").replace("{language}", native)}</p>
      <div className="flex gap-3 mt-2">
        <button onClick={choose} className={light ? "font-semibold text-[#8E6417]" : "text-[#9fd3e2]"}>{t("language.switch")}</button>
        <button onClick={() => setSuggestion(null)} className={light ? "text-[#6f8379]" : "text-[#8fa4b8]"}>{t("common.close")}</button>
      </div>
    </div>
  );
}
