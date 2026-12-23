"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Globe, Check } from "lucide-react";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { functionalStorageAllowed } from "@/lib/i18n/consent";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "./LocaleProvider";

export function LanguageSelector() {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];
  const close = useCallback(() => setOpen(false), []);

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
      <button className="ov-lang" onClick={() => setOpen(true)} aria-label={t("nav.language")} aria-haspopup="dialog" aria-expanded={open}>
        <Globe size={16} />
        <span className="ov-lang-long">{current.native}</span>
        <span className="ov-lang-short">{current.code.toUpperCase()}</span>
      </button>
      {open && (
        <Modal title={t("nav.language")} onClose={close}>
          <p className="ov-muted">{t("i18n.selectLanguage")}</p>
          <div className="ov-grid">
            {LOCALES.map((l) => (
              <button key={l.code} lang={l.code} className={l.code === locale ? "is-on" : ""} onClick={() => choose(l.code)}>
                <span>{l.native}</span>
                {l.code === locale && <Check size={16} />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
