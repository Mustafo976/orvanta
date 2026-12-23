// A research document as one self-contained web page: it opens anywhere and prints to PDF.

export type DocSection =
  | { type: "stats"; title: string; items: [string, string][] }
  | { type: "table"; title: string; head: string[]; rows: string[][] }
  | { type: "text"; title: string; text: string }
  | { type: "chart"; title: string; labels: string[]; series: { name: string; color: string; values: number[] }[]; unit: string };

export type Doc = { lang: string; rtl: boolean; title: string; subtitle: string; author: string; meta: [string, string][]; sections: DocSection[]; footer: string[] };

/** Names, notes and source wording are text, never markup. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function chart(s: Extract<DocSection, { type: "chart" }>) {
  const W = 680, H = 240, L = 40, B = 24, T = 10;
  const all = s.series.flatMap((x) => x.values);
  const min = Math.floor(Math.min(...all) / 5) * 5, max = Math.ceil(Math.max(...all) / 5) * 5 || min + 5;
  const x = (i: number) => L + (i * (W - L - 10)) / Math.max(1, s.labels.length - 1);
  const y = (v: number) => T + (1 - (v - min) / Math.max(1, max - min)) * (H - T - B);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const v = min + (max - min) * k;
    return `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#e3ebe6"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`;
  }).join("");
  const lines = s.series.map((one) => `<polyline fill="none" stroke="${one.color}" stroke-width="2.5" points="${one.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>`).join("");
  const labels = s.labels.map((l, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`).join("");
  const legend = s.series.map((one) => `<span><i style="background:${one.color}"></i>${esc(one.name)}</span>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" direction="ltr" font-size="11" fill="#5d6f66">${grid}${lines}${labels}</svg><p class="legend">${legend} <span>${esc(s.unit)}</span></p>`;
}

function section(s: DocSection) {
  const body = s.type === "stats"
    ? `<div class="stats">${s.items.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>`
    : s.type === "table"
      ? `<table><thead><tr>${s.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${s.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      : s.type === "text" ? `<p class="text">${esc(s.text)}</p>` : chart(s);
  return `<section><h2>${esc(s.title)}</h2>${body}</section>`;
}

export function buildDocument(d: Doc) {
  return `<!doctype html>
<html lang="${esc(d.lang)}" dir="${d.rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef4f0;color:#1c2b24;font:14px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:780px;margin:0 auto;background:#fff;padding:0 0 32px}
header{background:linear-gradient(135deg,#123a2b,#1f6b4a);color:#fff;padding:40px 40px 28px}
header small{letter-spacing:.28em;color:#f0cf6a;font-weight:700}
h1{font-family:Georgia,"Times New Roman",serif;font-size:32px;margin:10px 0 6px;line-height:1.2}
header p{margin:0;opacity:.85}
.meta{display:flex;flex-wrap:wrap;gap:18px;margin-top:20px;font-size:12px}
.meta b{display:block;font-size:14px}
section{padding:22px 40px 0;break-inside:avoid}
h2{font-family:Georgia,serif;font-size:19px;margin:0 0 10px;padding-bottom:6px;border-bottom:2px solid #d9b64a}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.stats div{background:#f4f8f5;border-radius:10px;padding:9px 12px}.stats span{display:block;font-size:11px;color:#5d6f66}.stats b{font-size:17px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:start;padding:6px 8px;border-bottom:1px solid #e3ebe6;vertical-align:top}th{color:#5d6f66;font-weight:600}
svg{width:100%;height:auto}.legend{display:flex;gap:16px;font-size:12px;margin:4px 0 0}.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-inline-end:5px}
.text{white-space:pre-wrap}
footer{margin:28px 40px 0;border-top:1px solid #e3ebe6;padding-top:12px;font-size:11px;color:#5d6f66}
@media print{body{background:#fff}main{max-width:none}header,.stats div{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{margin:12mm}}
@media (max-width:520px){header,section{padding-inline:18px}footer{margin-inline:18px}h1{font-size:25px}}
</style>
</head>
<body><main>
<header><small>ORVANTA</small><h1>${esc(d.title)}</h1><p>${esc(d.subtitle)}</p>
<div class="meta">${[...(d.author ? [["", d.author]] : []), ...d.meta].map(([k, v]) => `<div>${esc(k)}<b>${esc(v)}</b></div>`).join("")}</div></header>
${d.sections.map(section).join("\n")}
<footer>${d.footer.map((l) => `<div>${esc(l)}</div>`).join("")}</footer>
</main></body></html>`;
}
