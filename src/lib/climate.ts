// A place's climate then and now, from ERA5 daily reanalysis (Open-Meteo archive).
import { fetchRetry, RATE_LIMITED } from "./weather";

export const PERIODS = [[1961, 1970], [2016, 2025]] as const;

export type Climate = {
  mean: number; hot: number; veryHot: number; frost: number; rain: number;
  /** Average temperature of each month, January first. */
  months: number[];
};

const round = (v: number) => Math.round(v * 10) / 10;

async function period(lat: number, lon: number, from: number, to: number, signal?: AbortSignal): Promise<Climate> {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&start_date=${from}-01-01&end_date=${to}-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
  const res = await fetchRetry(url, signal, 30000);
  if (res.status === 429) throw new Error(RATE_LIMITED);
  const d = JSON.parse(res.text).daily as { time: string[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[]; precipitation_sum: (number | null)[] };
  let sum = 0, count = 0, hot = 0, veryHot = 0, frost = 0, rain = 0;
  const months = Array.from({ length: 12 }, () => [0, 0]);
  d.time.forEach((day, i) => {
    const max = d.temperature_2m_max[i], min = d.temperature_2m_min[i];
    rain += d.precipitation_sum[i] ?? 0;
    if (max === null || min === null) return;
    const mid = (max + min) / 2;
    sum += mid; count++;
    if (max >= 30) hot++;
    if (max >= 35) veryHot++;
    if (min < 0) frost++;
    const m = months[Number(day.slice(5, 7)) - 1];
    m[0] += mid; m[1]++;
  });
  if (!count) throw new Error("No data.");
  const years = to - from + 1;
  return {
    mean: round(sum / count), hot: Math.round(hot / years), veryHot: Math.round(veryHot / years), frost: Math.round(frost / years), rain: Math.round(rain / years),
    months: months.map(([s, n]) => round(s / Math.max(1, n))),
  };
}

const cache = new Map<string, Promise<[Climate, Climate]>>();

// Twenty years of days is a heavy request for a free service, and finished decades
// do not change, so each place is kept in the browser after the first time.
const STORE = "orvanta-climate-v1:";
function kept(key: string): [Climate, Climate] | null {
  try { return JSON.parse(localStorage.getItem(STORE + key) ?? "null"); } catch { return null; }
}
function keep(key: string, value: [Climate, Climate]) {
  try { localStorage.setItem(STORE + key, JSON.stringify(value)); } catch { /* storage full or closed */ }
}

export function climate(lat: number, lon: number): Promise<[Climate, Climate]> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  let job = cache.get(key);
  if (!job) {
    const saved = kept(key);
    job = saved ? Promise.resolve(saved) : Promise.all([period(lat, lon, ...PERIODS[0]), period(lat, lon, ...PERIODS[1])]).then((pair) => { keep(key, pair); return pair; });
    cache.set(key, job);
    job.catch(() => cache.delete(key));
  }
  return job;
}
