import { NextRequest, NextResponse } from "next/server";

type UsgsFeature = {
  id?: string;
  properties?: {
    mag?: number | null;
    place?: string | null;
    time?: number | null;
    url?: string | null;
    tsunami?: number | null;
  };
  geometry?: { coordinates?: number[] | null } | null;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const startRaw = sp.get("start") || "1850-01-01";
  const endRaw = sp.get("end") || today;
  const start = DATE_RE.test(startRaw) && startRaw >= "1850-01-01" ? startRaw : "1850-01-01";
  const end = DATE_RE.test(endRaw) && endRaw <= today ? endRaw : today;
  const minmag = Math.min(Math.max(Number(sp.get("minmag") || "5"), 0), 9);
  const limit = Math.min(Math.max(Number(sp.get("limit") || "150"), 1), 500);

  const params = new URLSearchParams({
    format: "geojson",
    starttime: start,
    endtime: `${end}T23:59:59`,
    minmagnitude: String(minmag),
    limit: String(limit),
    orderby: sp.get("order") === "magnitude" ? "magnitude" : "time",
  });

  try {
    const url = `https://earthquake.usgs.gov/fdsnws/event/1/query?${params.toString()}`;
    const res = await fetch(url, { headers: { Accept: "application/geo+json" }, next: { revalidate: 1800 } });
    if (!res.ok) {
      return NextResponse.json({ error: `USGS Earthquake Catalog request failed (${res.status})` }, { status: 502 });
    }
    const data = (await res.json()) as { features?: UsgsFeature[]; metadata?: { count?: number } };
    const events = (data.features || []).flatMap((f) => {
      const c = f.geometry?.coordinates;
      if (!Array.isArray(c) || typeof c[0] !== "number" || typeof c[1] !== "number") return [];
      const time = f.properties?.time ?? null;
      return [{
        id: f.id || `eq-${time}-${c[0]}-${c[1]}`,
        mag: typeof f.properties?.mag === "number" ? f.properties.mag : null,
        place: f.properties?.place || "",
        time: time !== null ? new Date(time).toISOString() : null,
        lat: c[1],
        lon: c[0],
        depth: typeof c[2] === "number" ? c[2] : null,
        url: f.properties?.url || "https://earthquake.usgs.gov/earthquakes/map/",
        tsunami: f.properties?.tsunami === 1,
      }];
    });
    return NextResponse.json({
      events,
      count: data.metadata?.count ?? events.length,
      requested: { start, end, minmag, limit },
      source: "USGS Earthquake Catalog (ANSS ComCat, FDSN)",
      sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/",
      note: "Catalog completeness varies for earlier historical decades.",
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to load earthquake catalog" }, { status: 500 });
  }
}
