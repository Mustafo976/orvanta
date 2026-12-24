// Spare weather source: MET Norway (CC BY 4.0), used when Open-Meteo's free daily limit is spent.
// MET asks callers to identify themselves and to cache, which is why it goes through the server.
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const HEADERS = { "User-Agent": "ORVANTA/1.2 https://orvanta-blush.vercel.app" };

type Step = {
  time: string;
  data: {
    instant: { details: Record<string, number> };
    next_1_hours?: { summary: { symbol_code: string }; details: { precipitation_amount?: number } };
    next_6_hours?: { summary: { symbol_code: string }; details: { precipitation_amount?: number } };
  };
};

async function series(lat: number, lon: number): Promise<Step[]> {
  const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, { headers: HEADERS, next: { revalidate: 1800 } });
  if (!res.ok) throw new Error(String(res.status));
  const steps: Step[] = (await res.json()).properties.timeseries;
  // A cached answer may be hours old, so the hours already gone are dropped: the first one is then "now".
  const ahead = steps.filter((s) => Date.parse(s.time) > Date.now() - 3600000);
  if (!ahead.length) throw new Error("Outdated answer");
  return ahead;
}

/** MET's weather symbols written as the WMO codes the rest of the site uses. */
function code(symbol: string | undefined) {
  const s = symbol?.split("_")[0] ?? "";
  if (!s) return null;
  if (s.includes("thunder")) return 95;
  if (s.includes("snow")) return 73;
  if (s.includes("sleet")) return 67;
  if (s.includes("rainshowers")) return 80;
  if (s.includes("rain")) return s.startsWith("heavy") ? 65 : 61;
  return { clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45 }[s] ?? 3;
}

const now = (s: Step) => {
  const d = s.data.instant.details;
  return {
    temperature_2m: d.air_temperature ?? null,
    apparent_temperature: d.apparent_air_temperature ?? null,
    relative_humidity_2m: d.relative_humidity === undefined ? null : Math.round(d.relative_humidity),
    wind_speed_10m: d.wind_speed === undefined ? null : Math.round(d.wind_speed * 36) / 10,
    pressure_msl: d.air_pressure_at_sea_level ?? null,
    cloud_cover: d.cloud_area_fraction ?? null,
    precipitation: s.data.next_1_hours?.details.precipitation_amount ?? null,
    weather_code: code((s.data.next_1_hours ?? s.data.next_6_hours)?.summary.symbol_code),
  };
};

const valid = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  try {
    // Several points at once, for the colour field on the map.
    const list = sp.get("points");
    if (list) {
      const points = list.split(";").map((p) => p.split(",").map(Number));
      if (points.length > 40 || points.some((p) => !valid(p[0], p[1]))) return NextResponse.json({ error: "Invalid points." }, { status: 400 });
      const values = new Array(points.length).fill(null);
      for (let i = 0; i < points.length; i += 8) {
        await Promise.all(points.slice(i, i + 8).map(async ([lat, lon], j) => {
          try { values[i + j] = now((await series(lat, lon))[0]); } catch { /* one gap is fine */ }
        }));
      }
      return NextResponse.json({ values }, { headers: { "Cache-Control": "public, s-maxage=1800" } });
    }
    const lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
    if (!sp.has("lat") || !valid(lat, lon)) return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
    const steps = await series(lat, lon);
    // Hour by hour, for the forecast and warnings when the usual source does not answer.
    if (sp.get("hourly")) {
      const offset = Math.round(lon / 15) * 3600;
      const hours = steps.filter((s) => s.data.next_1_hours).map((s) => {
        const c = now(s), d = s.data.instant.details;
        const local = new Date(Date.parse(s.time) + offset * 1000).toISOString().slice(0, 16);
        const rain = c.precipitation ?? 0, snowing = c.weather_code === 73;
        return {
          time: local, temp: c.temperature_2m, feels: c.apparent_temperature ?? c.temperature_2m, rain, chance: null, snow: snowing ? rain : 0, code: c.weather_code ?? 0,
          gust: d.wind_speed_of_gust === undefined ? null : Math.round(d.wind_speed_of_gust * 3.6), wind: c.wind_speed_10m, visibility: null,
          uv: d.ultraviolet_index_clear_sky ?? null, pressure: c.pressure_msl, humidity: c.relative_humidity_2m, soilTemp: null, soilMoisture: null, evaporation: null,
        };
      });
      return NextResponse.json({ offset, hours }, { headers: { "Cache-Control": "public, s-maxage=1800" } });
    }
    // Days are counted by the sun at this longitude, close enough to local time for a daily range.
    const shift = Math.round(lon / 15) * 3600000;
    const days = new Map<string, { date: string; code: number | null; max: number; min: number; precip: number; uv: number }>();
    for (const s of steps) {
      const local = new Date(Date.parse(s.time) + shift);
      const date = local.toISOString().slice(0, 10);
      const d = s.data.instant.details;
      const day = days.get(date) ?? { date, code: null, max: -99, min: 99, precip: 0, uv: 0 };
      day.max = Math.max(day.max, d.air_temperature);
      day.min = Math.min(day.min, d.air_temperature);
      day.uv = Math.max(day.uv, d.ultraviolet_index_clear_sky ?? 0);
      day.precip += (s.data.next_1_hours ?? s.data.next_6_hours)?.details.precipitation_amount ?? 0;
      if (day.code === null || local.getUTCHours() <= 13) day.code = now(s).weather_code;
      days.set(date, day);
    }
    // The forecast starts at this hour, so "today" is taken as the next 24 hours, not the few that are left.
    const list24 = steps.slice(0, 24).map((s) => s.data.instant.details.air_temperature);
    const first = days.values().next().value;
    if (first) { first.max = Math.max(...list24); first.min = Math.min(...list24); }
    return NextResponse.json({ current: now(steps[0]), time: steps[0].time, days: [...days.values()].slice(0, 7).map((d) => ({ ...d, precip: Math.round(d.precip * 10) / 10 })) },
      { headers: { "Cache-Control": "public, s-maxage=1800" } });
  } catch {
    return NextResponse.json({ error: "Weather source unavailable." }, { status: 502 });
  }
}
