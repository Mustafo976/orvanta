/**
 * Server-side helpers for real Earth observation data.
 * Data sources:
 * - ORNL DAAC MODIS/VIIRS Subset API (MOD13Q1 NDVI, public, no key required)
 * - NASA POWER Daily API (climate context, public, no key required)
 */

export type NdviPoint = {
  date: string;      // YYYY-MM-DD, first day of the 16-day composite
  ndvi: number;
  /** MODIS pixel reliability: 0 good, 1 usable with care. */
  reliability: number;
};

export type NdviSummary = {
  lat: number;
  lon: number;
  product: string;
  band: string;
  startDate: string;
  endDate: string;
  /** Usable observations of the chosen period. */
  points: NdviPoint[];
  /** Composites left out because of cloud, snow, ice or no measurement. */
  rejected: number;
  /** Same calendar dates one year earlier (A) and the chosen period (B), matched composite by composite. */
  periodA: { label: string; mean: number | null; count: number };
  periodB: { label: string; mean: number | null; count: number };
  delta: number | null;
  /** Some parts of the request failed, so the series has gaps that are not real. */
  incomplete: boolean;
  source: string;
  sourceUrl: string;
};

/** Fewer matched composites than this and no difference is shown. */
export const MIN_PAIRS = 3;

export function mean(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

const dayOfYear = (d: Date) => Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
const modisDate = (d: Date) => `A${d.getUTCFullYear()}${String(dayOfYear(d)).padStart(3, "0")}`;
const iso = (d: Date) => d.toISOString().slice(0, 10);
function yearEarlier(value: string) {
  const d = new Date(value + "T00:00:00Z");
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return iso(d);
}

type Item = { calendar_date: string; band: string; data: number[] };
type Series = { points: NdviPoint[]; rejected: number };

const BANDS = ["250m_16_days_NDVI", "250m_16_days_pixel_reliability"];
/** The service is shared, so no more than this many requests run at once. */
const AT_ONCE = 6;

async function subset(url: string): Promise<Item[]> {
  // Its gateway gives up after about a minute, so one more try is often enough.
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { next: { revalidate: 2592000 }, signal: AbortSignal.timeout(75000) });
      // It answers 404 when it simply has no composite for those dates yet.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()).subset ?? [];
    } catch (e) {
      // Only the reason is logged: the address would put a visitor's coordinates in the log.
      console.warn(`ORNL request failed (try ${attempt + 1}): ${e instanceof Error ? `${e.name} ${e.message}` : "unknown"}`);
      if (attempt) throw e;
    }
  }
}

function addresses(lat: number, lon: number, from: string, to: string) {
  const urls: string[] = [];
  const end = new Date(to + "T00:00:00Z");
  // At most 10 composites (16 days apart) fit in one request; 144 days is nine of them.
  for (let cursor = new Date(from + "T00:00:00Z"); cursor <= end; cursor = new Date(cursor.getTime() + 144 * 86400000)) {
    const stop = new Date(Math.min(cursor.getTime() + 143 * 86400000, end.getTime()));
    for (const band of BANDS) {
      urls.push(`https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&band=${band}&startDate=${modisDate(cursor)}&endDate=${modisDate(stop)}&kmAboveBelow=0&kmLeftRight=0`);
    }
  }
  return urls;
}

function series(items: Item[]): Series {
  const byDate = new Map<string, { ndvi?: number; reliability?: number }>();
  for (const item of items) {
    const entry = byDate.get(item.calendar_date) ?? {};
    if (item.band === BANDS[0]) entry.ndvi = item.data[0];
    if (item.band === BANDS[1]) entry.reliability = item.data[0];
    byDate.set(item.calendar_date, entry);
  }
  const points: NdviPoint[] = [];
  let rejected = 0;
  for (const [date, v] of byDate) {
    // Keep good (0) and marginal (1); drop snow or ice (2), cloud (3) and fill values.
    if (v.ndvi === undefined || v.ndvi <= -3000 || (v.reliability !== 0 && v.reliability !== 1)) rejected++;
    else points.push({ date, ndvi: v.ndvi * 0.0001, reliability: v.reliability });
  }
  return { points: points.sort((a, b) => a.date.localeCompare(b.date)), rejected };
}

export async function fetchModisNdvi(params: { lat: number; lon: number; startDate: string; endDate: string }): Promise<NdviSummary> {
  const { lat, lon, startDate, endDate } = params;
  const before = [yearEarlier(startDate), yearEarlier(endDate)] as const;
  const jobs = [
    ...addresses(lat, lon, startDate, endDate).map((url) => ({ url, past: false })),
    ...addresses(lat, lon, before[0], before[1]).map((url) => ({ url, past: true })),
  ];
  const chosen: Item[] = [], earlierItems: Item[] = [];
  let failed = 0, next = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      try { (job.past ? earlierItems : chosen).push(...await subset(job.url)); } catch { failed++; }
    }
  }));
  if (failed === jobs.length) throw new Error("The vegetation service did not answer.");
  const now = series(chosen), then = series(earlierItems);

  // Composites start on the same days of the year, so matching by day compares like with like.
  const earlier = new Map(then.points.map((p) => [dayOfYear(new Date(p.date + "T00:00:00Z")), p.ndvi]));
  const pairs = now.points.flatMap((p) => {
    const old = earlier.get(dayOfYear(new Date(p.date + "T00:00:00Z")));
    return old === undefined ? [] : [[old, p.ndvi] as const];
  });
  const enough = pairs.length >= MIN_PAIRS && !failed;
  const meanA = enough ? mean(pairs.map((p) => p[0])) : null;
  const meanB = enough ? mean(pairs.map((p) => p[1])) : null;

  return {
    lat, lon,
    product: "MOD13Q1 Version 6.1 (MODIS/Terra Vegetation Indices 16-Day L3 Global 250 m)",
    band: "250m_16_days_NDVI",
    startDate, endDate,
    points: now.points,
    rejected: now.rejected,
    periodA: { label: `${before[0]} – ${before[1]}`, mean: meanA, count: pairs.length },
    periodB: { label: `${startDate} – ${endDate}`, mean: meanB, count: pairs.length },
    delta: meanA !== null && meanB !== null ? meanB - meanA : null,
    incomplete: failed > 0,
    source: "NASA LP DAAC MOD13Q1 v6.1 via ORNL DAAC MODIS/VIIRS Subset API (doi:10.3334/ORNLDAAC/1379)",
    sourceUrl: "https://modis.ornl.gov/citation.html",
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
  if (!res.ok) throw new Error(`NASA POWER request failed (${res.status})`);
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
