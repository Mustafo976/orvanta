import { NextRequest, NextResponse } from "next/server";
import { NEWS_ENABLED } from "@/lib/config";

import { wikipediaDay } from "@/lib/wikiday";

// What Wikipedia recorded on one day.
export const runtime = "nodejs";

const WANTED = /disaster|accident|health|environment|science|technology/i;

export async function GET(req: NextRequest) {
  if (!NEWS_ENABLED) return NextResponse.json({ error: "Switched off." }, { status: 404 });
  const date = new URL(req.url).searchParams.get("date") || "";
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  if (!m || Number(m[1]) < 2000 || Number(m[2]) < 1 || Number(m[2]) > 12) return NextResponse.json({ error: "Available from 2000." }, { status: 400 });
  try {
    const day = await wikipediaDay(date);
    return NextResponse.json({ items: day.items.filter((i) => WANTED.test(i.section)), page: day.page });
  } catch {
    return NextResponse.json({ error: "Wikipedia did not answer." }, { status: 502 });
  }
}
