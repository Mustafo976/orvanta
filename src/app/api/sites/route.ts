import { NextRequest, NextResponse } from "next/server";
import { isLocale } from "@/lib/i18n/config";

// Research collections from Wikidata (CC0). Only well documented objects, to keep the map readable.
export const runtime = "nodejs";

export type Site = { name: string; lat: number; lon: number };

const TYPES: Record<string, { item: string; links: number }> = {
  volcanoes: { item: "Q8072", links: 14 },
  nuclear: { item: "Q134447", links: 8 },
  observatories: { item: "Q62832", links: 12 },
  dams: { item: "Q12323", links: 10 },
  glaciers: { item: "Q35666", links: 14 },
};

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const type = q.get("type") || "";
  const lang = q.get("lang") || "en";
  if (!Object.hasOwn(TYPES, type) || !isLocale(lang)) return NextResponse.json({ error: "Unknown collection." }, { status: 400 });
  const { item, links } = TYPES[type];
  const query = `SELECT ?c ?cLabel ?coord WHERE {
    ?c wdt:P31/wdt:P279? wd:${item} ; wdt:P625 ?coord ; wikibase:sitelinks ?n . FILTER(?n >= ${links})
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en" . }
  } LIMIT 500`;
  try {
    const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)" }, next: { revalidate: 604800 }, signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { results: { bindings: { c: { value: string }; cLabel: { value: string }; coord: { value: string } }[] } };
    const seen = new Map<string, Site>();
    for (const r of data.results.bindings) {
      const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord.value);
      // An item without a name in either language comes back as its code.
      if (m && !/^Q\d+$/.test(r.cLabel.value)) seen.set(r.c.value, { name: r.cLabel.value, lon: Number(m[1]), lat: Number(m[2]) });
    }
    return NextResponse.json({ sites: [...seen.values()] }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Wikidata did not answer." }, { status: 502 });
  }
}
