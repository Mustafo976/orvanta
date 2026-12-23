import { NextRequest, NextResponse } from "next/server";

// Approximate (city-level) position from the hosting edge network's geo headers.
// Used only when the browser cannot or may not provide a precise position.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const h = req.headers;
  const lat = parseFloat(h.get("x-vercel-ip-latitude") || "");
  const lon = parseFloat(h.get("x-vercel-ip-longitude") || "");
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return NextResponse.json({ found: false }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ found: true, lat, lon }, { headers: { "Cache-Control": "no-store" } });
}
