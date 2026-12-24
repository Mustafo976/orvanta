import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLocale } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Third-party licences" };

export default async function LicensesPage() {
  const locale = await getLocale();
  return (
    <LegalPage eyebrow="ORVANTA" title={t(locale, "g.licenses")} sections={[]}>
      <div className="space-panel p-7" dir="ltr">
        <p>ORVANTA is built with open-source software, including Next.js and React (MIT), Leaflet (BSD-2-Clause), Recharts (MIT), Supabase clients (MIT), Lucide icons (ISC) and the Inter and Source Serif 4 fonts (SIL Open Font License).</p>
        <p className="mt-3"><a className="underline" href="/third-party-licenses.txt">Full list and licence texts (text file)</a></p>
      </div>
    </LegalPage>
  );
}
