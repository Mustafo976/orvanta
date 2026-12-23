"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";

type Translator = {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<{ translate(s: string): Promise<string> }>;
};

/**
 * Free text from outside sources (headlines, the chronicle). Uses the browser's own
 * on-device translator where there is one, otherwise opens Google Translate on request.
 */
export function Translate({ text, from = "en" }: { text: string; from?: string }) {
  const { t, locale } = useI18n();
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (from === locale) return null;
  const run = async () => {
    const api = (window as unknown as { Translator?: Translator }).Translator;
    const pair = { sourceLanguage: from, targetLanguage: locale };
    try {
      if (api && from && (await api.availability(pair)) !== "unavailable") {
        setBusy(true);
        setResult(await (await api.create(pair)).translate(text));
        setBusy(false);
        return;
      }
    } catch { setBusy(false); }
    window.open(`https://translate.google.com/?sl=auto&tl=${locale === "zh" ? "zh-CN" : locale}&op=translate&text=${encodeURIComponent(text.slice(0, 1800))}`, "_blank", "noopener,noreferrer");
  };
  return (
    <>
      {result && <p className="ov-translated" dir="auto">{result}</p>}
      {!result && <button type="button" className="ov-translate" onClick={run} disabled={busy}>🌐 {busy ? "…" : t("y.translate")}</button>}
    </>
  );
}
