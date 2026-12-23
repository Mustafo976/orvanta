"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { DEFAULT_COOKIE_PREFS, readCookiePrefs, writeCookiePrefs, type CookiePrefs } from "@/lib/i18n/consent";

export function CookieBanner() {
  const { t } = useI18n();
  const pathname = usePathname();
  const light = pathname === "/" || pathname === "/auth/sign-in";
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
    <button onClick={open} style={{position:'fixed',bottom:12,left:12,zIndex:3000}} className={light ? "text-[10px] tracking-[0.06em] uppercase text-[#4b6b57] bg-white/95 border border-[#cfdfe6] px-3 py-2 shadow-sm hover:text-[#1f6a45]" : "text-[10px] tracking-[0.08em] uppercase text-[#8fa4b8] bg-[#0d1e33]/90 border border-[rgba(127,212,230,0.14)] px-3 py-2 hover:text-[#cfe0ef]"} aria-label={t("cookie.change")}>
      {changed ? t("cookie.saved") : t("cookie.title")}
    </button>
  );

  return (
    <div style={{position:'fixed',bottom:16,left:16,right:16,zIndex:3000,maxWidth:560}} className={light ? "md:left-auto md:right-6 bg-white/98 backdrop-blur-xl border border-[#d3e1da] p-5 shadow-2xl text-[#243b53]" : "md:left-auto md:right-6 bg-[#0d1e33]/96 backdrop-blur-xl border border-[rgba(127,212,230,0.2)] p-5 shadow-2xl text-[#eef3f8]"}>
      <p className="text-[14px] font-semibold mb-2">{t("cookie.title")}</p>
      <p className={"text-[12px] leading-6 mb-4 " + (light?"text-[#556b61]":"text-[#b7c9da]")}>{t("cookie.body")} <Link href="/cookies" className={light?"text-[#2f7a57] underline":"text-[#9fd3e2] underline"}>{t("legal.cookies")}</Link>.</p>
      {customize && (
        <div className={"space-y-2 mb-4 text-[12px] " + (light?"text-[#355246]":"text-[#cfe0ef]")}>
          <label className="flex items-center gap-2"><input type="checkbox" checked disabled /> {t("cookie.essential")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.functional} onChange={e=>setPrefs(p=>({...p,functional:e.target.checked}))} /> {t("cookie.functional")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.analytics} onChange={e=>setPrefs(p=>({...p,analytics:e.target.checked}))} /> {t("cookie.analytics")}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.marketing} onChange={e=>setPrefs(p=>({...p,marketing:e.target.checked}))} /> {t("cookie.marketing")}</label>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={()=>save({ ...prefs, functional:true, analytics:false, marketing:false })} className={light ? "!py-2 !px-4 !text-[11px] rounded-lg bg-[#2f7a57] text-white border border-[#2f7a57] cursor-pointer font-semibold" : "btn-primary !py-2 !px-4 !text-[11px]"}>{t("cookie.accept")}</button>
        <button onClick={()=>save({ ...prefs, functional:false, analytics:false, marketing:false })} className={light ? "!py-2 !px-4 !text-[11px] rounded-lg bg-white text-[#355246] border border-[#cfddd5] cursor-pointer font-semibold" : "btn-outline-dark !py-2 !px-4 !text-[11px]"}>{t("cookie.reject")}</button>
        {!customize ? (
          <button onClick={()=>setCustomize(true)} className="text-[11px] px-2" style={{color:light?'#2f7a57':'#9ab0c5'}}>{t("cookie.customize")}</button>
        ) : (
          <button onClick={()=>save(prefs)} className="text-[11px] px-2" style={{color:light?'#2f7a57':'#9fd3e2'}}>{t("cookie.save")}</button>
        )}
      </div>
    </div>
  );
}
