import { NextRequest, NextResponse } from "next/server";
import { CONTACT_EMAIL, USER_AGENT } from "@/lib/config";

// Bright meteors seen by US government sensors (NASA/JPL CNEOS Fireball API). Asked from our
// server only and cached, as its fair use policy requires.
export const runtime = "nodejs";

export type Fireball = { id: string; date: string; time: string; lat: number; lon: number; energy: number | null; altitude: number | null; speed: number | null };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const start = q.get("start") || "";
  const end = q.get("end") || "";
  if (!DATE.test(start) || !DATE.test(end)) return NextResponse.json({ error: "Invalid dates." }, { status: 400 });
  // JPL asks every caller to leave a contact address; without one we do not call.
  if (!CONTACT_EMAIL) return NextResponse.json({ events: [], disabled: true });
  try {
    const res = await fetch(`https://ssd-api.jpl.nasa.gov/fireball.api?date-min=${start}&date-max=${end}T23:59:59&req-loc=true`, { headers: { "User-Agent": USER_AGENT }, next: { revalidate: 21600 }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(String(res.status));
    const d = (await res.json()) as { fields?: string[]; data?: (string | null)[][] };
    const at = (row: (string | null)[], name: string) => row[d.fields?.indexOf(name) ?? -1] ?? null;
    const num = (v: string | null) => (v === null ? null : Number(v));
    const events: Fireball[] = (d.data || []).flatMap((row) => {
      const when = at(row, "date");
      const lat = num(at(row, "lat")), lon = num(at(row, "lon"));
      if (!when || lat === null || lon === null) return [];
      return [{
        id: `f-${when.replace(/\D/g, "")}`, date: when.slice(0, 10), time: `${when.slice(0, 16)} UTC`,
        lat: at(row, "lat-dir") === "S" ? -lat : lat, lon: at(row, "lon-dir") === "W" ? -lon : lon,
        energy: num(at(row, "impact-e")), altitude: num(at(row, "alt")), speed: num(at(row, "vel")),
      }];
    });
    return NextResponse.json({ events }, { headers: { "Cache-Control": "public, s-maxage=21600" } });
  } catch {
    return NextResponse.json({ error: "JPL did not answer." }, { status: 502 });
  }
}
