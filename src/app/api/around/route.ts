// Spare search for places nearby, used only when the Overpass servers do not answer.
// OpenStreetMap's Nominatim allows searches a person asks for, at most one a second, named and cached.
// https://operations.osmfoundation.org/policies/nominatim/
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// The address can be moved elsewhere from the hosting settings, as the policy asks.
const BASE = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const KINDS: Record<string, string[]> = { hospital: ["hospital", "clinic"], pharmacy: ["pharmacy"], police: ["police"], fire: ["fire_station"], water: ["drinking_water"] };

let next = 0;
async function turn() {
  const wait = Math.max(0, next - Date.now());
  next = Date.now() + wait + 1100;
  await new Promise((r) => setTimeout(r, wait));
}

type Row = { osm_type: string; osm_id: number; lat: string; lon: string; name?: string; address?: Record<string, string>; extratags?: Record<string, string> | null };

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const kinds = KINDS[sp.get("type") ?? ""];
  const lat = Number(sp.get("lat")), lon = Number(sp.get("lon")), km = Number(sp.get("km"));
  const lang = /^[a-z]{2}$/.test(sp.get("lang") ?? "") ? sp.get("lang")! : "en";
  if (!kinds || !sp.has("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180 || !(km > 0 && km <= 40)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const dy = km / 111, dx = Math.min(5, dy / Math.cos((lat * Math.PI) / 180));
  const box = [lon - dx, lat + dy, lon + dx, lat - dy].map((v) => v.toFixed(3)).join(",");
  try {
    const rows: Row[] = [];
    for (const amenity of kinds) {
      await turn();
      const res = await fetch(`${BASE}/search?format=jsonv2&amenity=${amenity}&viewbox=${box}&bounded=1&limit=40&extratags=1&addressdetails=1&accept-language=${lang}`, {
        headers: { "User-Agent": "ORVANTA/1.3 (https://orvanta-blush.vercel.app)" }, next: { revalidate: 86400 },
      });
      if (!res.ok) throw new Error(String(res.status));
      rows.push(...(await res.json()));
    }
    const places = rows.map((r) => ({
      id: `${r.osm_type}${r.osm_id}`, lat: Number(r.lat), lon: Number(r.lon), name: r.name ?? "",
      phone: (r.extratags?.phone || r.extratags?.["contact:phone"] || "").split(";")[0],
      address: [r.address?.road, r.address?.house_number].filter(Boolean).join(" "),
      hours: r.extratags?.opening_hours ?? "",
    }));
    return NextResponse.json({ places }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Map service is busy." }, { status: 502 });
  }
}
