import { NextResponse } from "next/server";

// Long measurement series about the planet: NOAA Global Monitoring Laboratory and NSIDC Sea Ice Index.
export const runtime = "nodejs";

export type Series = { year: number; value: number }[];
export type Planet = { co2: Series; ch4: Series; ice: Series };

async function text(url: string) {
  const res = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}
/** Comma separated rows without comments; `column` holds the value. */
const rows = (body: string, column: number): Series => body.split("\n")
  .filter((line) => /^\s*\d{4}\s*,/.test(line))
  .map((line) => line.split(","))
  .map((c) => ({ year: Number(c[0]), value: Number(c[column]) }))
  .filter((p) => Number.isFinite(p.value) && p.value > 0);

export async function GET() {
  const [co2, ch4, ice] = await Promise.allSettled([
    text("https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_mlo.csv").then((b) => rows(b, 1)),
    text("https://gml.noaa.gov/webdata/ccgg/trends/ch4/ch4_annmean_gl.csv").then((b) => rows(b, 1)),
    // September is the month of the yearly Arctic minimum: year, month, source, region, extent.
    text("https://noaadata.apps.nsidc.org/NOAA/G02135/north/monthly/data/N_09_extent_v4.0.csv").then((b) => rows(b, 4)),
  ]);
  const value = (r: PromiseSettledResult<Series>) => (r.status === "fulfilled" ? r.value : []);
  const body: Planet = { co2: value(co2), ch4: value(ch4), ice: value(ice) };
  const complete = body.co2.length && body.ch4.length && body.ice.length;
  return NextResponse.json(body, { headers: { "Cache-Control": complete ? "public, s-maxage=86400" : "no-store" } });
}
