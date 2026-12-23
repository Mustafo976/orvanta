import { NextRequest, NextResponse } from "next/server";

// NOAA NCEI Hazard Event Database: significant earthquakes and volcanic eruptions.
export const runtime = "nodejs";

const API = "https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1";
type Item = {
  id: number; year: number; month?: number; day?: number; latitude?: number; longitude?: number;
  locationName?: string; name?: string; country?: string; eqMagnitude?: number; vei?: number; deathsTotal?: number; deaths?: number;
};

async function load(path: string, year: number): Promise<Item[]> {
  try {
    const res = await fetch(`${API}/${path}?minYear=${year}&maxYear=${year}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(String(res.status));
    return ((await res.json()).items || []) as Item[];
  } catch {
    throw new Error("NOAA NCEI hazard database unavailable");
  }
}

export async function GET(req: NextRequest) {
  const year = Math.round(Number(new URL(req.url).searchParams.get("year")));
  if (!(year >= 1850 && year <= new Date().getUTCFullYear())) return NextResponse.json({ error: "Invalid year." }, { status: 400 });
  try {
    const [quakes, volcanoes, waves] = await Promise.all([load("earthquakes", year), load("volcanoes", year), load("tsunamis/events", year).catch(() => [] as Item[])]);
    const date = (i: Item) => [i.year, i.month && String(i.month).padStart(2, "0"), i.month && i.day && String(i.day).padStart(2, "0")].filter(Boolean).join("-");
    const map = (i: Item, kind: "quake" | "volcano" | "tsunami") => ({
      id: `ncei-${kind}-${i.id}`,
      kind,
      title: (kind === "volcano" ? [i.name, i.country].filter(Boolean).join(", ") : i.locationName || i.country) || "—",
      date: date(i),
      lat: i.latitude,
      lon: i.longitude,
      mag: kind === "volcano" ? null : (i.eqMagnitude ?? null),
      vei: kind === "volcano" ? (i.vei ?? null) : null,
      deaths: i.deathsTotal ?? i.deaths ?? null,
      url: `https://www.ngdc.noaa.gov/hazel/view/hazards/${kind === "quake" ? "earthquake" : kind}/event-more-info/${i.id}`,
    });
    const events = [...quakes.map((i) => map(i, "quake")), ...volcanoes.map((i) => map(i, "volcano")), ...waves.map((i) => map(i, "tsunami"))]
      .filter((e) => typeof e.lat === "number" && typeof e.lon === "number");
    return NextResponse.json({ events, source: "NOAA NCEI Hazard Event Database" }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unavailable" }, { status: 502 });
  }
}
