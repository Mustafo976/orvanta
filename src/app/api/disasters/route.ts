import { NextRequest, NextResponse } from "next/server";

// Disaster alerts (GDACS: UN OCHA / UNOSAT / European Commission) and
// blasts recorded by seismometers (USGS: explosions, nuclear tests, quarry and mine blasts).
export const runtime = "nodejs";

export type Disaster = { id: string; kind: string; title: string; detail: string; date: string; lat: number; lon: number; url: string };

const KINDS: Record<string, string> = { FL: "flood", TC: "storm", DR: "drought", WF: "fire", VO: "volcano", TS: "tsunami" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function json(url: string) {
  const res = await fetch(url, { next: { revalidate: 900 }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(String(res.status));
  const text = await res.text();
  return text ? JSON.parse(text) : { features: [] };
}

type Gdacs = { geometry?: { type: string; coordinates: number[] }; properties: { eventtype: string; eventid: number; name?: string; eventname?: string; alertlevel?: string; fromdate?: string; todate?: string; country?: string; url?: { report?: string } } };
type Usgs = { id: string; geometry: { coordinates: number[] }; properties: { mag: number | null; place: string | null; time: number; url: string; type: string } };

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const start = q.get("start") || "";
  const end = q.get("end") || "";
  if (!DATE.test(start) || !DATE.test(end)) return NextResponse.json({ error: "Invalid dates." }, { status: 400 });

  const jobs: Promise<Disaster[]>[] = [
    json(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventtype=explosion,nuclear%20explosion,quarry%20blast,mining%20explosion,chemical%20explosion,industrial%20explosion,accidental%20explosion,mine%20collapse&starttime=${start}&endtime=${end}T23:59:59&orderby=magnitude&limit=60`)
      .then((d) => (d.features as Usgs[]).map((f) => ({
        id: `b-${f.id}`, kind: "blast", title: f.properties.place || "—",
        detail: `${f.properties.type}${f.properties.mag != null ? ` · M ${f.properties.mag.toFixed(1)}` : ""} · USGS`,
        date: new Date(f.properties.time).toISOString().slice(0, 10),
        lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], url: f.properties.url,
      }))),
  ];
  // GDACS alerts start around 2000. Without dates it returns what is ongoing now; a short
  // recent window would miss floods and fires that began earlier. Asking for type TS empties the answer.
  const live = q.get("live") === "1";
  if (start >= "2000-01-01") {
    jobs.push(json(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC;FL;DR;WF;VO${live ? "" : `&fromdate=${start}&todate=${end}`}`)
      .then((d) => (d.features as Gdacs[])
        .filter((f) => f.geometry?.type === "Point" && KINDS[f.properties.eventtype])
        // The undated list keeps months-old alerts, so "now" means still reported in the last two weeks.
        .filter((f) => !live || (f.properties.todate || "").slice(0, 10) >= start)
        .map((f) => ({
          id: `g-${f.properties.eventtype}-${f.properties.eventid}`, kind: KINDS[f.properties.eventtype],
          title: f.properties.name || f.properties.eventname || f.properties.country || "—",
          detail: `${f.properties.alertlevel || ""} alert · GDACS`,
          date: (f.properties.fromdate || "").slice(0, 10),
          lon: f.geometry!.coordinates[0], lat: f.geometry!.coordinates[1],
          url: f.properties.url?.report || "https://www.gdacs.org/",
        }))));
  }
  const settled = await Promise.allSettled(jobs);
  if (settled.every((s) => s.status === "rejected")) return NextResponse.json({ error: "Disaster sources unavailable." }, { status: 502 });
  return NextResponse.json({
    events: settled.flatMap((s) => (s.status === "fulfilled" ? s.value : [])),
    partial: settled.some((s) => s.status === "rejected"),
  });
}
