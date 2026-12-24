"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Removes what this site keeps in the browser: storage, saved pages and the language cookie. */
export function EraseButton() {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const erase = async () => {
    if (!window.confirm(t("g.erase"))) return;
    localStorage.clear();
    sessionStorage.clear();
    document.cookie = "orvanta_locale=; Max-Age=0; path=/";
    if ("caches" in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    setDone(true);
  };
  return (
    <div className="space-panel p-7">
      <button className="px-5 py-3 rounded-lg bg-[#1f6b45] text-white font-semibold cursor-pointer" onClick={erase}>🗑️ {t("g.erase")}</button>
      {done && <p role="status" className="mt-3">{t("g.erased")}</p>}
    </div>
  );
}
