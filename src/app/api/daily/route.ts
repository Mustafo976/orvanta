// Daily history from NASA POWER (from 1981): free, no key and no daily limit for this use.
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
  const from = sp.get("from") ?? "", to = sp.get("to") ?? "";
  if (!sp.has("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !/^\d{8}$/.test(from) || !/^\d{8}$/.test(to) || from > to || Number(to.slice(0, 4)) - Number(from.slice(0, 4)) > 12) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const res = await fetch(`https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE&latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start=${from}&end=${to}&format=JSON`, { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(String(res.status));
    const p = (await res.json()).properties.parameter as Record<string, Record<string, number>>;
    const days = Object.keys(p.T2M);
    const pick = (name: string) => days.map((d) => (p[name][d] <= -900 ? null : p[name][d]));
    return NextResponse.json(
      { time: days.map((d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`), mean: pick("T2M"), max: pick("T2M_MAX"), min: pick("T2M_MIN"), rain: pick("PRECTOTCORR") },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json({ error: "Climate source unavailable." }, { status: 502 });
  }
}
