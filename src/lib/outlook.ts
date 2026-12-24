// The next hours and days at one place, and what they mean for a person:
// warnings, whether an activity is a good idea, and figures for a garden or field.
// Thresholds are our own plain rules of thumb, not official warnings.
import { fetchRetry } from "./weather";

export type Hour = {
  /** Local time at the place, "2026-12-24T08:00". */
  time: string;
  temp: number; feels: number; rain: number; chance: number | null; snow: number; code: number;
  gust: number | null; wind: number | null; visibility: number | null; uv: number | null; pressure: number | null; humidity: number | null;
  soilTemp: number | null; soilMoisture: number | null; evaporation: number | null;
};
export type Air = { aqi: number | null; pm2_5: number | null; pm10: number | null; no2: number | null; o3: number | null; so2: number | null; co: number | null; dust: number | null };
export type Outlook = {
  /** Every hour from midnight of the first day. */
  hours: Hour[];
  /** Index of the present hour. */
  now: number;
  air: Air | null;
  provider: "Open-Meteo" | "MET Norway";
  /** Seconds east of UTC, used to find the present hour in a saved answer. */
  offset: number;
  at: number;
  /** Set when this is an old saved answer shown because nothing newer came through. */
  stale?: boolean;
};

const STORE = "orvanta-outlook-v1";
type Saved = Record<string, Omit<Outlook, "now">>;
const readStore = (): Saved => { try { return JSON.parse(localStorage.getItem(STORE) ?? "{}"); } catch { return {}; } };

function present(o: Omit<Outlook, "now">): Outlook {
  const here = new Date(Date.now() + o.offset * 1000).toISOString().slice(0, 13);
  return { ...o, stale: Date.now() - o.at > 2 * 3600000, now: Math.max(0, o.hours.findIndex((h) => h.time.slice(0, 13) >= here)) };
}

const HOURLY = "temperature_2m,apparent_temperature,precipitation,precipitation_probability,snowfall,weather_code,wind_gusts_10m,wind_speed_10m,visibility,uv_index,pressure_msl,relative_humidity_2m,soil_temperature_6cm,soil_moisture_3_to_9cm,et0_fao_evapotranspiration";
const AIR = "us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,dust";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function ask(url: string, signal: AbortSignal, ms: number): Promise<any> {
  const res = await fetchRetry(url, signal, ms);
  if (!res.ok) throw new Error(String(res.status));
  return JSON.parse(res.text);
}

async function fromOpenMeteo(at: string, signal: AbortSignal): Promise<Omit<Outlook, "now" | "air">> {
  const w = await ask(`https://api.open-meteo.com/v1/forecast?${at}&timezone=auto&hourly=${HOURLY}&past_days=1&forecast_days=7`, signal, 8000);
  const h = w.hourly;
  return {
    provider: "Open-Meteo", offset: w.utc_offset_seconds, at: Date.now(),
    hours: h.time.map((time: string, i: number): Hour => ({
      time, temp: h.temperature_2m[i], feels: h.apparent_temperature[i] ?? h.temperature_2m[i], rain: h.precipitation[i] ?? 0,
      chance: h.precipitation_probability[i], snow: h.snowfall[i] ?? 0, code: h.weather_code[i] ?? 0, gust: h.wind_gusts_10m[i], wind: h.wind_speed_10m[i],
      visibility: h.visibility[i], uv: h.uv_index[i], pressure: h.pressure_msl[i], humidity: h.relative_humidity_2m[i],
      soilTemp: h.soil_temperature_6cm[i], soilMoisture: h.soil_moisture_3_to_9cm[i], evaporation: h.et0_fao_evapotranspiration[i],
    })).filter((x: Hour) => x.temp !== null),
  };
}

