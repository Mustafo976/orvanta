import { NextRequest, NextResponse } from "next/server";

// Wikipedia "Portal:Current events" (CC BY-SA 4.0): a day-by-day record of what happened.
export const runtime = "nodejs";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WANTED = /disaster|accident|health|environment|science|technology/i;

const plain = (s: string) =>
  s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->|\{\{[^{}]*\}\}/g, "")
    .replace(/\[https?:\/\/[^\s\]]+(?: \(?([^\]]*?)\)?)?\]/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/\s+/g, " ")
    .trim();

export async function GET(req: NextRequest) {
  const date = new URL(req.url).searchParams.get("date") || "";
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  if (!m || Number(m[1]) < 2000 || !MONTHS[Number(m[2]) - 1]) return NextResponse.json({ error: "Available from 2000." }, { status: 400 });
  const page = `Portal:Current_events/${m[1]}_${MONTHS[Number(m[2]) - 1]}_${Number(m[3])}`;
  try {
    const res = await fetch(`https://en.wikipedia.org/w/api.php?action=parse&page=${page}&prop=wikitext&format=json&formatversion=2`, {
      headers: { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)" }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const text: string = (await res.json()).parse?.wikitext || "";
    const items: { section: string; text: string; url: string | null }[] = [];
    let section = "";
    for (const line of text.split("\n")) {
      const head = /^'''(.+?)(?:'''|$)/.exec(line) || /^;(.+)/.exec(line);
      if (head) { section = plain(head[1]); continue; }
      if (!line.startsWith("*") || !WANTED.test(section)) continue;
      const url = /\[(https?:\/\/[^\s\]]+)/.exec(line)?.[1] ?? null;
      const body = plain(line.replace(/^\*+/, ""));
      // Short bullets are only topic links that head the sentences below them.
      if (body.length > 60) items.push({ section, text: body, url });
    }
    return NextResponse.json({ items, page: `https://en.wikipedia.org/wiki/${page}` });
  } catch {
    return NextResponse.json({ error: "Wikipedia did not answer." }, { status: 502 });
  }
}
