// Event feeds are written in English. This turns their fixed wording and country names into the
// visitor's language. Proper names of towns, volcanoes and storms stay as the source wrote them.
type T = (key: string, vars?: Record<string, string | number>) => string;

const ALIASES: Record<string, string> = {
  "russia": "RU", "russian federation": "RU", "usa": "US", "united states of america": "US", "turkey": "TR", "türkiye": "TR", "iran": "IR", "syria": "SY",
  "viet nam": "VN", "vietnam": "VN", "laos": "LA", "lao pdr": "LA", "burma": "MM", "myanmar": "MM", "south korea": "KR", "republic of korea": "KR", "north korea": "KP",
  "bolivia": "BO", "venezuela": "VE", "tanzania": "TZ", "czech republic": "CZ", "congo": "CG", "democratic republic of the congo": "CD", "ivory coast": "CI",
  "bosnia and herzegovina": "BA", "timor leste": "TL", "east timor": "TL", "fiji islands": "FJ", "solomon islands": "SB", "the philippines": "PH", "united kingdom": "GB", "trinidad and tobago": "TT", "papua new guinea": "PG", "uk": "GB", "macedonia": "MK", "moldova": "MD", "brunei": "BN", "cape verde": "CV",
};

let english: Map<string, string> | null = null;
function codeOf(name: string): string | null {
  if (!english) {
    english = new Map(Object.entries(ALIASES));
    const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
    for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const n = names.of(code);
      if (n && !english.has(n.toLowerCase())) english.set(n.toLowerCase(), code);
    }
  }
  return english.get(name.trim().toLowerCase()) ?? null;
}

function country(name: string, locale: string) {
  const code = codeOf(name);
  if (!code) return name.trim();
  try { return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? name.trim(); } catch { return name.trim(); }
}
const places = (list: string, locale: string) => list.split(/\s*,\s*/).filter(Boolean).map((p) => country(p, locale)).join(", ");
const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s\-(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

const POINTS: Record<string, string[]> = {
  N: ["n"], E: ["e"], S: ["s"], W: ["w"], NE: ["ne"], SE: ["se"], SW: ["sw"], NW: ["nw"],
  NNE: ["n", "ne"], ENE: ["e", "ne"], ESE: ["e", "se"], SSE: ["s", "se"], SSW: ["s", "sw"], WSW: ["w", "sw"], WNW: ["w", "nw"], NNW: ["n", "nw"],
};
const WORDS: Record<string, string> = { north: "n", south: "s", east: "e", west: "w", northeast: "ne", northwest: "nw", southeast: "se", southwest: "sw" };

/** USGS wording such as "99 km E of La Tirana, Chile" or "south of the Fiji Islands". */
export function localizePlace(text: string, locale: string, t: T): string {
  let m = /^(\d+) ?km ([NSEW]{1,3}) of (.+)$/.exec(text);
  if (m && POINTS[m[2]]) return t("y.fromPlace", { km: m[1], dir: POINTS[m[2]].map((d) => t(`y.dir_${d}`)).join("–"), place: places(m[3], locale) });
  m = /^(north|south|east|west|northeast|northwest|southeast|southwest) of (?:the )?(.+)$/i.exec(text);
  if (m) return t("y.sideOf", { dir: t(`y.dir_${WORDS[m[1].toLowerCase()]}`), place: places(m[2], locale) });
  m = /^(?:near|off) (?:the )?(?:(north|south|east|west) )?coast of (.+)$/i.exec(text);
  if (m) return t("y.coastOf", { place: places(m[2], locale) });
  m = /^(.+) region$/i.exec(text);
  if (m) return t("y.region", { place: places(m[1], locale) });
  return places(text, locale);
}

const KIND_WORDS: [RegExp, string][] = [
  [/forest fires?|wild ?fires?|prescribed fire|\bfire\b/i, "app.fire"], [/drought/i, "x.drought"], [/flood(?:ing|s)?/i, "app.flood"],
  [/earthquake/i, "app.quake"], [/tropical cyclone|typhoon|hurricane|cyclone/i, "y.cyclone"], [/tropical storm|severe storms?/i, "app.storm"],
  [/eruption|volcano(?:es)?/i, "app.volcano"], [/iceberg/i, "y.iceberg"], [/sea and lake ice|snow/i, "app.ice"], [/landslide/i, "y.landslide"],
  [/dust (?:and haze|storm)|dust/i, "y.dust"], [/tsunami/i, "x.tsunami"],
];

export function localizeTitle(e: { kind: string; title: string }, locale: string, t: T): string {
  if (locale === "en") return e.title;
  if (e.kind === "quake" || e.kind === "tsunami") {
    const m = /^([A-Z][A-Z .'\-]+):\s+(.+)$/.exec(e.title); // NOAA NCEI: "IRAN:  HENGAM ISLAND"
    if (m) return `${country(titleCase(m[1]), locale)}: ${titleCase(m[2]).replace(/,(?=\S)/g, ", ")}`;
    return localizePlace(e.title, locale, t);
  }
  if (e.kind === "blast") {
    const cut = e.title.lastIndexOf(" - ");
    return cut < 0 ? localizePlace(e.title, locale, t) : `${e.title.slice(0, cut)} - ${localizePlace(e.title.slice(cut + 3), locale, t)}`;
  }
  for (const [word, key] of KIND_WORDS) {
    const found = word.exec(e.title);
    if (!found) continue;
    const rest = (e.title.slice(0, found.index) + " " + e.title.slice(found.index + found[0].length))
      .replace(/\b(in|of)\b/gi, " ").replace(/\s+/g, " ").replace(/^[\s,\-–]+|[\s,\-–]+$/g, "").replace(/\s+,/g, ",");
    return rest ? `${t(key)}: ${places(rest, locale)}` : t(key);
  }
  return places(e.title, locale);
}

const BLASTS: Record<string, string> = {
  "quarry blast": "y.quarry", "mining explosion": "y.mine", "explosion": "x.blast", "nuclear explosion": "y.nuclear", "chemical explosion": "y.chemical",
  "industrial explosion": "y.industrial", "accidental explosion": "y.accident", "mine collapse": "y.collapse",
};

export function localizeDetail(detail: string | undefined, locale: string, t: T): string {
  if (!detail || locale === "en") return detail ?? "";
  return detail.split(" · ").map((part) => {
    const alert = /^(Green|Orange|Red) alert$/.exec(part);
    if (alert) return t(`y.alert${alert[1]}`);
    if (BLASTS[part]) return t(BLASTS[part]);
    for (const [word, key] of KIND_WORDS) if (word.test(part) && part.replace(word, "").trim().length < 3) return t(key);
    return part;
  }).join(" · ");
}
