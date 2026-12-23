// Real temperature sources, chosen by date:
//   today            → Open-Meteo current conditions
//   last ~80 days    → Open-Meteo forecast archive
//   1940 → then      → ERA5 reanalysis (Open-Meteo archive)
//   1850 → 1939      → NOAA 20th Century Reanalysis (monthly)
import { field, type LayerId } from "./layers";

export type Source = "live" | "era5" | "20cr";

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const todayISO = () => isoDate(new Date());
const daysAgo = (date: string) => Math.round((Date.parse(todayISO()) - Date.parse(date)) / 86400000);

export function sourceFor(date: string): Source {
  if (date < "1940-01-02") return "20cr";
  return daysAgo(date) <= 80 ? "live" : "era5";
}

/** A request that stalls is dropped and tried once more; some connections never answer the first time. */
export async function fetchRetry(url: string, signal?: AbortSignal, ms = 12000) {
  const attempt = async () => {
    const stall = new AbortController();
    const cancel = () => stall.abort();
    const timer = setTimeout(cancel, ms);
    signal?.addEventListener("abort", cancel);
    if (signal?.aborted) cancel();
    try {
      // The body is read here so that the time limit covers it too.
      const res = await fetch(url, { signal: stall.signal });
      return { ok: res.ok, status: res.status, text: await res.text() };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  };
  try {
    return await attempt();
  } catch (e) {
    if (signal?.aborted) throw e;
    return attempt();
  }
}

/** Thrown as the message when a free data service asks us to slow down. */
export const RATE_LIMITED = "rate-limited";

// Recent answers are reused, so that moving back and forth does not spend the free request limit.
const answers = new Map<string, { at: number; data: unknown }>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function json(url: string, signal?: AbortSignal): Promise<any> {
  const known = answers.get(url);
  if (known && Date.now() - known.at < 600000) return known.data;
  const res = await fetchRetry(url, signal, url.startsWith("/") ? 45000 : 12000);
  if (res.status === 429) throw new Error(RATE_LIMITED);
  let data;
  try { data = JSON.parse(res.text); } catch { data = null; }
  if (!res.ok || !data) throw new Error(data?.reason || data?.error || `Request failed (${res.status})`);
  answers.set(url, { at: Date.now(), data });
  if (answers.size > 60) answers.delete(answers.keys().next().value!);
  return data;
}

const FORECAST = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE = "https://archive-api.open-meteo.com/v1/archive";

export type Day = { date: string; code: number | null; max: number | null; min: number | null; precip: number | null };
export type PointWeather = {
  source: Source;
  temp: number | null;
  max?: number | null;
  min?: number | null;
  code?: number | null;
  feels?: number | null;
  humidity?: number | null;
  wind?: number | null;
  precip?: number | null;
  aqi?: number | null;
  time?: string;
  days?: Day[];
};

export async function fetchPointWeather(lat: number, lon: number, date: string, signal?: AbortSignal): Promise<PointWeather> {
  const at = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=auto`;
  const source = sourceFor(date);
  if (date === todayISO()) {
    const [w, air] = await Promise.all([
      json(`${FORECAST}?${at}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=7`, signal),
      json(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=us_aqi`, signal).catch(() => null),
    ]);
    const c = w.current;
    const days: Day[] = w.daily.time.map((d: string, i: number) => ({
      date: d, code: w.daily.weather_code[i], max: w.daily.temperature_2m_max[i], min: w.daily.temperature_2m_min[i], precip: w.daily.precipitation_sum[i],
    }));
    return {
      source, temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m, precip: c.precipitation,
      wind: c.wind_speed_10m, code: c.weather_code, time: c.time, aqi: air?.current?.us_aqi ?? null, days, max: days[0]?.max, min: days[0]?.min,
    };
  }
  if (source === "20cr") {
    const year = Number(date.slice(0, 4));
    const data = await json(`/api/reanalysis?mode=point&lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}&year=${year}`, signal);
    return { source, temp: data.months[Number(date.slice(5, 7)) - 1] ?? null };
  }
  const base = source === "live" ? FORECAST : ARCHIVE;
  const w = await json(`${base}?${at}&start_date=${date}&end_date=${date}&daily=weather_code,temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum`, signal);
  return {
    source,
    temp: w.daily.temperature_2m_mean?.[0] ?? null,
    max: w.daily.temperature_2m_max?.[0] ?? null,
    min: w.daily.temperature_2m_min?.[0] ?? null,
    precip: w.daily.precipitation_sum?.[0] ?? null,
    code: w.daily.weather_code?.[0] ?? null,
  };
}

