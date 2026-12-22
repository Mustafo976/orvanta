"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { t as translate } from "@/lib/i18n/messages";
import { getDir, intlLocale, type Locale } from "@/lib/i18n/config";

type Ctx = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  dir: "ltr" | "rtl";
  formatDate: (value: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
};

const I18nContext = createContext<Ctx>({
  locale: "en",
  setLocale: () => {},
  t: (k) => k,
  dir: "ltr",
  formatDate: (v) => String(v),
  formatNumber: (v) => String(v),
});

export function LocaleProvider({ locale: initialLocale, children }: { locale: Locale; children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  useEffect(() => {
    // Keep client locale in sync when a server refresh returns a persisted preference.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(initialLocale);
  }, [initialLocale]);

  const dir = getDir(locale);

  useEffect(() => {
    // Update the document shell for client-side locale changes (not persisted storage).
    document.documentElement.lang = intlLocale(locale);
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<Ctx>(() => ({
    locale,
    setLocale: setLocaleState,
    dir,
    t: (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    formatDate: (value: Date | string, options?: Intl.DateTimeFormatOptions) => {
      const date = typeof value === "string" ? new Date(value.length === 10 ? `${value}T00:00:00Z` : value) : value;
      return new Intl.DateTimeFormat(intlLocale(locale), options || { dateStyle: "medium" }).format(date);
    },
    formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(intlLocale(locale), options).format(value),
  }), [locale, dir]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
