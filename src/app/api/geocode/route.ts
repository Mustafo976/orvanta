// Place names. Search: Open-Meteo geocoding (GeoNames data, CC BY 4.0), with Photon as the
// second try for addresses and landmarks. Name of a point: Photon (OpenStreetMap, ODbL).
import { NextRequest, NextResponse } from "next/server";
import { USER_AGENT } from "@/lib/config";

export const runtime = "nodejs";

const PHOTON = process.env.PHOTON_URL || "https://photon.komoot.io";
const CACHE = { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" };

async function get(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Geocode failed ${res.status}`);
  return res.json();
}

type Feature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> };

function placeName(p: Feature["properties"], lang: string) {
  const code = p.countrycode?.toUpperCase();
  const country = code ? new Intl.DisplayNames([lang], { type: "region" }).of(code) : p.country;
  return { code: code ?? null, country };
}
const joined = (parts: (string | undefined)[]) => parts.filter((v, i, all) => v && all.indexOf(v) === i).join(", ");
// Photon speaks three languages; for the others it returns the local names.
const photonLang = (lang: string) => (["en", "de", "fr"].includes(lang) ? lang : "default");

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 120);
  const lang = /^[a-z]{2}$/.test(sp.get("lang") || "") ? sp.get("lang")! : "en";
  const lat = Number(sp.get("lat"));
  const lon = Number(sp.get("lon"));
  try {
    if (!q && sp.has("lat") && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      // About one kilometre is enough to name a town.
      const data = await get(`${PHOTON}/reverse?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&lang=${photonLang(lang)}`);
      const p: Feature["properties"] = data.features?.[0]?.properties ?? {};
      const { code, country } = placeName(p, lang);
      const town = p.city || p.locality || p.district || p.county || p.name;
      return NextResponse.json({ name: joined([town, p.state, country]), country: code }, { headers: CACHE });
    }
    if (q.length < 2) return NextResponse.json({ results: [] });
    type Hit = { name: string; latitude: number; longitude: number; admin1?: string; country?: string; population?: number; feature_code?: string };
    const found = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=${lang}&format=json`).catch(() => ({}));
    let results = ((found.results ?? []) as Hit[])
      .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))
      .slice(0, 8)
      .map((r) => ({ name: joined([r.name, r.admin1, r.country]), lat: r.latitude, lon: r.longitude, type: r.feature_code?.startsWith("PCL") ? "country" : "city" }));
    if (!results.length) {
      const data = await get(`${PHOTON}/api?q=${encodeURIComponent(q)}&limit=8&lang=${photonLang(lang)}`);
      results = (data.features as Feature[]).map((f) => ({
        name: joined([f.properties.name, f.properties.city, f.properties.state, placeName(f.properties, lang).country]),
        lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], type: f.properties.type ?? "",
      }));
    }
    return NextResponse.json({ results }, { headers: CACHE });
  } catch {
    return NextResponse.json({ results: [], error: "Geocoding unavailable." }, { status: 200 });
  }
}
