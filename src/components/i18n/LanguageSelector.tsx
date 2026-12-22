"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Globe, ChevronDown, Check } from "lucide-react";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { functionalStorageAllowed } from "@/lib/i18n/consent";
import { useI18n } from "./LocaleProvider";

export function LanguageSelector() {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const light = pathname === "/";
  const ref = useRef<HTMLDivElement>(null);
  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = (code: Locale) => {
    setLocale(code);
    setOpen(false);
    if (functionalStorageAllowed()) {
      // eslint-disable-next-line react-hooks/immutability -- intentional browser cookie write after consent
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    }
  };

  const btnStyle: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600,
    color: light ? "#425466" : "#d6e4f1", background: "transparent",
    border: light ? "1px solid #d7e3ee" : "1px solid rgba(127,212,230,0.18)",
    padding: "8px 10px", borderRadius: 8, cursor: "pointer",
  };

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <button onClick={() => setOpen((v) => !v)} style={btnStyle} aria-label="Language selector" aria-expanded={open}>
        <Globe size={15} />
        <span>{current.native}</span>
        <ChevronDown size={14} style={{ opacity: 0.8, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && (
        <div style={{ position: "absolute", right: 0, marginTop: 8, width: 220, background: light ? "#ffffff" : "#0d1e33", border: light ? "1px solid #d7e3ee" : "1px solid rgba(127,212,230,0.18)", boxShadow: "0 12px 28px rgba(0,0,0,0.14)", zIndex: 80, padding: 4, maxHeight: 320, overflow: "auto", borderRadius: 10 }}>
          {LOCALES.map((l) => (
            <button key={l.code} onClick={() => choose(l.code)} style={{ width: "100%", textAlign: "left", padding: "10px 10px", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: l.code===locale ? (light?"#f2f8f5":"rgba(127,212,230,0.08)") : "transparent", color: light ? "#243b53" : "#d6e4f1", border: "none", borderRadius: 8, cursor: "pointer" }}>
              <span style={{ fontWeight: l.code===locale ? 600 : 500 }}>{l.native}</span>
              {l.code===locale ? <Check size={14} color={light?"#2f7a57":"#9fd3e2"} /> : <span style={{fontSize:11, color: light?"#7b8a97":"#8fa4b8"}}>{l.code.toUpperCase()}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
