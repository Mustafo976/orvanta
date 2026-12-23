// Sun times worked out on the device, and dated sky events worth waiting for.

const rad = Math.PI / 180;

/** When the sun crosses the given height on a day, at a place. Null during polar day or night. */
export function sunCross(date: string, lat: number, lon: number, altitude: number): [Date, Date] | null {
  const n = Math.round(Date.parse(`${date}T12:00:00Z`) / 86400000 - 10957.5);
  const noonMean = n - lon / 360;
  const anomaly = (357.5291 + 0.98560028 * noonMean) % 360;
  const centre = 1.9148 * Math.sin(anomaly * rad) + 0.02 * Math.sin(2 * anomaly * rad) + 0.0003 * Math.sin(3 * anomaly * rad);
  const longitude = (anomaly + centre + 282.9372) % 360;
  const transit = noonMean + 0.0053 * Math.sin(anomaly * rad) - 0.0069 * Math.sin(2 * longitude * rad);
  const dec = Math.asin(Math.sin(longitude * rad) * Math.sin(23.4397 * rad));
  const cos = (Math.sin(altitude * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (cos < -1 || cos > 1) return null;
  const half = Math.acos(cos) / rad / 360;
  const at = (d: number) => new Date((d + 10957.5) * 86400000);
  return [at(transit - half), at(transit + half)];
}

/** A clock time at the place, given how far it is from UTC. */
export function clock(time: Date, offsetSeconds: number) {
  return new Date(time.getTime() + offsetSeconds * 1000).toISOString().slice(11, 16);
}

/** Meteor showers return on nearly the same dates every year: [key, month, day, meteors per hour at best]. */
const SHOWERS: [string, number, number, number][] = [
  ["Quadrantids", 1, 3, 110], ["Lyrids", 4, 22, 18], ["Eta Aquariids", 5, 6, 50], ["Delta Aquariids", 7, 30, 25], ["Perseids", 8, 12, 100],
  ["Orionids", 10, 21, 20], ["Leonids", 11, 17, 15], ["Geminids", 12, 14, 150], ["Ursids", 12, 22, 10],
];

/** Eclipses as published by NASA's eclipse pages. */
const ECLIPSES: [string, "solar" | "lunar", "total" | "annular" | "partial"][] = [
  ["2027-02-06", "solar", "annular"], ["2027-08-02", "solar", "total"], ["2028-01-12", "lunar", "partial"], ["2028-01-26", "solar", "annular"],
  ["2028-07-06", "lunar", "partial"], ["2028-07-22", "solar", "total"], ["2028-12-31", "lunar", "total"],
];

export type SkyEvent = { date: string; days: number; name?: string; rate?: number; eclipse?: ["solar" | "lunar", "total" | "annular" | "partial"] };

export function upcomingSky(today: string, count = 8): SkyEvent[] {
  const days = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const year = Number(today.slice(0, 4));
  const pad = (v: number) => String(v).padStart(2, "0");
  const showers = [year, year + 1].flatMap((y) => SHOWERS.map(([name, m, d, rate]) => ({ date: `${y}-${pad(m)}-${pad(d)}`, name, rate })));
  const eclipses = ECLIPSES.map(([date, body, kind]) => ({ date, eclipse: [body, kind] as ["solar" | "lunar", "total" | "annular" | "partial"] }));
  return [...showers, ...eclipses].map((e) => ({ ...e, days: days(e.date) })).filter((e) => e.days >= 0).sort((a, b) => a.days - b.days).slice(0, count);
}

/** Countries that keep one clock, for when the weather source cannot say the offset. */
const ZONES: Record<string, string> = {
  UZ: "Asia/Tashkent", KZ: "Asia/Almaty", KG: "Asia/Bishkek", TJ: "Asia/Dushanbe", TM: "Asia/Ashgabat", AF: "Asia/Kabul", CN: "Asia/Shanghai",
  IN: "Asia/Kolkata", PK: "Asia/Karachi", GB: "Europe/London", DE: "Europe/Berlin", FR: "Europe/Paris", IT: "Europe/Rome", TR: "Europe/Istanbul",
  JP: "Asia/Tokyo", KR: "Asia/Seoul", VN: "Asia/Ho_Chi_Minh", SA: "Asia/Riyadh", AE: "Asia/Dubai", EG: "Africa/Cairo", IR: "Asia/Tehran",
  UA: "Europe/Kyiv", BY: "Europe/Minsk", AZ: "Asia/Baku", GE: "Asia/Tbilisi", AM: "Asia/Yerevan",
};

/** Seconds east of UTC on a day. `exact` is false when it had to be guessed from the longitude. */
export function placeOffset(country: string | null, lon: number, date: string): { seconds: number; exact: boolean } {
  const zone = country ? ZONES[country] : undefined;
  if (zone) {
    try {
      const at = new Date(`${date}T12:00:00Z`);
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at);
      const v = (type: string) => Number(parts.find((p) => p.type === type)?.value);
      return { seconds: Math.round((Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute")) - at.getTime()) / 60000) * 60, exact: true };
    } catch { /* an old browser may not know the zone */ }
  }
  return { seconds: Math.round(lon / 15) * 3600, exact: false };
}
