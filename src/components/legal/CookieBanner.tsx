"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/LocaleProvider";

const KEY = "orvanta_cookie_prefs";

type Prefs = { essential: true; functional: boolean; analytics: boolean; decided: boolean };

const defaultPrefs: Prefs = { essential: true, functional: false, analytics: false, decided: false };


export function CookieBanner() {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [show, setShow] = useState(false);
  const [customize, setCustomize] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<Prefs>;
        const p: Prefs = { ...defaultPrefs, ...parsed, essential: true };
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPrefs(p); setShow(!p.decided);
        return;
      } catch {}
    }
    setShow(true);
  }, []);

  const save = (next: Prefs) => {
    const v: Prefs = { ...next, essential: true, decided: true };
    localStorage.setItem(KEY, JSON.stringify(v));
    setPrefs(v); setShow(false); setCustomize(false);
  };

  if (!show) return (
    <button onClick={()=>setShow(true)} className="fixed bottom-4 left-4 z-40 text-[10px] tracking-[0.08em] uppercase text-[#8fa4b8] bg-[#0d1e33]/90 border border-[rgba(127,212,230,0.14)] px-3 py-2 hover:text-[#cfe0ef]">
      {t("cookie.title")}
    </button>
  );

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-lg z-50 bg-[#0d1e33]/96 backdrop-blur-xl border border-[rgba(127,212,230,0.2)] p-5 shadow-2xl">
      <p className="text-[14px] font-semibold text-[#eef3f8] mb-2">{t("cookie.title")}</p>
      <p className="text-[12px] leading-6 text-[#b7c9da] mb-4">{t("cookie.body")} <Link href="/cookies" className="text-[#9fd3e2] underline">{t("legal.cookies")}</Link>.</p>
      {customize && (
        <div className="space-y-2 mb-4 text-[12px] text-[#cfe0ef]">
          <label className="flex items-center gap-2"><input type="checkbox" checked disabled /> {t("cookie.essential")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.functional} onChange={e=>setPrefs(p=>({...p,functional:e.target.checked}))} /> {t("cookie.functional")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.analytics} onChange={e=>setPrefs(p=>({...p,analytics:e.target.checked}))} /> {t("cookie.analytics")}</label>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={()=>save({ ...prefs, functional:true, analytics:false })} className="btn-primary !py-2 !px-4 !text-[11px]">{t("cookie.accept")}</button>
        <button onClick={()=>save({ ...prefs, functional:false, analytics:false })} className="btn-outline-dark !py-2 !px-4 !text-[11px]">{t("cookie.reject")}</button>
        {!customize ? (
          <button onClick={()=>setCustomize(true)} className="text-[11px] text-[#9ab0c5] px-2">{t("cookie.customize")}</button>
        ) : (
          <button onClick={()=>save(prefs)} className="text-[11px] text-[#9fd3e2] px-2">{t("cookie.save")}</button>
        )}
      </div>
    </div>
  );
}
