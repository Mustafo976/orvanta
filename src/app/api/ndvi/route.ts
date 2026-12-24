import { NextRequest, NextResponse } from "next/server";
import { fetchModisNdvi } from "@/lib/data/ndvi";

export const runtime = "nodejs";
export const maxDuration = 300;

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
  if (diffDays > 366) {
    return NextResponse.json({ error: "Date range too large. Please select one year or less." }, { status: 400 });
  }

  try {
    const result = await fetchModisNdvi({ lat, lon, startDate, endDate });
    // A series with gaps must not be remembered as if it were complete.
    return NextResponse.json(result, {
      headers: { "Cache-Control": result.incomplete ? "no-store" : "public, s-maxage=604800, stale-while-revalidate=2592000" },
    });
  } catch {
    return NextResponse.json({ error: "The vegetation service did not answer. This is a technical failure, not a lack of vegetation. Please try again." }, { status: 502 });
  }
}
