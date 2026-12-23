// Sun, Moon and distances, computed in the browser. Good to about a degree, enough for a map.
const RAD = Math.PI / 180;

/** Where the Sun is straight overhead at this moment. */
export function subsolar(at: Date) {
  const days = at.getTime() / 86400000 - 10957.5; // since J2000
  const g = (357.529 + 0.98560028 * days) * RAD;
  const q = 280.459 + 0.98564736 * days;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * days) * RAD;
  const lat = Math.asin(Math.sin(e) * Math.sin(L)) / RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * days;
  const lon = ((((ra - gmst) % 360) + 540) % 360) - 180;
  return { lat, lon };
}

/** Outline of the dark half of the Earth, over three copies of the world. */
export function nightPolygon(at: Date): [number, number][] {
  const sun = subsolar(at);
  const tilt = Math.abs(sun.lat) < 0.1 ? 0.1 : sun.lat;
  const line: [number, number][] = [];
  for (let lon = -540; lon <= 540; lon += 3) {
    line.push([Math.atan(-Math.cos((lon - sun.lon) * RAD) / Math.tan(tilt * RAD)) / RAD, lon]);
  }
  const pole = tilt > 0 ? -90 : 90;
  return [...line, [pole, 540], [pole, -540]];
}

const SYNODIC = 29.530588853;
/** Age of the Moon in days, the lit share of its disc and a matching symbol. */
export function moon(at: Date) {
  const age = ((((at.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  const icon = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][Math.round((age / SYNODIC) * 8) % 8];
  return { age: Math.round(age * 10) / 10, lit, icon };
}

/** Hours of daylight at a latitude on a day of the year (1–365). */
export function daylightHours(lat: number, dayOfYear: number) {
  const tilt = -23.44 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365) * RAD;
  const x = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(tilt)) / (Math.cos(lat * RAD) * Math.cos(tilt));
  return x >= 1 ? 0 : x <= -1 ? 24 : (2 * Math.acos(x)) / RAD / 15;
}

/** Area enclosed by points on the globe, in km². */
export function areaKm2(points: [number, number][]) {
  if (points.length < 3) return 0;
  let sum = 0;
  points.forEach(([lat1, lon1], i) => {
    const [lat2, lon2] = points[(i + 1) % points.length];
    sum += (lon2 - lon1) * RAD * (2 + Math.sin(lat1 * RAD) + Math.sin(lat2 * RAD));
  });
  return Math.abs((sum * 6371 * 6371) / 2);
}
