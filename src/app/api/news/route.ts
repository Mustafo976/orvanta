import { NextRequest, NextResponse } from "next/server";
import { NEWS_ENABLED } from "@/lib/config";
import { matchesNews, newsUrl, parseNews, NEWS_TOPICS, type Article, type NewsTopic } from "@/lib/news";
import { wikipediaDay } from "@/lib/wikiday";

export const runtime = "nodejs";

/** The same topic from Wikipedia's record of the last seven days. */
async function fromWikipedia(topic: NewsTopic, place: string): Promise<Article[]> {
  const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const days = await Promise.allSettled(dates.map(wikipediaDay));
  if (days.every((d) => d.status === "rejected")) throw new Error("Wikipedia did not answer.");
  return days.flatMap((day, i) => day.status !== "fulfilled" ? [] : day.value.items
    .filter((item) => matchesNews(topic, place, item.text))
    .map((item) => {
      const url = item.url ?? day.value.page;
      return { title: item.text, url, domain: new URL(url).hostname.replace(/^www\./, ""), date: dates[i], language: "English" };
    }));
}

export async function GET(req: NextRequest) {
  if (!NEWS_ENABLED) return NextResponse.json({ error: "Switched off." }, { status: 404 });
  const q = new URL(req.url).searchParams;
  const topic = q.get("topic") as NewsTopic;
  if (!Object.hasOwn(NEWS_TOPICS, topic)) return NextResponse.json({ error: "Unknown topic." }, { status: 400 });
  const place = (q.get("place") || "").slice(0, 60);
  try {
    // Not cached by fetch: GDELT can answer "too many requests" as ordinary text.
    const res = await fetch(newsUrl(topic, place, q.get("lang") || "en"), { cache: "no-store", signal: AbortSignal.timeout(9000) });
    const articles = parseNews(await res.text());
    // The CDN keeps a good answer and goes on serving it while it asks again.
    return NextResponse.json({ articles, source: "gdelt" }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400" } });
  } catch {
    try {
      return NextResponse.json({ articles: await fromWikipedia(topic, place), source: "wikipedia" }, { headers: { "Cache-Control": "public, s-maxage=300" } });
    } catch {
      return NextResponse.json({ error: "News source is busy." }, { status: 503 });
    }
  }
}
