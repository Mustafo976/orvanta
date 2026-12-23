import { NextRequest, NextResponse } from "next/server";
import { fetchModisNdvi } from "@/lib/data/ndvi";

export const runtime = "nodejs";
export const maxDuration = 60;

function isValidLatLon(lat: number, lon: number) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -60 && lat <= 80 && lon >= -180 && lon <= 180;
}

function isValidDate(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + "T00:00:00Z").getTime());
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  if (!isValidLatLon(lat, lon)) {
    return NextResponse.json({ error: "Invalid coordinates. Latitude must be between -60 and 80, longitude between -180 and 180." }, { status: 400 });
  }
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return NextResponse.json({ error: "Invalid dates. Use YYYY-MM-DD format." }, { status: 400 });
  }
  if (new Date(startDate) >= new Date(endDate)) {
    return NextResponse.json({ error: "startDate must be before endDate." }, { status: 400 });
  }
  // Limit range to avoid huge requests (max ~5 years)
  const diffDays = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000;
  if (diffDays > 2000) {
    return NextResponse.json({ error: "Date range too large. Please select a range of 5 years or less." }, { status: 400 });
  }

  try {
    const result = await fetchModisNdvi({ lat, lon, startDate, endDate });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Could not retrieve NDVI data. ${message}` }, { status: 502 });
  }
}
