import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Data & Attribution" };
export default async function DataAttributionPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">Transparency</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.data")}</h1><p className="text-[#b7c9da] leading-8">{tr("legal.dataIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#c5d6e6]">
        {[
          ["NASA GIBS (Global Imagery Browse Services)", "Satellite imagery tiles (MODIS/VIIRS/LST layers) used for map visualization. Courtesy NASA EOSDIS GIBS. Not affiliated with NASA."],
          ["ORNL DAAC MODIS/VIIRS Subset API (MOD13Q1 NDVI)", "NDVI time-series values used for vegetation observations. Product: MOD13Q1 (250m, 16-day). Values scaled (×0.0001) per product documentation."],
          ["NASA POWER", "Daily climate context variables (temperature/precipitation) used for contextual charts. Not causal attribution."],
          ["OpenStreetMap / Nominatim", "Basemap tiles © OpenStreetMap contributors; geocoding via Nominatim (used for place search)."],
          ["Esri World Imagery", "Optional satellite basemap tiles where selected. Attribution shown in map."],
        ].map(([name,desc])=> (
          <div key={name} className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{name}</h2><p>{desc}</p></div>
        ))}
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{tr("legal.limitations")}</h2><p>Satellite-derived indicators are modelled/processed observations with spatial/temporal limits, cloud/sensor effects, and uncertainty. ORVANTA labels planned or unavailable workflows and does not fabricate measurements.</p></div>
      </div></section>
    </div>
  );
}
