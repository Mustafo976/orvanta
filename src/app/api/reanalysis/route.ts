import { NextRequest, NextResponse } from "next/server";

// NOAA/CIRES/DOE 20th Century Reanalysis v3, monthly 2 m air temperature, 1° grid.
// Served by NOAA PSL over OPeNDAP. Index 0 of the time axis is January 1806.
export const runtime = "nodejs";
export const maxDuration = 60;

const BASE = "https://psl.noaa.gov/thredds/dodsC/Datasets/20thC_ReanV3/Monthlies/2mSI-MO/air.2m.mon.mean.nc.ascii";
const FIRST_YEAR = 1850;
const LAST_YEAR = 2015;
const timeIndex = (year: number, month: number) => (year - 1806) * 12 + (month - 1);

async function subset(t: string, lat: string, lon: string): Promise<number[][]> {
  const res = await fetch(`${BASE}?air[${t}][${lat}][${lon}]`, {
    next: { revalidate: 60 * 60 * 24 * 30 },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`NOAA PSL request failed (${res.status})`);
  const text = await res.text();
  const rows = text
    .split("\n")
    .filter((line) => line.startsWith("["))
    .map((line) => line.split(",").slice(1).map((v) => Number(v) - 273.15));
  if (!rows.length) throw new Error("NOAA PSL returned no values");
  return rows;
}

const round = (v: number) => (Number.isFinite(v) && v > -120 && v < 70 ? Math.round(v * 10) / 10 : null);
const latIndex = (lat: number) => Math.min(180, Math.max(0, Math.round(lat + 90)));
const lonIndex = (lon: number) => ((Math.round(lon) % 360) + 360) % 360;
const list = (s: string | null) => (s || "").split(",").map(Number).filter(Number.isFinite).slice(0, 12);

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const mode = sp.get("mode") || "point";
  const year = Math.round(Number(sp.get("year") || FIRST_YEAR));
  const month = Math.round(Number(sp.get("month") || 1));
  if (!(year >= FIRST_YEAR && year <= LAST_YEAR && month >= 1 && month <= 12)) {
    return NextResponse.json({ error: `Reanalysis covers ${FIRST_YEAR}–${LAST_YEAR}.` }, { status: 400 });
  }
  const headers = { "Cache-Control": "public, s-maxage=2592000, stale-while-revalidate=86400" };

  try {
    if (mode === "grid") {
      const lats = list(sp.get("lats"));
      const lons = list(sp.get("lons"));
      if (!lats.length || !lons.length) return NextResponse.json({ error: "lats and lons required" }, { status: 400 });
      const la = lats.map(latIndex);
      const lo = lons.map(lonIndex);
      const laMin = Math.min(...la), laMax = Math.max(...la);
      const wraps = lo.some((v, i) => i > 0 && v < lo[i - 1]);
      const loMin = wraps ? 0 : lo[0], loMax = wraps ? 359 : lo[lo.length - 1];
      const laStep = Math.max(1, Math.floor((laMax - laMin) / 24));
      const loStep = Math.max(1, Math.floor((loMax - loMin) / 24));
      const rows = await subset(String(timeIndex(year, month)), `${laMin}:${laStep}:${laMax}`, `${loMin}:${loStep}:${loMax}`);
      const values = la.map((a) =>
        lo.map((o) => {
          const r = Math.min(rows.length - 1, Math.round((a - laMin) / laStep));
          const c = Math.min(rows[r].length - 1, Math.max(0, Math.round((o - loMin) / loStep)));
          return round(rows[r][c]);
        }),
      );
      return NextResponse.json({ values }, { headers });
    }

    const lat = Number(sp.get("lat"));
    const lon = Number(sp.get("lon"));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
    const la = String(latIndex(lat));
    const lo = String(lonIndex(lon));

    if (mode === "series") {
      // One calendar month across every year 1850–2015.
      const rows = await subset(`${timeIndex(FIRST_YEAR, month)}:12:${timeIndex(LAST_YEAR, month)}`, la, lo);
      return NextResponse.json({ series: rows.map((r, i) => ({ year: FIRST_YEAR + i, t: round(r[0]) })) }, { headers });
    }

    const rows = await subset(`${timeIndex(year, 1)}:1:${timeIndex(year, 12)}`, la, lo);
    return NextResponse.json({ months: rows.map((r) => round(r[0])) }, { headers });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Reanalysis unavailable" }, { status: 502 });
  }
}
