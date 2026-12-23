"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ArrowLeft } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** One centered window style shared by the language picker, menu and every panel. */
export function Modal({ title, onClose, onBack, children }: { title: string; onClose: () => void; onBack?: () => void; children: React.ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="ov-modal" role="dialog" aria-modal="true" aria-label={title}>
      <button className="ov-modal-shade" aria-label={t("common.close")} onClick={onClose} tabIndex={-1} />
      <div className="ov-modal-card">
        <div className="ov-modal-head">
          {onBack && <button className="ov-icon-btn" onClick={onBack} aria-label={t("app.back")}><ArrowLeft size={18} className="rtl:rotate-180" /></button>}
          <h2>{title}</h2>
          <button className="ov-icon-btn" onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <div className="ov-modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
