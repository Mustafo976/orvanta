// Places the visitor keeps an eye on (home, family), stored only in the browser.
import type { Day } from "./weather";

export type Place = { id: string; name: string; lat: number; lon: number };

const STORE = "orvanta-places-v1";
const listeners = new Set<() => void>();
const none: Place[] = [];
let raw: string | null = null;
let list: Place[] = none;

export function readPlaces(): Place[] {
  let next: string | null = null;
  try { next = localStorage.getItem(STORE); } catch { return none; }
  if (next !== raw) {
    raw = next;
    try { list = JSON.parse(next ?? "[]"); } catch { list = none; }
  }
  return list;
}
export const noPlaces = () => none;
export function watchPlaces(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
export function writePlaces(next: Place[]) {
  try { localStorage.setItem(STORE, JSON.stringify(next.slice(0, 8))); } catch { return; }
  listeners.forEach((f) => f());
}

export type Warning = { date: string; kind: "heat" | "frost" | "freeze" | "rain" | "snow" | "thunder" };

/** Days of the coming week that call for preparation. These are our own thresholds, not official alerts. */
export function weekWarnings(days: Day[]): Warning[] {
  const out: Warning[] = [];
  for (const d of days) {
    const add = (kind: Warning["kind"]) => out.push({ date: d.date, kind });
    if (d.max !== null && d.max >= 35) add("heat");
    if (d.min !== null && d.min <= -10) add("frost");
    else if (d.min !== null && d.min <= 0) add("freeze");
    const snow = d.code !== null && ((d.code >= 71 && d.code <= 77) || d.code === 85 || d.code === 86);
    if (snow) add("snow");
    else if (d.precip !== null && d.precip >= 20) add("rain");
    if (d.code !== null && d.code >= 95) add("thunder");
  }
  return out;
}
