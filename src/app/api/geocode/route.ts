import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const HEADERS = { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)" };
const CACHE = { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" };

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim();
  const lang = /^[a-z]{2}$/.test(sp.get("lang") || "") ? sp.get("lang")! : "en";
  const lat = Number(sp.get("lat"));
  const lon = Number(sp.get("lon"));
  try {
    if (!q && sp.has("lat") && Number.isFinite(lat) && Number.isFinite(lon)) {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${lat}&lon=${lon}&accept-language=${lang}`, { headers: HEADERS, next: { revalidate: 86400 } });
      if (!res.ok) throw new Error(`Geocode failed ${res.status}`);
      const data = await res.json();
      const a = data.address || {};
      const name = [a.city || a.town || a.village || a.county || a.state_district || data.name, a.state, a.country]
        .filter((v: string, i: number, all: string[]) => v && all.indexOf(v) === i)
        .join(", ");
      return NextResponse.json({ name, country: typeof a.country_code === "string" ? a.country_code.toUpperCase() : null }, { headers: CACHE });
    }
    if (q.length < 2) return NextResponse.json({ results: [] });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=${lang}&q=${encodeURIComponent(q)}`, { headers: HEADERS, next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(`Geocode failed ${res.status}`);
    const data = await res.json();
    const results = (Array.isArray(data) ? data : [])
      .map((r: Record<string, unknown>) => ({ name: String(r.display_name || ""), lat: Number(r.lat), lon: Number(r.lon), type: String(r.addresstype || r.type || "") }))
      .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
    return NextResponse.json({ results }, { headers: CACHE });
  } catch {
    return NextResponse.json({ results: [], error: "Geocoding unavailable." }, { status: 200 });
  }
}
