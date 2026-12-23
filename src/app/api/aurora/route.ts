import { NextResponse } from "next/server";

// NOAA SWPC OVATION model: chance of seeing aurora in the next hour, on a 1° grid.
export const runtime = "nodejs";

export type Aurora = { time: string; points: [number, number, number][] };

export async function GET() {
  try {
    const res = await fetch("https://services.swpc.noaa.gov/json/ovation_aurora_latest.json", { cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(String(res.status));
    const d = (await res.json()) as { "Forecast Time": string; coordinates: [number, number, number][] };
    const body: Aurora = { time: d["Forecast Time"], points: d.coordinates.filter((c) => c[2] >= 5) };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=900" } });
  } catch {
    return NextResponse.json({ error: "Aurora forecast unavailable." }, { status: 502 });
  }
}
