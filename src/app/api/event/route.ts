import { NextRequest, NextResponse } from "next/server";
import { CONTACT_EMAIL } from "@/lib/config";
import { jplFetch } from "@/lib/data/jpl";

// Everything the original source says about one event.
export const runtime = "nodejs";

export type EventHead = { kind: string; title: string; detail: string; date: string; lat: number; lon: number; url: string };

/** A value starting with "@" is a translation key, with "#" a list of country codes. */
export type EventDetail = {
  /** Enough to show the event from a shared link, when no list on screen holds it. */
  head: EventHead;
  facts: [string, string][];
  text: string;
  links: { label: string; url: string }[];
  track: { date: string; lat: number; lon: number; value: string }[];
};

async function json(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)" }, next: { revalidate: 900 }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const utc = (value: unknown) => {
  const date = new Date(value as string | number);
  return value && !Number.isNaN(date.getTime()) ? `${date.toISOString().slice(0, 16).replace("T", " ")} UTC` : "";
};
const plain = (s: unknown) => String(s ?? "")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();
const web = (url: unknown): url is string => typeof url === "string" && /^https?:\/\//.test(url);
const fact = (facts: [string, string][], key: string, value: unknown, unit = "") => {
  if (value !== null && value !== undefined && value !== "") facts.push([key, `${value}${unit}`]);
};

