# Source and licence register

Checked 24 December 2026. This is an engineering check of the providers' published terms, not legal advice.
"Non-commercial" means the source or host may not be used this way once the site earns money (ads included).

| Source | Official terms | Licence | Commercial / redistribution | Attribution | Limits, caching, identification | Status in ORVANTA |
|---|---|---|---|---|---|---|
| EOX Sentinel-2 cloudless 2016 | https://cloudless.eox.at | CC BY 4.0 (2016 layer only) | allowed with credit; newer layers are non-commercial and are not used | on the map | demo service, no guarantee | complies |
| EOX overlay | https://maps.eox.at | ODbL data, © EOX rendering | free as part of an application | link to EOX::Maps and OSM, on the map | no guarantee | complies |
| OpenStreetMap tiles | https://operations.osmfoundation.org/policies/tiles/ | ODbL | allowed; no SLA | visible "© OpenStreetMap contributors" with copyright link | valid Referer, normal browser caching, no bulk download | complies |
| NASA GIBS | https://nasa-gibs.github.io/gibs-api-docs/ | NASA open data (https://science.data.nasa.gov/about/license) | allowed; no NASA endorsement | acknowledgement text in the source list | none published | complies |
| NASA POWER | https://power.larc.nasa.gov/docs/referencing/ | NASA open data | allowed | cited | returns 429 when overused; server cache | complies |
| MODIS MOD13Q1 (ORNL DAAC) | https://modis.ornl.gov/citation.html | NASA open data | allowed | DOI 10.3334/ORNLDAAC/1379 | at most 10 dates per request (code follows it); cached 30 days; 6 requests/min per IP | complies |
| Open-Meteo | https://open-meteo.com/en/terms | CC BY 4.0 data | **free API is non-commercial only**; sites with ads count as commercial | "Weather data by Open-Meteo.com" next to data | 10 000/day, 5 000/hour, 600/min | complies while non-commercial |
| CAMS air quality (via Open-Meteo) | https://climate.copernicus.eu/sites/default/files/2025-04/licence-to-use-copernicus-products.pdf | Licence to use Copernicus Products | any lawful purpose | "Generated using Copernicus Atmosphere Monitoring Service information 2026" | via Open-Meteo | complies |
| MET Norway | https://api.met.no/doc/TermsOfService | CC BY 4.0 / NLOD | allowed | credited | identifying User-Agent with site address | complies |
| Photon (komoot) | https://photon.komoot.io | ODbL data | fair use, no guarantee; may be throttled | OSM credit | cached | complies; no written licence for the service itself |
| Overpass, overpass-api.de | https://wiki.openstreetmap.org/wiki/Overpass_API | ODbL data | public server | OSM credit | about 10 000 requests or 1 GB a day | complies at current traffic |
| Overpass, overpass.private.coffee | https://private.coffee | ODbL data | any project, including commercial | OSM credit | terms of 10 April 2026 | complies |
| Wikipedia | https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content | CC BY-SA 4.0 | allowed, share alike | link to the article | identifying User-Agent | complies |
| Wikidata | https://www.wikidata.org/wiki/Wikidata:Licensing | CC0 | allowed | not required | query limit 60 s | complies |
| GDELT (switched off, no requests are made) | https://www.gdeltproject.org/about.html | free use with citation | allowed; article text stays with publishers (only headlines and links shown) | cite and link GDELT | cached | not used; news feature disabled |
| USGS earthquakes | 17 U.S.C. §105: https://www.govinfo.gov/content/pkg/USCODE-2023-title17/html/USCODE-2023-title17-chap1-sec105.htm | US government work | no US copyright; rights outside the US can differ | "U.S. Geological Survey" | cached | statute read; the USGS policy page refused automated access and was **not** read |
| NASA EONET | https://eonet.gsfc.nasa.gov | general NASA data policy; **no EONET-specific licence text** | linked third-party sources keep their own terms | source links kept | cached | used for titles, coordinates and links only |
| GDACS | https://www.gdacs.org (Copyright link) and https://commission.europa.eu/legal-notice_en | CC BY 4.0 | allowed with credit | credited | indicative only, stated | complies |
| NOAA NCEI | https://www.ncei.noaa.gov | US government data, open data policy | allowed | doi:10.7289/V5TD9V7K | cached | complies |
| NOAA PSL reanalysis | https://psl.noaa.gov/disclaimer/ | public domain | allowed | acknowledgement requested, given | cached | complies |
| NASA GISTEMP | https://data.giss.nasa.gov/gistemp/ | NASA open data | allowed | dataset and paper citation | cached | complies |
| NOAA GML | https://gml.noaa.gov/about/disclaimer.html | public domain | allowed | requested, given | cached | complies |
| NOAA SWPC | https://www.weather.gov/disclaimer | public domain unless noted | allowed | credited | cached | complies |
| NSIDC Sea Ice Index | https://nsidc.org/data/g02135 | open data with citation | allowed | citation given | cached | complies |
| NASA/JPL SSD and CNEOS | https://ssd-api.jpl.nasa.gov/doc/ | JPL API Fair Use | reasonable use; no browser embedding | credited | contact in User-Agent, one request at a time per server instance, cached 6 h | complies; the one-at-a-time queue is per instance, not global |
| Tectonic plates | https://github.com/fraxen/tectonicplates | ODC-By 1.0 | allowed | credited | static file | complies |
| Emergency numbers | https://www.gov.uk/foreign-travel-advice , https://digital-strategy.ec.europa.eu/en/policies/112 | OGL v3.0 / EU CC BY 4.0 | allowed | credited | static list | numbers re-checked 24 December 2026 |

## Software
`public/third-party-licenses.txt` holds the licence texts of npm packages (MIT, Apache-2.0, BSD, ISC, 0BSD, CC-BY-4.0;
sharp's libvips is LGPL-3.0 and runs on the server). `postcss-unwrap-layers` is this project's own local helper
(marked private), not a third-party package. `npm audit`: see the release notes of the deployed version.

## Hosting
- Vercel Hobby (https://vercel.com/legal/terms): personal, non-commercial use; users must be at least 16.
- Supabase (https://supabase.com/terms): the person agreeing must have authority to do so.
