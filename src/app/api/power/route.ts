import { NextRequest, NextResponse } from "next/server";
import { fetchPowerClimate } from "@/lib/data/ndvi";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return NextResponse.json({ error: "Invalid dates." }, { status: 400 });
  }
  try {
    const result = await fetchPowerClimate({ lat, lon, startDate, endDate });
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Could not retrieve climate data. ${message}` }, { status: 502 });
  }
}
