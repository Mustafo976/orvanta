"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";

export function LanguageSelector({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];

  const setLocale = (code: Locale) => {
    // eslint-disable-next-line react-hooks/immutability -- intentional browser cookie side effect
    document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
    router.refresh();
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-2 text-[12px] text-[#d6e4f1]/78 hover:text-[#9fd3e2] border border-[rgba(127,212,230,0.14)] px-3 py-2" aria-label="Language selector" aria-expanded={open}>
        <Globe size={14} />
        <span className="hidden sm:inline">{current.native}</span>
        <span className="sm:hidden uppercase">{current.code}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-[#0d1e33] border border-[rgba(127,212,230,0.18)] shadow-2xl z-50 p-1 max-h-80 overflow-auto">
          {LOCALES.map((l) => (
            <button key={l.code} onClick={() => setLocale(l.code)} className={`w-full text-left px-3 py-2 text-[12px] flex items-center justify-between hover:bg-[rgba(127,212,230,0.08)] ${l.code===locale?"text-[#9fd3e2]":"text-[#d6e4f1]"}`}>
              <span>{l.native}</span>
              <span className="text-[10px] text-[#8fa4b8]">{l.code.toUpperCase()}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
