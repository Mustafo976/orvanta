"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, usePathname } from "next/navigation";
import { Globe, ChevronDown, Check, X } from "lucide-react";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { functionalStorageAllowed } from "@/lib/i18n/consent";
import { useI18n } from "./LocaleProvider";

export function LanguageSelector() {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const light = pathname === "/" || pathname === "/auth/sign-in";
  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (code: Locale) => {
    setLocale(code);
    setOpen(false);
    if (functionalStorageAllowed()) {
      // eslint-disable-next-line react-hooks/immutability -- intentional browser cookie write after consent
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t("nav.language")}
        aria-haspopup="dialog"
        aria-expanded={open}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600,
          color: light ? "#425466" : "#d6e4f1", background: light ? "#fff" : "transparent",
          border: light ? "1px solid #d7e3ee" : "1px solid rgba(127,212,230,0.18)",
          padding: "7px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, maxWidth: "min(160px, 42vw)",
        }}
      >
        <Globe size={15} />
        <span style={{maxWidth: 110, overflow:'hidden', textOverflow:'ellipsis'}}>{current.native}</span>
        <ChevronDown size={14} style={{ opacity: 0.85, flexShrink:0 }} />
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("nav.language")}
          style={{ position: "fixed", inset: 0, zIndex: 4000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
        >
          <button
            aria-label="Close"
            onClick={() => setOpen(false)}
            style={{ position: "absolute", inset: 0, background: "rgba(10,18,28,0.35)", border: "none" }}
          />
          <div style={{ position: "relative", width: "min(520px, 100%)", background: "#ffffff", border: "1px solid #d7e3ee", boxShadow: "0 24px 60px rgba(0,0,0,0.22)", borderRadius: 16, padding: 16, maxHeight: "min(80vh, 640px)", overflow: "auto" }}>
            <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, marginBottom:12}}>
              <div>
                <div style={{fontSize:12, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', color:'#6f8379'}}>{t("nav.language")}</div>
                <div style={{fontSize:13, color:'#5b6b63', marginTop:4}}>{t("i18n.selectLanguage")}</div>
              </div>
              <button onClick={() => setOpen(false)} style={{border:'1px solid #d7e3ee', background:'#fff', borderRadius:8, padding:8, cursor:'pointer', color:'#425466'}} aria-label="Close"><X size={16}/></button>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:8}}>
              {LOCALES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => choose(l.code)}
                  style={{
                    width: "100%", textAlign: "left", padding: "12px 12px", fontSize: 14,
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                    background: l.code===locale ? "#eef6f1" : "#fbfdfc",
                    color: "#243b53", border: l.code===locale ? "1px solid #9fcdb7" : "1px solid #e3ece7", borderRadius: 10, cursor: "pointer",
                  }}
                >
                  <span style={{ fontWeight: l.code===locale ? 700 : 500 }}>{l.native}</span>
                  {l.code===locale ? <Check size={15} color="#2f7a57" /> : <span style={{fontSize:11, color:'#7b8a97'}}>{l.code.toUpperCase()}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
