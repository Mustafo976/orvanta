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

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Language selector"
        aria-expanded={open}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600,
          color: light ? "#425466" : "#d6e4f1", background: light ? "#fff" : "transparent",
          border: light ? "1px solid #d7e3ee" : "1px solid rgba(127,212,230,0.18)",
          padding: "8px 12px", borderRadius: 8, cursor: "pointer", minWidth: 0, whiteSpace: "nowrap",
        }}
      >
        <Globe size={15} />
        <span style={{maxWidth: 120, overflow:'hidden', textOverflow:'ellipsis'}}>{current.native}</span>
        <ChevronDown size={14} style={{ opacity: 0.85, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s", flexShrink:0 }} />
      </button>

      {open && (
        <div
          style={{
            position: "fixed", top: 72, right: 16, width: 280,
            background: light ? "#ffffff" : "#0d1e33",
            border: light ? "1px solid #d7e3ee" : "1px solid rgba(127,212,230,0.18)",
            boxShadow: "0 18px 40px rgba(0,0,0,0.18)", zIndex: 2000, padding: 8,
            maxHeight: "min(70vh, 420px)", overflowY: "auto", borderRadius: 12,
          }}
        >
          <div style={{fontSize:11, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', color: light?'#6f8379':'#8fa4b8', padding:'8px 10px'}}>Language</div>
          {LOCALES.map((l) => (
            <button
              key={l.code}
              onClick={() => choose(l.code)}
              style={{
                width: "100%", textAlign: "left", padding: "10px 10px", fontSize: 14,
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                background: l.code===locale ? (light?"#eef6f1":"rgba(127,212,230,0.08)") : "transparent",
                color: light ? "#243b53" : "#d6e4f1", border: "none", borderRadius: 8, cursor: "pointer",
              }}
            >
              <span style={{ fontWeight: l.code===locale ? 700 : 500 }}>{l.native}</span>
              {l.code===locale ? <Check size={15} color={light?"#2f7a57":"#9fd3e2"} /> : <span style={{fontSize:11, color: light?"#7b8a97":"#8fa4b8"}}>{l.code.toUpperCase()}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
