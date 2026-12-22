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
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const p = readCookiePrefs();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(p);
    setShow(!p.decided);
  }, []);

  const save = (next: CookiePrefs) => {
    const value: CookiePrefs = { ...next, essential: true, decided: true };
    writeCookiePrefs(value);
    setPrefs(value);
    setShow(false);
    setCustomize(false);
    setChanged(true);
  };

  const open = () => {
    setPrefs(readCookiePrefs());
    setShow(true);
    setChanged(false);
  };

  if (!show) return (
    <button onClick={open} style={{position:'fixed',bottom:16,left:16,zIndex:40}} className="text-[10px] tracking-[0.08em] uppercase text-[#8fa4b8] bg-[#0d1e33]/90 border border-[rgba(127,212,230,0.14)] px-3 py-2 hover:text-[#cfe0ef]" aria-label={t("cookie.change")}>
      {changed ? t("cookie.saved") : t("cookie.title")}
    </button>
  );

  return (
    <div style={{position:'fixed',bottom:16,left:16,right:16,zIndex:50,maxWidth:560}} className="md:left-auto md:right-6 bg-[#0d1e33]/96 backdrop-blur-xl border border-[rgba(127,212,230,0.2)] p-5 shadow-2xl">
      <p className="text-[14px] font-semibold text-[#eef3f8] mb-2">{t("cookie.title")}</p>
      <p className="text-[12px] leading-6 text-[#b7c9da] mb-4">{t("cookie.body")} <Link href="/cookies" className="text-[#9fd3e2] underline">{t("legal.cookies")}</Link>.</p>
      {customize && (
        <div className="space-y-2 mb-4 text-[12px] text-[#cfe0ef]">
          <label className="flex items-center gap-2"><input type="checkbox" checked disabled /> {t("cookie.essential")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.functional} onChange={e=>setPrefs(p=>({...p,functional:e.target.checked}))} /> {t("cookie.functional")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.analytics} onChange={e=>setPrefs(p=>({...p,analytics:e.target.checked}))} /> {t("cookie.analytics")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.marketing} onChange={e=>setPrefs(p=>({...p,marketing:e.target.checked}))} /> {t("cookie.marketing")}</label>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={()=>save({ ...prefs, functional:true, analytics:false, marketing:false })} className="btn-primary !py-2 !px-4 !text-[11px]">{t("cookie.accept")}</button>
        <button onClick={()=>save({ ...prefs, functional:false, analytics:false, marketing:false })} className="btn-outline-dark !py-2 !px-4 !text-[11px]">{t("cookie.reject")}</button>
        {!customize ? (
          <button onClick={()=>setCustomize(true)} className="text-[11px] text-[#9ab0c5] px-2">{t("cookie.customize")}</button>
        ) : (
          <button onClick={()=>save(prefs)} className="text-[11px] text-[#9fd3e2] px-2">{t("cookie.save")}</button>
        )}
      </div>
    </div>
  );
}
