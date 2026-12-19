"use client";

import { createContext, useContext, useMemo } from "react";
import { t as translate, getMessages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";

type Ctx = { locale: Locale; t: (key: string) => string; dir: "ltr" | "rtl" };
const I18nContext = createContext<Ctx>({ locale: "en", t: (k) => k, dir: "ltr" });

export function LocaleProvider({ locale, dir, children }: { locale: Locale; dir: "ltr" | "rtl"; children: React.ReactNode }) {
  const value = useMemo<Ctx>(() => ({ locale, dir, t: (key: string) => translate(locale, key) }), [locale, dir]);
  // also expose messages for components that need direct access
  void getMessages(locale);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
