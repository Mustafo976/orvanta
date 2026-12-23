// What the coloured field on the map can show. Each entry says where the value comes from
// for "now" and for a past day, and how to colour it.
export type LayerId = "temp" | "feels" | "wind" | "precip" | "snow" | "humidity" | "pressure" | "cloud" | "aqi" | "pm25" | "waves";
type Stop = [number, [number, number, number]];
export type FieldDef = { id: LayerId; icon: string; unit: string; api: "weather" | "air" | "marine"; now: string; day?: string; digits: number; stops: Stop[] };

const TEMP: Stop[] = [
  [-40, [92, 45, 145]], [-25, [59, 76, 192]], [-12, [38, 126, 214]], [-2, [86, 178, 232]], [4, [150, 214, 214]],
  [10, [170, 214, 130]], [17, [244, 221, 90]], [24, [246, 160, 40]], [31, [228, 86, 38]], [38, [196, 34, 30]], [48, [110, 0, 20]],
];
const blues = (a: number, b: number, c: number): Stop[] => [[0, [236, 244, 248]], [a, [150, 204, 240]], [b, [60, 130, 214]], [c, [84, 40, 150]]];
const risk = (a: number, b: number, c: number, d: number): Stop[] => [[0, [80, 180, 110]], [a, [240, 215, 70]], [b, [240, 140, 40]], [c, [208, 50, 40]], [d, [120, 20, 70]]];

export const FIELDS: FieldDef[] = [
  { id: "temp", icon: "🌡️", unit: "°C", api: "weather", now: "temperature_2m", day: "temperature_2m_mean", digits: 0, stops: TEMP },
  { id: "feels", icon: "🥵", unit: "°C", api: "weather", now: "apparent_temperature", day: "apparent_temperature_mean", digits: 0, stops: TEMP },
  { id: "wind", icon: "💨", unit: "km/h", api: "weather", now: "wind_speed_10m", day: "wind_speed_10m_max", digits: 0, stops: [[0, [230, 244, 236]], [20, [120, 200, 150]], [40, [240, 200, 60]], [70, [220, 80, 40]], [120, [110, 20, 110]]] },
  { id: "precip", icon: "🌧️", unit: "mm", api: "weather", now: "precipitation", day: "precipitation_sum", digits: 1, stops: blues(1, 10, 60) },
  { id: "snow", icon: "❄️", unit: "cm", api: "weather", now: "snowfall", day: "snowfall_sum", digits: 1, stops: blues(1, 8, 40) },
  { id: "humidity", icon: "💧", unit: "%", api: "weather", now: "relative_humidity_2m", day: "relative_humidity_2m_mean", digits: 0, stops: [[0, [190, 130, 60]], [40, [236, 214, 140]], [70, [110, 190, 200]], [100, [40, 80, 170]]] },
  { id: "pressure", icon: "🧭", unit: "hPa", api: "weather", now: "pressure_msl", day: "pressure_msl_mean", digits: 0, stops: [[970, [110, 40, 140]], [995, [60, 130, 214]], [1013, [210, 230, 200]], [1030, [240, 160, 50]], [1050, [180, 40, 30]]] },
  { id: "cloud", icon: "☁️", unit: "%", api: "weather", now: "cloud_cover", day: "cloud_cover_mean", digits: 0, stops: [[0, [90, 170, 235]], [50, [170, 195, 215]], [100, [110, 116, 128]]] },
  { id: "aqi", icon: "😷", unit: "AQI", api: "air", now: "us_aqi", digits: 0, stops: risk(51, 101, 151, 300) },
  { id: "pm25", icon: "🫁", unit: "µg/m³", api: "air", now: "pm2_5", digits: 0, stops: risk(12, 35, 55, 150) },
  { id: "waves", icon: "🌊", unit: "m", api: "marine", now: "wave_height", day: "wave_height_max", digits: 1, stops: [[0, [225, 244, 248]], [1, [90, 190, 210]], [2.5, [40, 110, 200]], [5, [90, 40, 150]], [10, [150, 20, 60]]] },
];
export const field = (id: LayerId) => FIELDS.find((f) => f.id === id) ?? FIELDS[0];

export function colorAt(stops: Stop[], v: number): [number, number, number] {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [hi, c] = stops[i];
    if (v <= hi) {
      const [lo, p] = stops[i - 1];
      const k = (v - lo) / (hi - lo);
      return [0, 1, 2].map((j) => Math.round(p[j] + (c[j] - p[j]) * k)) as [number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}
export const formatValue = (def: FieldDef, v: number) =>
  def.unit === "°C" ? `${v > 0 ? "+" : ""}${Math.round(v)}°` : v.toFixed(def.digits);
