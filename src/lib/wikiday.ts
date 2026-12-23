// Wikipedia "Portal:Current events" (CC BY-SA 4.0): a day-by-day record of what happened.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const plain = (s: string) =>
  s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->|\{\{[^{}]*\}\}/g, "")
    .replace(/\[https?:\/\/[^\s\]]+(?: \(?([^\]]*?)\)?)?\]/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/\s+/g, " ")
    .trim();

export type Item = { section: string; text: string; url: string | null };

/** All entries of one day (yyyy-mm-dd), with the address of the Wikipedia page. */
export async function wikipediaDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const page = `Portal:Current_events/${y}_${MONTHS[m - 1]}_${d}`;
  const res = await fetch(`https://en.wikipedia.org/w/api.php?action=parse&page=${page}&prop=wikitext&format=json&formatversion=2`, {
    headers: { "User-Agent": "ORVANTA/1.0 (https://orvanta-blush.vercel.app)" }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(String(res.status));
  const text: string = (await res.json()).parse?.wikitext || "";
  const items: Item[] = [];
  let section = "";
  for (const line of text.split("\n")) {
    const head = /^'''(.+?)(?:'''|$)/.exec(line) || /^;(.+)/.exec(line);
    if (head) { section = plain(head[1]); continue; }
    if (!line.startsWith("*")) continue;
    const url = /\[(https?:\/\/[^\s\]]+)/.exec(line)?.[1] ?? null;
    const body = plain(line.replace(/^\*+/, ""));
    // Short bullets are only topic links that head the sentences below them.
    if (body.length > 60) items.push({ section, text: body, url });
  }
  return { items, page: `https://en.wikipedia.org/wiki/${page}` };
}
