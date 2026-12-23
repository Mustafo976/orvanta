// Headlines from the GDELT Project (https://www.gdeltproject.org/). We show title,
// publisher and link only; the articles belong to their publishers.
// repeatN: keeps only articles that use the word several times, which drops passing mentions.
export const NEWS_TOPICS = {
  explosion: 'repeat3:"explosion"',
  power: '("power outage" OR "power cut" OR "electricity outage") repeat2:"power"',
  gas: '("gas shortage" OR "gas supply" OR "gas outage") repeat2:"gas"',
  water: '("water outage" OR "water shortage" OR "water supply") repeat2:"water"',
  heat: 'repeat3:"heatwave"',
  cold: '(repeat3:"snowstorm" OR repeat3:"cold")',
  flood: '(repeat4:"flood" OR repeat3:"tsunami")',
  quake: '(repeat3:"earthquake" OR repeat3:"volcano")',
  fire: 'repeat3:"wildfire"',
} as const;

const LANGUAGES: Record<string, string> = { ru: "russian", uz: "uzbek", zh: "chinese", es: "spanish", ar: "arabic", fr: "french", pt: "portuguese", hi: "hindi", vi: "vietnamese" };
export type NewsTopic = keyof typeof NEWS_TOPICS;
export type Article = { title: string; url: string; domain: string; date: string; language: string };

export function newsUrl(topic: NewsTopic, place: string, locale = "en") {
  const clean = place.replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 60);
  // Headlines in the visitor's language, plus English.
  const own = LANGUAGES[locale];
  const languages = own ? `(sourcelang:${own} OR sourcelang:english)` : "sourcelang:english";
  const query = `${NEWS_TOPICS[topic]}${clean ? ` "${clean}"` : ""} ${languages}`;
  return `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(query)}&mode=artlist&format=json&maxrecords=30&timespan=1w&sort=datedesc`;
}

/** GDELT answers errors as plain text, so anything that is not JSON is a failure. */
export function parseNews(text: string): Article[] {
  const data = JSON.parse(text || "{}") as { articles?: { title: string; url: string; domain: string; seendate: string; language: string }[] };
  const seen = new Set<string>();
  return (data.articles || [])
    .filter((a) => /^https?:\/\//.test(a.url) && !seen.has(a.title) && seen.add(a.title))
    .map((a) => ({ title: a.title, url: a.url, domain: a.domain, language: a.language, date: a.seendate.replace(/^(\d{4})(\d\d)(\d\d).*/, "$1-$2-$3") }));
}
