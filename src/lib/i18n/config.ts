export const LOCALES = [
  { code: "en", name: "English", native: "English", dir: "ltr" },
  { code: "zh", name: "Chinese (Simplified)", native: "简体中文", dir: "ltr" },
  { code: "ru", name: "Russian", native: "Русский", dir: "ltr" },
  { code: "uz", name: "Uzbek", native: "Oʻzbekcha", dir: "ltr" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", dir: "ltr" },
  { code: "es", name: "Spanish", native: "Español", dir: "ltr" },
  { code: "ar", name: "Arabic", native: "العربية", dir: "rtl" },
  { code: "fr", name: "French", native: "Français", dir: "ltr" },
  { code: "pt", name: "Portuguese", native: "Português", dir: "ltr" },
  { code: "hi", name: "Hindi", native: "हिन्दी", dir: "ltr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "orvanta_locale";

export function isLocale(v: string | null | undefined): v is Locale {
  return LOCALES.some((l) => l.code === v);
}
export function getDir(locale: Locale) {
  return LOCALES.find((l) => l.code === locale)?.dir ?? "ltr";
}

const INTL_TAGS: Record<Locale, string> = {
  en: "en-US",
  zh: "zh-CN",
  ru: "ru-RU",
  uz: "uz-UZ",
  vi: "vi-VN",
  es: "es-ES",
  ar: "ar-SA",
  fr: "fr-FR",
  pt: "pt-PT",
  hi: "hi-IN",
};

export function intlLocale(locale: Locale) {
  return INTL_TAGS[locale] || "en-US";
}
