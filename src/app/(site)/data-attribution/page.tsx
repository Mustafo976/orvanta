import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Data & Attribution" };
export default async function DataAttributionPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#f4f8f5] min-h-screen">
      <section className="border-b border-[#dbe5df] bg-[#eef5f0]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">{tr("legal.transparency")}</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#1c2b24] mb-5">{tr("legal.data")}</h1><p className="text-[#41524a] leading-8">{tr("legal.dataIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#41524a]">
        {[
          [tr("legal.sourceGibs"), tr("legal.sourceGibsDesc")],
          [tr("legal.sourceOrnl"), tr("legal.sourceOrnlDesc")],
          [tr("legal.sourcePower"), tr("legal.sourcePowerDesc")],
          [tr("legal.sourceOsm"), tr("legal.sourceOsmDesc")],
        ].map(([name,desc])=> (
          <div key={name} className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#1c2b24] mb-2">{name}</h2><p>{desc}</p></div>
        ))}
        <div className="space-panel p-7">
          <p className="mb-4">{tr("d.noncommercial")}</p>
          <ul className="space-y-2">
            {[
              ["Open-Meteo (CC BY 4.0): forecast, ERA5; air quality from Copernicus Atmosphere Monitoring Service (CAMS)", "https://open-meteo.com/"],
              ["NOAA / CIRES / DOE 20th Century Reanalysis v3, via NOAA PSL", "https://psl.noaa.gov/data/gridded/data.20thC_ReanV3.html"],
              ["NOAA NCEI Hazard Event Database", "https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/search"],
              ["NOAA NCEI Climate at a Glance / NASA GISTEMP", "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/"],
              ["USGS Earthquake Catalog", "https://earthquake.usgs.gov/"],
              ["NASA EONET", "https://eonet.gsfc.nasa.gov/"],
              ["OpenStreetMap contributors (ODbL) via Overpass API: hospitals, pharmacies and other places nearby", "https://www.openstreetmap.org/copyright"],
              ["Nominatim (OpenStreetMap Foundation): address search and the spare search for places nearby", "https://operations.osmfoundation.org/policies/nominatim/"],
              ["MET Norway Weather API: spare forecast source, CC BY 4.0", "https://api.met.no/"],
              ["NASA POWER: daily history from 1981", "https://power.larc.nasa.gov/"],
              ["Wikipedia: list of emergency telephone numbers, CC BY-SA 4.0", "https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers"],
              ["NOAA Global Monitoring Laboratory: carbon dioxide and methane", "https://gml.noaa.gov/ccgg/trends/"],
              ["NSIDC Sea Ice Index: Arctic sea ice", "https://nsidc.org/data/seaice_index"],
              ["NASA/JPL SBDB Close Approach Data: asteroids", "https://cneos.jpl.nasa.gov/ca/"],
              ["NOAA SWPC: solar flares and aurora forecast", "https://www.swpc.noaa.gov/"],
              ["Tectonic plate boundaries: Hugo Ahlenius (Nordpil) after P. Bird 2003, ODC-By 1.0", "https://github.com/fraxen/tectonicplates"],
              ["NASA/JPL CNEOS Fireball Data: bright meteors", "https://cneos.jpl.nasa.gov/fireballs/"],
              ["Wikidata (CC0): country and city names on the map", "https://www.wikidata.org/"],
              ["Wikipedia (CC BY-SA 4.0): places near a point", "https://www.wikipedia.org/"],
              ["GDACS (UN OCHA, UNOSAT, European Commission): disaster alerts", "https://www.gdacs.org/About/termofuse.aspx"],
              ["GDELT Project: news headlines and links", "https://www.gdeltproject.org/"],
              ["Wikipedia, Portal: Current events (CC BY-SA 4.0)", "https://en.wikipedia.org/wiki/Portal:Current_events"],
              ["Open-Meteo Marine: waves, sea level, water temperature", "https://open-meteo.com/en/docs/marine-weather-api"],
              ["NOAA Space Weather Prediction Center: planetary K-index", "https://www.swpc.noaa.gov/"],
              ["Sentinel-2 cloudless by EOX (modified Copernicus Sentinel data 2016), CC BY 4.0", "https://cloudless.eox.at/"],
              ["Map labels © OpenStreetMap contributors (ODbL), rendering © EOX", "https://www.openstreetmap.org/copyright"],
            ].map(([name, url]) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{name} ↗</a></li>)}
          </ul>
        </div>
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#1c2b24] mb-2">{tr("legal.limitations")}</h2><p>{tr("legal.limitationsBody")}</p></div>
      </div></section>
    </div>
  );
}
