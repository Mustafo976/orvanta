import { NextRequest, NextResponse } from "next/server";
import { newsUrl, parseNews, NEWS_TOPICS, type NewsTopic } from "@/lib/news";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const topic = q.get("topic") as NewsTopic;
  if (!(topic in NEWS_TOPICS)) return NextResponse.json({ error: "Unknown topic." }, { status: 400 });
  try {
    const res = await fetch(newsUrl(topic, q.get("place") || "", q.get("lang") || "en"), { next: { revalidate: 900 }, signal: AbortSignal.timeout(20000) });
    const articles = parseNews(await res.text());
    return NextResponse.json({ articles }, { headers: { "Cache-Control": "public, s-maxage=900" } });
  } catch {
    return NextResponse.json({ error: "News source is busy." }, { status: 503 });
  }
}
