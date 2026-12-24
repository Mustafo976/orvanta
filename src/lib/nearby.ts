// Places that help, from OpenStreetMap (ODbL) through the public Overpass servers.
// The visitor's browser asks directly, so each person has their own share of this free service.
import { fetchRetry } from "./weather";

// Each kind lists every way mappers tag such a place, so that fewer are missed.
const KINDS = {
  hospital: ['[amenity~"^(hospital|clinic|doctors)$"]', '[healthcare~"^(hospital|clinic|doctor|centre)$"]'],
  pharmacy: ["[amenity=pharmacy]", "[healthcare=pharmacy]"],
  police: ["[amenity=police]"],
  fire: ["[amenity=fire_station]", "[emergency=ambulance_station]"],
  water: ["[amenity=drinking_water]", "[amenity=water_point]"],
  shelter: ['[emergency~"^(assembly_point|disaster_shelter)$"]'],
};
export type HelpKind = keyof typeof KINDS;
export type Help = { id: string; name: string; lat: number; lon: number; phone: string; address: string; hours: string };
type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

const SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

export const RADII = [5, 15, 40] as const;
export type Found = { places: Help[]; /** The spare search returns at most 40 of a kind. */ partial: boolean };

export async function nearby(kind: HelpKind, lat: number, lon: number, km: number, lang: string, signal?: AbortSignal): Promise<Found> {
  const key = `orvanta-near-v2:${kind}|${km}|${lang}|${lat.toFixed(3)}|${lon.toFixed(3)}`;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved && Date.now() - saved.at < 86400000) return saved;
  } catch { /* ask again */ }
  const keep = (found: Found) => {
    try { localStorage.setItem(key, JSON.stringify({ ...found, at: Date.now() })); } catch { /* storage full */ }
    return found;
  };
  const around = `(around:${km * 1000},${lat.toFixed(3)},${lon.toFixed(3)})`;
  const query = `[out:json][timeout:25];(${KINDS[kind].map((f) => `nwr${around}${f};`).join("")});out center 1500;`;
  for (const server of SERVERS) {
    try {
      const res = await fetchRetry(`${server}?data=${encodeURIComponent(query)}`, signal, 20000);
      if (!res.ok) continue;
      const places: Help[] = (JSON.parse(res.text).elements as Element[]).map((e) => {
        const t = e.tags ?? {};
        return {
          id: `${e.type}${e.id}`, lat: e.lat ?? e.center!.lat, lon: e.lon ?? e.center!.lon,
          name: t[`name:${lang}`] || t.name || t.operator || "",
          phone: (t.phone || t["contact:phone"] || "").split(";")[0],
          address: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" "),
          hours: t.opening_hours ?? "",
        };
      });
      return keep({ places, partial: false });
    } catch (e) {
      if (signal?.aborted) throw e;
    }
  }
  const res = await fetchRetry(`/api/around?type=${kind}&lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}&km=${km}&lang=${lang}`, signal, 30000);
  if (!res.ok) throw new Error("Map service is busy.");
  return keep({ places: JSON.parse(res.text).places, partial: true });
}
