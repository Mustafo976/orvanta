// Spare search for places nearby, used only when the Overpass servers do not answer.
// Photon (OpenStreetMap data, ODbL) asks for fair use: results are cached for a day.
import { NextRequest, NextResponse } from "next/server";
import { USER_AGENT } from "@/lib/config";

export const runtime = "nodejs";

const PHOTON = process.env.PHOTON_URL || "https://photon.komoot.io";
const KINDS: Record<string, string> = { hospital: "amenity:hospital", pharmacy: "amenity:pharmacy", police: "amenity:police", fire: "amenity:fire_station", water: "amenity:drinking_water" };

type Feature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> & { osm_id?: number } };

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const tag = KINDS[sp.get("type") ?? ""];
  const lat = Number(sp.get("lat")), lon = Number(sp.get("lon")), km = Number(sp.get("km"));
  if (!tag || !sp.has("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180 || !(km > 0 && km <= 40)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const res = await fetch(`${PHOTON}/reverse?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}&radius=${km}&limit=40&osm_tag=${tag}`, {
      headers: { "User-Agent": USER_AGENT }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const places = ((await res.json()).features as Feature[]).map((f) => ({
      id: `${f.properties.osm_type}${f.properties.osm_id}`, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0],
      name: f.properties.name ?? "", phone: "", address: [f.properties.street, f.properties.housenumber].filter(Boolean).join(" "), hours: "",
    }));
    return NextResponse.json({ places }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Map service is busy." }, { status: 502 });
  }
}
