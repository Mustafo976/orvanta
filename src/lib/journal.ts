// The visitor's findings. They stay in this browser and are never sent to our server.
export type Finding = {
  id: string; name: string; note: string; lat: number; lon: number; date: string; place: string;
  temp: number | null; events: string[]; saved: string;
};

const KEY = "orvanta:journal";
const listeners = new Set<() => void>();
let cache: Finding[] | null = null;
const EMPTY: Finding[] = [];

export function readJournal(): Finding[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(value) ? value : [];
  } catch { cache = []; }
  return cache!;
}
export function writeJournal(next: Finding[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch { return false; } // private mode or storage full
  cache = next;
  listeners.forEach((l) => l());
  return true;
}
export function watchJournal(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function downloadFile(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
export function toCSV(rows: unknown[][]) {
  // A leading quote stops spreadsheet programs from running a cell as a formula.
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+@\t\r])/, "'$1").replace(/"/g, '""')}"`;
  return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n");
}

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const rad = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLon - aLon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
