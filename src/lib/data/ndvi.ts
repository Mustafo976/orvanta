/**
 * Server-side helpers for real Earth observation data.
 * Data sources:
 * - ORNL DAAC MODIS/VIIRS Subset API (MOD13Q1 NDVI, public, no key required)
 * - NASA POWER Daily API (climate context, public, no key required)
 */

export type NdviPoint = {
  date: string;      // YYYY-MM-DD
  raw: number;
  ndvi: number;
  qaModland: number | null; // 0 = good
};

export type NdviSummary = {
  lat: number;
  lon: number;
  product: string;
  band: string;
  startDate: string;
  endDate: string;
  points: NdviPoint[];
  periodA: { label: string; mean: number | null; count: number };
  periodB: { label: string; mean: number | null; count: number };
  delta: number | null;
  source: string;
  sourceUrl: string;
};

function modisDateToISO(calendarDate: string): string {
  // calendarDate like "2023-01-01"
  return calendarDate;
}

function parseModlandQA(value: number): number | null {
  // For MOD13Q1 VI Quality, lower bits encode MODLAND QA in some products; 
  // but the subset API returns the VI Quality layer separately. We use a simple heuristic:
  // value 0/2/3 common; treat 0 as good.
  if (Number.isNaN(value)) return null;
  return value;
}

export function mean(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export async function fetchModisNdvi(params: {
  lat: number;
  lon: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}): Promise<NdviSummary> {
  const { lat, lon, startDate, endDate } = params;

  // ORNL MODIS subset API uses AYYYYDDD format for dates
  const toAYYYYDDD = (iso: string) => {
    const d = new Date(iso + "T00:00:00Z");
    const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 0));
    const diff = d.getTime() - start.getTime();
    const day = Math.floor(diff / 86400000);
    return `A${d.getUTCFullYear()}${String(day).padStart(3, "0")}`;
  };

  const band = "250m_16_days_NDVI";

  // ORNL DAAC limits each request to max 10 dates. Fetch in ~140-day chunks.
  const byDate = new Map<string, { ndvi?: number; raw?: number; qa?: number }>();
  const cursor = new Date(startDate + "T00:00:00Z");
  const finalDate = new Date(endDate + "T00:00:00Z");

  const chunks: string[] = [];
  while (cursor < finalDate) {
    const chunkEnd = new Date(Math.min(cursor.getTime() + 140 * 86400000, finalDate.getTime()));
    const s = toAYYYYDDD(cursor.toISOString().slice(0, 10));
    const e = toAYYYYDDD(chunkEnd.toISOString().slice(0, 10));
    chunks.push(`https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude=${lat}&longitude=${lon}&band=${band}&startDate=${s}&endDate=${e}&kmAboveBelow=0&kmLeftRight=0`);
    cursor.setTime(chunkEnd.getTime() + 86400000);
  }

  // Chunks are requested a few at a time: the service is slow when asked one by one.
  for (let i = 0; i < chunks.length; i += 5) {
    await Promise.all(chunks.slice(i, i + 5).map(async (url) => {
      try {
        const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(50000) });
        if (!res.ok) return;
        const data = await res.json();
        const subset: Array<{ calendar_date: string; band: string; data: number[] }> = data.subset || [];
        for (const item of subset) {
          const date = modisDateToISO(item.calendar_date);
          const entry = byDate.get(date) || {};
          const value = Array.isArray(item.data) ? item.data[0] : Number(item.data);
          if (item.band === band) {
            entry.raw = value;
            entry.ndvi = value * 0.0001;
          }
          if (item.band === "250m_16_days_VI_Quality") entry.qa = value;
          byDate.set(date, entry);
        }
      } catch {
        // skip unavailable chunk
      }
    }));
  }

  const finalPoints: NdviPoint[] = Array.from(byDate.entries())
    .map(([date, v]) => ({
      date,
      raw: v.raw ?? 0,
      ndvi: v.ndvi ?? 0,
      qaModland: v.qa !== undefined ? parseModlandQA(v.qa) : null,
    }))
    .filter((p) => p.date && p.raw > -3000) // filter fill values
    .sort((a, b) => a.date.localeCompare(b.date));

  // Split into two halves for comparison
  const mid = Math.floor(finalPoints.length / 2) || 1;
  const a = finalPoints.slice(0, mid);
  const b = finalPoints.slice(mid);
  const meanA = mean(a.map((p) => p.ndvi));
  const meanB = mean(b.map((p) => p.ndvi));

  const fmtPeriod = (arr: NdviPoint[]) => {
    if (!arr.length) return "N/A";
    return `${arr[0].date} to ${arr[arr.length - 1].date}`;
  };

  return {
    lat,
    lon,
    product: "MOD13Q1 (MODIS/Terra Vegetation Indices 16-Day L3 Global 250m)",
    band,
    startDate,
    endDate,
    points: finalPoints,
    periodA: { label: fmtPeriod(a), mean: meanA, count: a.length },
    periodB: { label: fmtPeriod(b), mean: meanB, count: b.length },
    delta: meanA !== null && meanB !== null ? meanB - meanA : null,
    source: "NASA LP DAAC MOD13Q1 via ORNL DAAC MODIS/VIIRS Subset API",
    sourceUrl: "https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset",
  };
}

export type PowerPoint = { date: string; t2m: number | null; precip: number | null };

export async function fetchPowerClimate(params: {
  lat: number;
  lon: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;
}): Promise<{ points: PowerPoint[]; source: string }> {
  const { lat, lon, startDate, endDate } = params;
  const fmt = (iso: string) => iso.replace(/-/g, "");
  const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR&community=AG&longitude=${lon}&latitude=${lat}&start=${fmt(startDate)}&end=${fmt(endDate)}&format=JSON`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`NASA POWER request failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const t2m = data?.properties?.parameter?.T2M || {};
  const precip = data?.properties?.parameter?.PRECTOTCORR || {};
  const dates = Object.keys(t2m).sort();
  const points: PowerPoint[] = dates.map((d) => {
    // d is YYYYMMDD
    const date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    const tv = t2m[d];
    const pv = precip[d];
    return {
      date,
      t2m: typeof tv === "number" && tv > -900 ? tv : null,
      precip: typeof pv === "number" && pv >= 0 ? pv : null,
    };
  });
  return { points, source: "NASA POWER Daily API (AG community, T2M/PRECTOTCORR)" };
}