async function fromMet(lat: number, lon: number, signal: AbortSignal): Promise<Omit<Outlook, "now" | "air">> {
  const w = await ask(`/api/met?hourly=1&lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, signal, 30000);
  return { provider: "MET Norway", offset: w.offset, at: Date.now(), hours: w.hours };
}

/** A fresh answer if one can be had, otherwise the last one saved for this place. */
export async function fetchOutlook(lat: number, lon: number, signal: AbortSignal): Promise<Outlook> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const saved = readStore()[key];
  // An answer with a gap in it (the spare source, or no air figures) is asked for again soon.
  const keep = saved?.air && saved.provider === "Open-Meteo" ? 3600000 : 120000;
  if (saved && Date.now() - saved.at < keep) return present(saved);
  const at = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}`;
  try {
    const [weather, air] = await Promise.all([
      fromOpenMeteo(at, signal).catch((e) => { if (signal.aborted) throw e; return fromMet(lat, lon, signal); }),
      ask(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=${AIR}`, signal, 8000).then((a): Air => ({
        aqi: a.current.us_aqi, pm2_5: a.current.pm2_5, pm10: a.current.pm10, no2: a.current.nitrogen_dioxide, o3: a.current.ozone,
        so2: a.current.sulphur_dioxide, co: a.current.carbon_monoxide, dust: a.current.dust,
      })).catch(() => null),
    ]);
    const fresh = { ...weather, air };
    try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries([[key, fresh], ...Object.entries(readStore()).filter(([k]) => k !== key).slice(0, 3)]))); } catch { /* storage full */ }
    return present(fresh);
  } catch (e) {
    if (signal.aborted || !saved) throw e;
    return present(saved);
  }
}

export type RiskKind = "heat" | "cold" | "ice" | "snow" | "rain" | "thunder" | "wind" | "fog" | "uv" | "air" | "dust" | "pressure";
export const RISK_ICON: Record<RiskKind, string> = { heat: "🥵", cold: "🥶", ice: "🧊", snow: "❄️", rain: "🌧️", thunder: "⛈️", wind: "💨", fog: "🌫️", uv: "🧴", air: "😷", dust: "🏜️", pressure: "🩺" };
export type Risk = { kind: RiskKind; from?: string; to?: string; value: string; serious: boolean };

const sum = (list: Hour[], f: (h: Hour) => number) => list.reduce((s, h) => s + f(h), 0);
const slippery = (hours: Hour[], i: number) => [56, 57, 66, 67].includes(hours[i].code)
  // Water that fell in the last half day and a temperature around zero or below.
  || (hours[i].temp <= 1 && sum(hours.slice(Math.max(0, i - 12), i + 1), (h) => h.rain) > 0.3);

/** What to watch for in the next 48 hours, the most serious first. */
export function risks(o: Outlook): Risk[] {
  const next = o.hours.slice(o.now, o.now + 48);
  const out: Risk[] = [];
  const add = (kind: RiskKind, hit: (h: Hour, i: number) => boolean, value: (found: Hour[]) => string, serious: (found: Hour[]) => boolean) => {
    const found = next.filter((h, i) => hit(h, i));
    if (found.length) out.push({ kind, from: found[0].time, to: found[found.length - 1].time, value: value(found), serious: serious(found) });
  };
  const max = (list: Hour[], f: (h: Hour) => number) => Math.max(...list.map(f));
  const min = (list: Hour[], f: (h: Hour) => number) => Math.min(...list.map(f));
  add("heat", (h) => h.feels >= 35, (f) => `${Math.round(max(f, (h) => h.feels))}°C`, (f) => max(f, (h) => h.feels) >= 40);
  add("cold", (h) => h.feels <= -15, (f) => `${Math.round(min(f, (h) => h.feels))}°C`, (f) => min(f, (h) => h.feels) <= -25);
  add("ice", (_, i) => slippery(o.hours, o.now + i), (f) => `${Math.round(min(f, (h) => h.temp))}°C`, () => true);
  add("thunder", (h) => h.code >= 95, () => "", () => true);
  if (sum(next, (h) => h.snow) >= 3) add("snow", (h) => h.snow > 0, (f) => `${Math.round(sum(f, (h) => h.snow))} cm`, (f) => sum(f, (h) => h.snow) >= 15);
  if (sum(next, (h) => h.rain) >= 20 || next.some((h) => h.rain >= 5 && h.snow === 0)) add("rain", (h) => h.rain > 0.2 && h.snow === 0, (f) => `${Math.round(sum(f, (h) => h.rain))} mm`, (f) => sum(f, (h) => h.rain) >= 40);
  add("wind", (h) => (h.gust ?? h.wind ?? 0) >= 60, (f) => `${Math.round(max(f, (h) => h.gust ?? h.wind ?? 0))} km/h`, (f) => max(f, (h) => h.gust ?? h.wind ?? 0) >= 90);
  add("fog", (h) => h.code === 45 || h.code === 48 || (h.visibility !== null && h.visibility < 1000), () => "", () => false);
  add("uv", (h) => (h.uv ?? 0) >= 6, (f) => `UV ${Math.round(max(f, (h) => h.uv ?? 0))}`, (f) => max(f, (h) => h.uv ?? 0) >= 8);
  if ((o.air?.aqi ?? 0) > 100) out.push({ kind: "air", value: `AQI ${o.air!.aqi}`, serious: o.air!.aqi! > 150 });
  if ((o.air?.dust ?? 0) > 100) out.push({ kind: "dust", value: `${Math.round(o.air!.dust!)} µg/m³`, serious: o.air!.dust! > 500 });
  const pressure = o.hours.slice(o.now, o.now + 25).map((h) => h.pressure).filter((v): v is number => v !== null);
  if (pressure.length > 12) {
    const change = pressure[pressure.length - 1] - pressure[0];
    if (Math.abs(change) >= 8) out.push({ kind: "pressure", value: `${change > 0 ? "+" : "−"}${Math.round(Math.abs(change))} hPa`, serious: false });
  }
  return out.sort((a, b) => Number(b.serious) - Number(a.serious));
}

export type Activity = "walk" | "run" | "drive" | "laundry" | "carwash";
export const ACTIVITY_ICON: Record<Activity, string> = { walk: "🚶", run: "🏃", drive: "🚗", laundry: "👕", carwash: "🧽" };
export type Why = "good" | "rain" | "cold" | "heat" | "air" | "ice" | "fog" | "storm" | "wind" | "damp" | "snow";
export type Verdict = { activity: Activity; level: "yes" | "care" | "no"; why: Why };

export function canDo(o: Outlook): Verdict[] {
  const ahead = (n: number) => o.hours.slice(o.now, o.now + n);
  const first = o.hours[o.now];
  const aqi = o.air?.aqi ?? 0;
  const wet = (n: number) => ahead(n).some((h) => h.rain >= 0.2 || (h.chance ?? 0) >= 60);
  const storm = (n: number) => ahead(n).some((h) => h.code >= 95);
  const ice = (n: number) => ahead(n).some((_, i) => slippery(o.hours, o.now + i));
  const verdict = (activity: Activity, no: [boolean, Why][], care: [boolean, Why][]): Verdict => {
    const stop = no.find(([x]) => x), warn = care.find(([x]) => x);
    return { activity, level: stop ? "no" : warn ? "care" : "yes", why: stop?.[1] ?? warn?.[1] ?? "good" };
  };
  return [
    verdict("walk", [[storm(3), "storm"], [aqi > 200, "air"], [first.feels <= -25, "cold"], [first.feels >= 40, "heat"]], [[wet(3), "rain"], [first.feels <= -10, "cold"], [first.feels >= 33, "heat"], [aqi > 100, "air"], [ice(3), "ice"]]),
    verdict("run", [[storm(2), "storm"], [aqi > 150, "air"], [first.feels <= -15, "cold"], [first.feels >= 33, "heat"], [ice(2), "ice"]], [[wet(2), "rain"], [first.feels <= -5, "cold"], [first.feels >= 28, "heat"], [aqi > 100, "air"]]),
    verdict("drive", [[ahead(12).some((h) => h.snow >= 2), "snow"], [ahead(12).some((h) => [56, 57, 66, 67].includes(h.code)), "ice"]], [[ice(12), "ice"], [ahead(12).some((h) => h.code === 45 || h.code === 48), "fog"], [storm(12), "storm"], [wet(3), "rain"]]),
    verdict("laundry", [[wet(8), "rain"], [first.temp <= -5, "cold"]], [[(first.humidity ?? 0) >= 75, "damp"], [first.temp <= 3, "cold"], [aqi > 150, "air"]]),
    verdict("carwash", [[wet(24), "rain"], [first.temp <= -5, "cold"]], [[wet(48), "rain"], [first.temp <= 1, "cold"], [(o.air?.dust ?? 0) > 100, "wind"]]),
  ];
}

export type FarmDay = { date: string; min: number; max: number; rain: number; evaporation: number | null };

export function farm(o: Outlook) {
  const days = new Map<string, FarmDay>();
  const today = o.hours[o.now].time.slice(0, 10);
  for (const h of o.hours) {
    const date = h.time.slice(0, 10);
    if (date < today) continue;
    const d = days.get(date) ?? { date, min: h.temp, max: h.temp, rain: 0, evaporation: null };
    d.min = Math.min(d.min, h.temp);
    d.max = Math.max(d.max, h.temp);
    d.rain += h.rain;
    if (h.evaporation !== null) d.evaporation = (d.evaporation ?? 0) + h.evaporation;
    days.set(date, d);
  }
  const list = [...days.values()].slice(0, 7);
  const rain = list.reduce((s, d) => s + d.rain, 0);
  const evaporation = list.every((d) => d.evaporation !== null) ? list.reduce((s, d) => s + d.evaporation!, 0) : null;
  return { days: list, rain, evaporation, soilTemp: o.hours[o.now].soilTemp, soilMoisture: o.hours[o.now].soilMoisture };
}
