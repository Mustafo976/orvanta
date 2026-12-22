import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]">
        <div className="container-shell py-14 md:py-20 max-w-4xl">
          <p className="eyebrow mb-5">Legal</p>
          <h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.privacy")}</h1>
          <p className="text-[#b7c9da] leading-8">{tr("legal.privacyIntro")}</p>
        </div>
      </section>
      <section className="section-pad">
        <div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#c5d6e6]">
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.whoWeAre")}</h2><p>ORVANTA is an independent Earth observation and research platform built by Mustafo Nigmanjonov. ORVANTA is not affiliated with NASA, ESA, USGS, or any government agency. Contact: <a className="text-[#9fd3e2] underline" href="mailto:contact@orvanta.org">contact@orvanta.org</a> (replace with your official contact if different).</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.dataWeCollect")}</h2><ul className="list-disc pl-5 space-y-2"><li><strong className="text-[#eef3f8]">Account data:</strong> email address and profile information you provide when signing in (via Supabase Auth / Google OAuth, if enabled).</li><li><strong className="text-[#eef3f8]">Research data you save:</strong> saved observations, locations, projects, notes, and favorites you explicitly create.</li><li><strong className="text-[#eef3f8]">Technical data:</strong> basic logs necessary for security and operation (standard hosting/server logs).</li><li><strong className="text-[#eef3f8]">Location:</strong> browser geolocation is used only if you click “Use my location” and grant permission. Precise coordinates are not stored unless you explicitly save a location/observation.</li></ul></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.howWeUse")}</h2><p>To provide authentication, save your personal research workspace, secure the service, and respond to support requests. We do not sell personal data. We do not run advertising profiling cookies.</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.storageThirdParties")}</h2><p>ORVANTA uses Supabase (database/auth), Vercel (hosting), and public scientific/data APIs (NASA GIBS, ORNL DAAC, NASA POWER, OpenStreetMap/Nominatim for geocoding, Esri basemap tiles where selected). These services may process technical requests (e.g., IP address) as part of normal internet delivery.</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.yourChoices")}</h2><p>You can access and delete saved observations/projects/notes in your account. You may request account/data deletion by contacting us at the address above. We will process requests in a reasonable timeframe, subject to legal/security obligations.</p></div>
          <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">{tr("legal.importantNotice")}</h2><p>This page is a practical transparency document and not legal advice. If ORVANTA serves regulated regions or collects additional personal data, the owner should obtain jurisdiction-specific legal review (e.g., GDPR/UK GDPR/CCPA/local requirements) before making compliance claims.</p></div>
        </div>
      </section>
    </div>
  );
}
