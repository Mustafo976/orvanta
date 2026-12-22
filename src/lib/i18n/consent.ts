const KEY = "orvanta_cookie_prefs";

export type CookiePrefs = {
  essential: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  decided: boolean;
};

export const DEFAULT_COOKIE_PREFS: CookiePrefs = {
  essential: true,
  functional: false,
  analytics: false,
  marketing: false,
  decided: false,
};

export function readCookiePrefs(): CookiePrefs {
  if (typeof window === "undefined") return DEFAULT_COOKIE_PREFS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_COOKIE_PREFS;
    const parsed = JSON.parse(raw) as Partial<CookiePrefs>;
    return { ...DEFAULT_COOKIE_PREFS, ...parsed, essential: true };
  } catch {
    return DEFAULT_COOKIE_PREFS;
  }
}

export function functionalStorageAllowed(): boolean {
  return readCookiePrefs().functional;
}

export function writeCookiePrefs(prefs: CookiePrefs) {
  if (typeof window === "undefined") return;
  const value: CookiePrefs = { ...prefs, essential: true, decided: true };
  window.localStorage.setItem(KEY, JSON.stringify(value));
}
