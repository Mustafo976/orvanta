import { NextResponse } from "next/server";

const NOAA_CSV = "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series/globe/land_ocean/12/12/1850-2026/data.csv";
const GISTEMP_CSV = "https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv";

type TempRecord = { year: number; anomaly: number | null };

async function fetchNoaa(): Promise<{ records: TempRecord[]; source: string; sourceUrl: string; baseline: string; minYear: number; maxYear: number } | null> {
  try {
    const res = await fetch(NOAA_CSV, { headers: { Accept: "text/csv" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const csv = await res.text();
    const records: TempRecord[] = [];
    for (const line of csv.split(/\r?\n/)) {
      const m = line.match(/^(\d{4}),(-?\d*\.?\d+)$/);
      if (!m) continue;
      records.push({ year: Number(m[1]), anomaly: Number(m[2]) });
    }
    if (!records.length) return null;
    return {
      records,
      minYear: records[0].year,
      maxYear: records[records.length - 1].year,
      source: "NOAA NCEI Climate at a Glance — Global Land & Ocean, January–December average temperature departure",
      sourceUrl: "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series",
      baseline: "1901–2000 mean",
    };
  } catch {
    return null;
  }
}

async function fetchGistemp(): Promise<{ records: TempRecord[]; source: string; sourceUrl: string; baseline: string; minYear: number; maxYear: number } | null> {
  try {
    const res = await fetch(GISTEMP_CSV, { headers: { Accept: "text/csv" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const csv = await res.text();
    const records: TempRecord[] = [];
    for (const line of csv.split(/\r?\n/)) {
      if (!/^\d{4},/.test(line)) continue;
      const cols = line.split(",");
      const year = Number(cols[0]);
      const raw = (cols[13] || "").trim();
      const anomaly = /^-?\d*\.?\d+$/.test(raw) ? Number(raw) : null;
      records.push({ year, anomaly });
    }
    if (!records.length) return null;
    return {
      records,
      minYear: records[0].year,
      maxYear: records[records.length - 1].year,
      source: "NASA GISS Surface Temperature Analysis (GISTEMP v4), global land-ocean annual mean (J-D)",
      sourceUrl: "https://data.giss.nasa.gov/gistemp/",
      baseline: "1951–1980 mean",
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const data = (await fetchNoaa()) || (await fetchGistemp());
  if (!data) {
    return NextResponse.json({ error: "Temperature data source unavailable. No values were estimated." }, { status: 502 });
  }
  return NextResponse.json({ ...data, unit: "°C" });
}
