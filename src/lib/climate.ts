// A place's climate then and now, from ERA5 daily reanalysis (Open-Meteo archive).
import { fetchRetry, RATE_LIMITED } from "./weather";

export type Span = readonly [number, number];
/** ERA5 reaches back to the 1960s; NASA POWER, the spare source, starts in 1981. */
const ERA5: [Span, Span] = [[1961, 1970], [2016, 2025]];
const POWER: [Span, Span] = [[1981, 1990], [2016, 2025]];
export type Passport = { then: Climate; now: Climate; spans: [Span, Span]; source: "ERA5 · Open-Meteo (CC BY 4.0)" | "NASA POWER" };

export type Climate = {
  mean: number; hot: number; veryHot: number; frost: number; rain: number;
  /** Average temperature of each month, January first. */
  months: number[];
};

const round = (v: number) => Math.round(v * 10) / 10;

type Daily = { time: string[]; max: (number | null)[]; min: (number | null)[]; rain: (number | null)[] };

async function era5(lat: number, lon: number, [from, to]: Span, signal?: AbortSignal): Promise<Daily> {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&start_date=${from}-01-01&end_date=${to}-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
  const res = await fetchRetry(url, signal, 30000);
  if (res.status === 429) throw new Error(RATE_LIMITED);
  const d = JSON.parse(res.text).daily;
  return { time: d.time, max: d.temperature_2m_max, min: d.temperature_2m_min, rain: d.precipitation_sum };
}

async function power(lat: number, lon: number, [from, to]: Span): Promise<Daily> {
  const res = await fetchRetry(`/api/daily?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&from=${from}0101&to=${to}1231`, undefined, 45000);
  if (!res.ok) throw new Error("No data.");
  return JSON.parse(res.text);
}

function period(d: Daily, [from, to]: Span): Climate {
  let sum = 0, count = 0, hot = 0, veryHot = 0, frost = 0, rain = 0;
  const months = Array.from({ length: 12 }, () => [0, 0]);
  d.time.forEach((day, i) => {
    const max = d.max[i], min = d.min[i];
    rain += d.rain[i] ?? 0;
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

const cache = new Map<string, Promise<Passport>>();

// Twenty years of days is a heavy request for a free service, and finished decades
// do not change, so each place is kept in the browser after the first time.
const STORE = "orvanta-climate-v2:";
function kept(key: string): Passport | null {
  try { return JSON.parse(localStorage.getItem(STORE + key) ?? "null"); } catch { return null; }
}
function keep(key: string, value: Passport) {
  try { localStorage.setItem(STORE + key, JSON.stringify(value)); } catch { /* storage full or closed */ }
}

async function build(load: (span: Span) => Promise<Daily>, spans: [Span, Span], source: Passport["source"]): Promise<Passport> {
  const [a, b] = await Promise.all(spans.map(load));
  return { then: period(a, spans[0]), now: period(b, spans[1]), spans, source };
}

export function climate(lat: number, lon: number): Promise<Passport> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  let job = cache.get(key);
  if (!job) {
    const saved = kept(key);
    job = saved ? Promise.resolve(saved) : build((s) => era5(lat, lon, s), ERA5, "ERA5 · Open-Meteo (CC BY 4.0)")
      .catch(() => build((s) => power(lat, lon, s), POWER, "NASA POWER"))
      .then((result) => { keep(key, result); return result; });
    cache.set(key, job);
    job.catch(() => cache.delete(key));
  }
  return job;
}
