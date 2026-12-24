import { NextResponse } from "next/server";
import { CONTACT_EMAIL, USER_AGENT } from "@/lib/config";
import { jplFetch } from "@/lib/data/jpl";

// Near-Earth objects (NASA/JPL, asked from the server and cached) and the Sun (NOAA SWPC).
export const runtime = "nodejs";

export type Asteroid = { name: string; time: string; km: number; speed: number; size: number };
export type Space = { asteroidsOff?: boolean; asteroids: Asteroid[]; flares: { time: string; level: string }[]; kp: number | null };

async function json(url: string, seconds: number) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, next: { revalidate: seconds }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const AU_KM = 149597870.7;

export async function GET() {
  const [cad, flares, kp] = await Promise.allSettled([
    // JPL asks every caller to leave a contact address; without one we do not call.
    CONTACT_EMAIL ? jplFetch("https://ssd-api.jpl.nasa.gov/cad.api?date-min=now&date-max=%2B30&dist-max=10LD&sort=date").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }) : Promise.reject(new Error("off")),
    json("https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json", 1800),
    json("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json", 1800),
  ]);
  let asteroids: Asteroid[] = [];
  if (cad.status === "fulfilled") {
    const f: string[] = cad.value.fields ?? [];
    asteroids = ((cad.value.data ?? []) as string[][]).map((r) => {
      const h = Number(r[f.indexOf("h")]);
      return {
        name: r[f.indexOf("des")], time: r[f.indexOf("cd")], km: Math.round(Number(r[f.indexOf("dist")]) * AU_KM), speed: Number(Number(r[f.indexOf("v_rel")]).toFixed(1)),
        // Diameter estimated from brightness, assuming a typical 14 % reflectivity.
        size: Math.round((1329000 / Math.sqrt(0.14)) * 10 ** (-h / 5)),
      };
    });
  }
  const strong = flares.status === "fulfilled"
    ? (flares.value as { max_time?: string; max_class?: string }[]).filter((x) => x.max_time && /^[CMX]/.test(x.max_class ?? "")).map((x) => ({ time: x.max_time!, level: x.max_class! })).reverse().slice(0, 8)
    : [];
  // The K-index file has been published both as rows of objects and as a table with a header row.
  let latest: number | null = null;
  if (kp.status === "fulfilled") {
    const last = (kp.value as unknown[]).at(-1) as { Kp?: number } | string[] | undefined;
    const v = Number(Array.isArray(last) ? last[1] : last?.Kp);
    latest = Number.isFinite(v) ? v : null;
  }
  const body: Space = { asteroidsOff: !CONTACT_EMAIL, asteroids, flares: strong, kp: latest };
  if (CONTACT_EMAIL && cad.status === "rejected" && flares.status === "rejected") return NextResponse.json({ error: "Space sources unavailable." }, { status: 502 });
  return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=1800" } });
}
