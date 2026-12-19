import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  if (!q || q.length < 2) return NextResponse.json({ results: [] });
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { "User-Agent": "ORVANTA/1.0 (earth-observation research platform)" }, next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`Geocode failed ${res.status}`);
    const data = await res.json();
    const results = (Array.isArray(data) ? data : []).map((r: Record<string, unknown>) => ({
      name: String(r.display_name || ""),
      lat: Number(r.lat),
      lon: Number(r.lon),
      type: String(r.type || ""),
    })).filter((r: {lat:number;lon:number}) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
    return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ results: [], error: "Geocoding unavailable." }, { status: 200 });
  }
}