export type Grid = { lats: number[]; lons: number[]; values: (number | null)[][]; source: Source; layer: LayerId };

/** Can this map layer be shown for this day? Old reconstructions only know temperature. */
export function layerAvailable(layer: LayerId, date: string) {
  const def = field(layer);
  if (date === todayISO()) return true;
  if (sourceFor(date) === "20cr") return layer === "temp";
  if (!def.day) return false;
  return def.api !== "marine" || daysAgo(date) <= 80;
}

export async function fetchGrid(lats: number[], lons: number[], date: string, layer: LayerId, signal?: AbortSignal): Promise<Grid> {
  const source = sourceFor(date);
  const def = field(layer);
  const wrapped = lons.map((l) => ((((l + 180) % 360) + 360) % 360) - 180);
  if (source === "20cr") {
    const data = await json(`/api/reanalysis?mode=grid&year=${Number(date.slice(0, 4))}&month=${Number(date.slice(5, 7))}&lats=${lats.map((v) => v.toFixed(2)).join(",")}&lons=${wrapped.map((v) => v.toFixed(2)).join(",")}`, signal);
    return { lats, lons, values: data.values, source, layer };
  }
  const la: string[] = [];
  const lo: string[] = [];
  lats.forEach((a) => wrapped.forEach((o) => { la.push(a.toFixed(2)); lo.push(o.toFixed(2)); }));
  const at = `latitude=${la.join(",")}&longitude=${lo.join(",")}`;
  const live = date === todayISO();
  const host = def.api === "air" ? "https://air-quality-api.open-meteo.com/v1/air-quality"
    : def.api === "marine" ? "https://marine-api.open-meteo.com/v1/marine"
    : live || source === "live" ? FORECAST : ARCHIVE;
  const url = live ? `${host}?${at}&current=${def.now}` : `${host}?${at}&start_date=${date}&end_date=${date}&daily=${def.day}&timezone=auto`;
  const data = await json(url, signal);
  const list = Array.isArray(data) ? data : [data];
  const flat: (number | null)[] = list.map((p) => (live ? p.current?.[def.now] : p.daily?.[def.day!]?.[0]) ?? null);
  return { lats, lons, values: lats.map((_, r) => flat.slice(r * lons.length, (r + 1) * lons.length)), source, layer };
}

const STOPS: [number, [number, number, number]][] = [
  [-40, [92, 45, 145]], [-25, [59, 76, 192]], [-12, [38, 126, 214]], [-2, [86, 178, 232]], [4, [150, 214, 214]],
  [10, [170, 214, 130]], [17, [244, 221, 90]], [24, [246, 160, 40]], [31, [228, 86, 38]], [38, [196, 34, 30]], [48, [110, 0, 20]],
];

export function tempRGB(t: number): [number, number, number] {
  if (t <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) {
    const [hi, c] = STOPS[i];
    if (t <= hi) {
      const [lo, p] = STOPS[i - 1];
      const k = (t - lo) / (hi - lo);
      return [0, 1, 2].map((j) => Math.round(p[j] + (c[j] - p[j]) * k)) as [number, number, number];
    }
  }
  return STOPS[STOPS.length - 1][1];
}
export const tempColor = (t: number) => `rgb(${tempRGB(t).join(",")})`;
export const formatTemp = (t: number | null | undefined) => (t === null || t === undefined ? "—" : `${t > 0 ? "+" : ""}${Math.round(t)}°`);
/** With the unit, but no stray letter when there is no number. */
export const formatDegrees = (t: number | null | undefined) => (t === null || t === undefined ? "—" : `${formatTemp(t)}C`);

export function weatherKind(code: number | null | undefined): { key: string; icon: string } | null {
  if (code === null || code === undefined) return null;
  if (code === 0) return { key: "clear", icon: "☀️" };
  if (code <= 2) return { key: "partly", icon: "⛅" };
  if (code === 3) return { key: "cloudy", icon: "☁️" };
  if (code <= 48) return { key: "fog", icon: "🌫️" };
  if (code <= 57) return { key: "drizzle", icon: "🌦️" };
  if (code <= 67 || (code >= 80 && code <= 82)) return { key: "rain", icon: "🌧️" };
  if (code <= 86) return { key: "snow", icon: "❄️" };
  return { key: "thunder", icon: "⛈️" };
}