async function usgs(id: string): Promise<EventDetail> {
  const d = await json(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventid=${id}`);
  const p = d.properties;
  const facts: [string, string][] = [];
  fact(facts, "mag", p.mag, p.magType ? ` (${p.magType})` : "");
  fact(facts, "depth", d.geometry?.coordinates?.[2], " km");
  fact(facts, "time", utc(p.time));
  fact(facts, "updated", utc(p.updated));
  fact(facts, "felt", p.felt);
  fact(facts, "intensity", p.mmi ?? p.cdi);
  fact(facts, "alert", p.alert ? `@y.alert${p.alert === "yellow" ? "Yellow" : p.alert[0].toUpperCase() + p.alert.slice(1)}` : "");
  fact(facts, "tsunami", p.tsunami === 1 ? "@d.yes" : "");
  fact(facts, "status", p.status === "reviewed" || p.status === "automatic" ? `@d.${p.status}` : p.status);
  fact(facts, "stations", p.nst);
  const links = [{ label: "USGS", url: p.url as string }];
  if (p.products?.shakemap) links.push({ label: "USGS ShakeMap", url: `${p.url}/shakemap` });
  if (p.felt) links.push({ label: "USGS Did You Feel It?", url: `${p.url}/dyfi` });
  const head = {
    kind: p.type === "earthquake" ? "quake" : "blast", title: p.place || "—", detail: p.mag != null ? `M ${Number(p.mag).toFixed(1)}` : "",
    date: utc(p.time).slice(0, 10), lon: d.geometry.coordinates[0], lat: d.geometry.coordinates[1], url: p.url as string,
  };
  return { head, facts, text: "", links, track: [] };
}

type Geometry = { date: string; coordinates: unknown; magnitudeValue?: number | null; magnitudeUnit?: string | null };

const EONET_KINDS: Record<string, string> = {
  wildfires: "fire", tempExtremes: "fire", volcanoes: "volcano", severeStorms: "storm", floods: "flood", seaLakeIce: "ice", snow: "ice",
  drought: "drought", dustHaze: "dust", landslides: "landslide", waterColor: "water", manmade: "manmade", earthquakes: "quake",
};
const GDACS_KINDS: Record<string, string> = { FL: "flood", TC: "storm", DR: "drought", WF: "fire", VO: "volcano", TS: "tsunami" };

async function eonet(id: string): Promise<EventDetail> {
  const d = await json(`https://eonet.gsfc.nasa.gov/api/v3/events/${id}`);
  const steps = (d.geometry || []) as Geometry[];
  const track = steps.flatMap((g) => {
    const c = g.coordinates as number[];
    return Array.isArray(c) && typeof c[0] === "number"
      ? [{ date: utc(g.date), lon: c[0], lat: c[1], value: g.magnitudeValue != null ? `${g.magnitudeValue} ${g.magnitudeUnit ?? ""}`.trim() : "" }]
      : [];
  });
  const facts: [string, string][] = [];
  fact(facts, "started", utc(steps[0]?.date));
  fact(facts, "updated", utc(steps[steps.length - 1]?.date));
  fact(facts, "ended", d.closed ? utc(d.closed) : "@d.ongoing");
  const links = [{ label: "NASA EONET", url: d.link as string }, ...((d.sources || []) as { id: string; url: string }[]).filter((s) => web(s.url)).map((s) => ({ label: s.id, url: s.url }))];
  const last = track[track.length - 1];
  if (!last) throw new Error("No position.");
  const head = { kind: EONET_KINDS[d.categories?.[0]?.id] ?? "other", title: plain(d.title), detail: "", date: last.date.slice(0, 10), lat: last.lat, lon: last.lon, url: d.link as string };
  return { head, facts, text: plain(d.description), links, track: track.slice(-20).reverse() };
}

async function gdacs(type: string, id: string): Promise<EventDetail> {
  const d = await json(`https://www.gdacs.org/gdacsapi/api/events/geteventdata?eventtype=${type}&eventid=${id}`);
  const p = d.properties ?? d;
  const facts: [string, string][] = [];
  fact(facts, "alert", /^(Green|Orange|Red)$/.test(p.alertlevel) ? `@y.alert${p.alertlevel}` : "");
  fact(facts, "started", utc(p.fromdate && `${p.fromdate}Z`));
  fact(facts, "updated", utc(p.todate && `${p.todate}Z`));
  const codes = ((p.affectedcountries || []) as { iso2?: string }[]).map((c) => c.iso2).filter((c) => /^[A-Z]{2}$/.test(c ?? ""));
  fact(facts, "countries", codes.length ? `#${codes.join(",")}` : p.country);
  fact(facts, "glide", p.glide);
  fact(facts, "reportedBy", p.source);
  const links = [{ label: "GDACS", url: web(p.url?.report) ? p.url.report : "https://www.gdacs.org/" }];
  const severity = plain(p.severitydata?.severitytext);
  const [lon, lat] = (d.geometry?.coordinates ?? []) as number[];
  const head = {
    kind: GDACS_KINDS[type], title: plain(p.name || p.eventname || p.country) || "—", detail: /^(Green|Orange|Red)$/.test(p.alertlevel) ? `${p.alertlevel} alert · GDACS` : "GDACS",
    date: String(p.fromdate || "").slice(0, 10), lat: Number(lat), lon: Number(lon), url: links[0].url,
  };
  return { head, facts, text: [severity, plain(p.description)].filter(Boolean).join(". "), links, track: [] };
}

const NCEI: Record<string, { path: string; page: string }> = {
  quake: { path: "earthquakes", page: "earthquake" },
  volcano: { path: "volcanoes", page: "volcano" },
  tsunami: { path: "tsunamis/events", page: "tsunami" },
};

async function ncei(kind: string, id: string): Promise<EventDetail> {
  const { path, page } = NCEI[kind];
  const p = await json(`https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/${path}/${id}/info`);
  const facts: [string, string][] = [];
  const two = (n: number) => String(n).padStart(2, "0");
  fact(facts, "time", [p.year, p.month && two(p.month), p.month && p.day && two(p.day)].filter(Boolean).join("-") + (p.hour != null && p.minute != null ? ` ${two(p.hour)}:${two(p.minute)} UTC` : ""));
  fact(facts, "mag", p.eqMagnitude);
  fact(facts, "depth", p.eqDepth, " km");
  fact(facts, "vei", p.vei);
  fact(facts, "morphology", p.morphology);
  fact(facts, "elevation", p.elevation, " m");
  fact(facts, "waveHeight", p.maxWaterHeight, " m");
  fact(facts, "deaths", p.deathsTotal ?? p.deaths);
  fact(facts, "injured", p.injuriesTotal ?? p.injuries);
  fact(facts, "missing", p.missingTotal ?? p.missing);
  fact(facts, "destroyed", p.housesDestroyedTotal ?? p.housesDestroyed);
  fact(facts, "damaged", p.housesDamagedTotal ?? p.housesDamaged);
  fact(facts, "damage", p.damageMillionsDollarsTotal ?? p.damageMillionsDollars, " M USD");
  const url = `https://www.ngdc.noaa.gov/hazel/view/hazards/${page}/event-more-info/${id}`;
  const head = {
    kind, title: (kind === "volcano" ? [p.name, p.country].filter(Boolean).join(", ") : p.locationName || p.country) || "—", detail: p.eqMagnitude ? `M ${p.eqMagnitude}` : "",
    date: [p.year, p.month && two(p.month), p.month && p.day && two(p.day)].filter(Boolean).join("-"), lat: Number(p.latitude), lon: Number(p.longitude), url,
  };
  return { head, facts, text: plain(p.comments), links: [{ label: "NOAA NCEI", url }], track: [] };
}

async function fireball(stamp: string): Promise<EventDetail> {
  const day = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}`;
  if (!CONTACT_EMAIL) throw new Error("Not found.");
  const res = await jplFetch(`https://ssd-api.jpl.nasa.gov/fireball.api?date-min=${day}&date-max=${day}T23:59:59&req-loc=true`);
  if (!res.ok) throw new Error(String(res.status));
  const d = await res.json();
  const column = (name: string) => (d.fields as string[]).indexOf(name);
  const row = ((d.data || []) as (string | null)[][]).find((r) => r[column("date")]?.replace(/\D/g, "") === stamp);
  if (!row) throw new Error("Not found.");
  const at = (name: string) => row[column(name)];
  const facts: [string, string][] = [];
  fact(facts, "time", `${at("date")?.slice(0, 16)} UTC`);
  fact(facts, "energy", at("impact-e"), " kt TNT");
  fact(facts, "altitude", at("alt"), " km");
  fact(facts, "speed", at("vel"), " km/s");
  const url = "https://cneos.jpl.nasa.gov/fireballs/";
  const head = {
    kind: "meteor", title: "", detail: at("impact-e") ? `${at("impact-e")} kt` : "", date: day, url,
    lat: Number(at("lat")) * (at("lat-dir") === "S" ? -1 : 1), lon: Number(at("lon")) * (at("lon-dir") === "W" ? -1 : 1),
  };
  return { head, facts, text: "", links: [{ label: "NASA/JPL CNEOS", url }], track: [] };
}

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id") || "";
  let job: (() => Promise<EventDetail>) | null = null;
  let m: RegExpExecArray | null;
  if ((m = /^[qb]-([a-z0-9]{4,30})$/i.exec(id))) { const [, code] = m; job = () => usgs(code); }
  else if (/^EONET_\d{1,9}$/.test(id)) job = () => eonet(id);
  else if ((m = /^g-(FL|TC|DR|WF|VO|TS)-(\d{1,10})$/.exec(id))) { const [, type, code] = m; job = () => gdacs(type, code); }
  else if ((m = /^ncei-(quake|volcano|tsunami)-(\d{1,9})$/.exec(id))) { const [, kind, code] = m; job = () => ncei(kind, code); }
  else if ((m = /^f-(\d{14})$/.exec(id))) { const [, stamp] = m; job = () => fireball(stamp); }
  if (!job) return NextResponse.json({ error: "Unknown event." }, { status: 400 });
  try {
    return NextResponse.json(await job(), { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Source did not answer." }, { status: 502 });
  }
}
