import { execSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dirs = execSync("npm ls --omit=dev --all --parseable", { encoding: "utf8" }).trim().split("\n").slice(1);
const seen = new Map();
for (const dir of dirs) {
  let p; try { p = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")); } catch { continue; }
  const files = readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f));
  const text = files.map((f) => { try { return readFileSync(join(dir, f), "utf8").trim(); } catch { return ""; } }).join("\n\n");
  seen.set(`${p.name}@${p.version}`, { licence: typeof p.license === "string" ? p.license : "see text", author: p.author?.name ?? p.author ?? "", text });
}
const out = [...seen].sort(([a], [b]) => a.localeCompare(b)).map(([name, v]) =>
  `${"=".repeat(72)}\n${name}\nLicence: ${v.licence}${v.author ? `\nAuthor: ${v.author}` : ""}\n\n${v.text || "(The package ships no licence file; see its repository.)"}`);
writeFileSync("public/third-party-licenses.txt", `Third-party software used by ORVANTA (${seen.size} packages).\n\n${out.join("\n\n")}\n`);
console.log(seen.size, "packages", [...new Set([...seen.values()].map((v) => v.licence))].join(", "));
console.log("no text:", [...seen].filter(([, v]) => !v.text).map(([n]) => n).join(" "));
