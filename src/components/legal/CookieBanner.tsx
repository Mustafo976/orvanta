"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { DEFAULT_COOKIE_PREFS, readCookiePrefs, writeCookiePrefs, type CookiePrefs } from "@/lib/i18n/consent";

export function CookieBanner() {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState<CookiePrefs>(DEFAULT_COOKIE_PREFS);
  const [show, setShow] = useState(false);
  const [customize, setCustomize] = useState(false);

  useEffect(() => {
    const p = readCookiePrefs();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only storage read
    setPrefs(p);
    setShow(!p.decided);
    const reopen = () => { setPrefs(readCookiePrefs()); setShow(true); setCustomize(true); };
    window.addEventListener("orvanta:cookies", reopen);
    return () => window.removeEventListener("orvanta:cookies", reopen);
  }, []);

  const save = (next: CookiePrefs) => {
    const value: CookiePrefs = { ...next, essential: true, decided: true };
    writeCookiePrefs(value);
    setPrefs(value);
    setShow(false);
    setCustomize(false);
  };

  if (!show) return null;
  const check = (key: "functional" | "analytics" | "marketing") => (
    <label><input type="checkbox" checked={prefs[key]} onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))} /> {t(`cookie.${key}`)}</label>
  );

  return (
    <div className="ov-cookie" role="region" aria-label={t("cookie.title")}>
      <p>{t("cookie.body")} <Link href="/cookies">{t("legal.cookies")}</Link></p>
      {customize && (
        <div className="ov-cookie-options">
          <label><input type="checkbox" checked disabled /> {t("cookie.essential")}</label>
          {check("functional")}{check("analytics")}{check("marketing")}
        </div>
      )}
      <div className="ov-cookie-actions">
        <button className="ov-btn-primary" onClick={() => save({ ...prefs, functional: true, analytics: false, marketing: false })}>{t("cookie.accept")}</button>
        <button onClick={() => save({ ...prefs, functional: false, analytics: false, marketing: false })}>{t("cookie.reject")}</button>
        {customize
          ? <button onClick={() => save(prefs)}>{t("cookie.save")}</button>
          : <button onClick={() => setCustomize(true)}>{t("cookie.customize")}</button>}
      </div>
    </div>
  );
}
