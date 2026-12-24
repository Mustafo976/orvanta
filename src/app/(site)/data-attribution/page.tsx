import type { Metadata } from "next";
import { LegalPage, Linked } from "@/components/legal/LegalPage";
import { getLocale } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/messages";
import { SOURCES } from "@/lib/sources";

export const metadata: Metadata = { title: "Data & Attribution" };

export default async function DataAttributionPage() {
  const locale = await getLocale();
  return (
    <LegalPage eyebrow={t(locale, "legal.transparency")} title={t(locale, "legal.data")} note={t(locale, "d.noncommercial")} sections={[]}>
      {SOURCES.map((s) => (
        <div key={s.name} className="space-panel p-6" dir="ltr">
          <h2 className="font-serif text-[20px] text-[#1c2b24]"><a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.name} ↗</a></h2>
          <p>{s.use}. {s.licence}.{s.open ? " Terms not yet confirmed with the provider’s own documentation." : ""}</p>
          <p className="text-[13px]"><Linked text={s.credit} /></p>
        </div>
      ))}
      <div className="space-panel p-6"><p>{t(locale, "legal.limitationsBody")}</p></div>
    </LegalPage>
  );
}
