import { NextRequest, NextResponse } from "next/server";
import { isLocale } from "@/lib/i18n/config";

// Names of countries, capitals and very large cities in the visitor's language, from Wikidata (CC0).
export const runtime = "nodejs";
export const maxDuration = 60;

export type Label = { name: string; lat: number; lon: number; pop: number; type: "country" | "city" };

export async function GET(req: NextRequest) {
  const lang = new URL(req.url).searchParams.get("lang") || "en";
  if (!isLocale(lang)) return NextResponse.json({ error: "Unknown language." }, { status: 400 });
  const code = lang === "zh" ? "zh-hans,zh" : lang;
  // Current countries are those with an ISO code; historical states have none.
  const query = `SELECT ?type ?coord ?cLabel ?pop ?iso WHERE {
    { ?c wdt:P297 ?iso ; wdt:P625 ?coord ; wdt:P1082 ?pop . BIND("country" AS ?type) }
    UNION { ?s wdt:P297 ?code ; wdt:P36 ?c . ?c wdt:P625 ?coord ; wdt:P1082 ?pop . BIND("city" AS ?type) }
    UNION { ?c wdt:P31 wd:Q1549591 ; wdt:P1082 ?pop ; wdt:P625 ?coord . FILTER(?pop > 1000000) FILTER NOT EXISTS { ?c wdt:P576 ?gone } BIND("city" AS ?type) }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${code},en". }
  }`;
  try {
    const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)", Accept: "application/sparql-results+json" },
      next: { revalidate: 604800 }, signal: AbortSignal.timeout(50000),
    });
    if (!res.ok) throw new Error(String(res.status));
    type Row = { iso?: { value: string }; type: { value: string }; coord: { value: string }; cLabel: { value: string }; pop: { value: string } };
    const best = new Map<string, Label>();
    const regions = new Intl.DisplayNames([lang], { type: "region" });
    for (const r of (await res.json()).results.bindings as Row[]) {
      const point = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord.value);
      if (!point || /^Q\d+$/.test(r.cLabel.value)) continue;
      // The short everyday country name, not the formal one.
      const short = r.iso ? regions.of(r.iso.value) : undefined;
      const label: Label = { name: short && short !== r.iso!.value ? short : r.cLabel.value, lon: +point[1], lat: +point[2], pop: Number(r.pop.value), type: r.type.value as Label["type"] };
      const key = `${label.type}|${label.name}`;
      if (!best.has(key) || best.get(key)!.pop < label.pop) best.set(key, label);
    }
    const labels = [...best.values()].sort((a, b) => b.pop - a.pop);
    return NextResponse.json({ labels }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" } });
  } catch {
    return NextResponse.json({ error: "Place names unavailable." }, { status: 502 });
  }
}
