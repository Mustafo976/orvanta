import { NextRequest, NextResponse } from "next/server";

type EonetEvent = {
  id: string;
  title: string;
  link: string;
  categories?: { id: string; title: string }[];
  geometry?: { date: string; type: string; coordinates: number[] | number[][] }[];
  sources?: { id: string; url: string }[];
  closed?: string | null;
};

function pickPoint(coords: unknown): { lat: number; lon: number } | null {
  if (!Array.isArray(coords)) return null;
  if (typeof coords[0] === "number" && typeof coords[1] === "number") {
    return { lon: coords[0] as number, lat: coords[1] as number };
  }
  // Polygon / multi: walk down until we find a point
  for (const item of coords) {
    const p = pickPoint(item);
    if (p) return p;
  }
  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || "12"), 1), 300);
  const days = Math.min(Math.max(Number(searchParams.get("days") || "120"), 1), 730);
  try {
    const start = searchParams.get("start") || "";
    const end = searchParams.get("end") || "";
    const ranged = /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end);
    const url = ranged
      ? `https://eonet.gsfc.nasa.gov/api/v3/events?status=all&limit=${limit}&start=${start}&end=${end}`
      : `https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=${limit}&days=${days}`;
    const res = await fetch(url, { headers: { Accept: "application/json" }, next: { revalidate: 600 } });
    if (!res.ok) {
      return NextResponse.json({ error: `EONET request failed (${res.status})` }, { status: 502 });
    }
    const data = await res.json();
    const events = ((data.events || []) as EonetEvent[]).map((e) => {
      const geom = Array.isArray(e.geometry) ? e.geometry[e.geometry.length - 1] : undefined;
      const pt = pickPoint(geom?.coordinates);
      return {
        id: e.id,
        title: e.title,
        link: e.link,
        category: e.categories?.[0]?.title || "Event",
        categoryId: e.categories?.[0]?.id || "event",
        date: geom?.date || null,
        lat: pt?.lat ?? null,
        lon: pt?.lon ?? null,
        sourceUrl: e.sources?.[0]?.url || e.link,
        closed: e.closed ?? null,
      };
    }).filter((e) => e.lat !== null && e.lon !== null);
    return NextResponse.json({ events, source: "NASA EONET v3 (open natural events)", sourceUrl: "https://eonet.gsfc.nasa.gov/" });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to load events" }, { status: 500 });
  }
}
