"use client";

import { useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { climate } from "@/lib/climate";
import { buildDocument, type DocSection } from "@/lib/dossier";
import { distanceKm, downloadFile, readJournal, watchJournal, type Finding } from "@/lib/journal";
import { formatDegrees, type PointWeather } from "@/lib/weather";
import { climateRows, period } from "./passport";
import type { Shown } from "./MapView";

const none: Finding[] = [];

/** Puts the chosen parts of a study together into one handsome document. */
export function DocumentPanel({ lat, lon, date, place, weather, events }: { lat: number; lon: number; date: string; place: string; weather: PointWeather | null; events: Shown[] }) {
  const { t, locale, formatDate } = useI18n();
  const findings = useSyncExternalStore(watchJournal, readJournal, () => none);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [notes, setNotes] = useState("");
  const [parts, setParts] = useState({ weather: true, events: true, climate: true, findings: true });
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);

  const build = async () => {
    const sections: DocSection[] = [];
    if (parts.weather && weather) {
      const items: [string, string][] = [[t("app.temperature"), formatDegrees(weather.temp)]];
      if (weather.max != null) items.push([t("app.max"), formatDegrees(weather.max)]);
      if (weather.min != null) items.push([t("app.min"), formatDegrees(weather.min)]);
      if (weather.humidity != null) items.push([t("app.humidity"), `${weather.humidity}%`]);
      if (weather.wind != null) items.push([t("app.wind"), `${Math.round(weather.wind)} km/h`]);
      if (weather.precip != null) items.push([t("app.precip"), `${weather.precip} mm`]);
      if (weather.aqi != null) items.push(["US AQI", String(weather.aqi)]);
      sections.push({ type: "stats", title: t("r.sWeather"), items });
    }
    if (parts.climate) {
      try {
        const { then, now, spans } = await climate(lat, lon);
        sections.push({ type: "table", title: t("r.sClimate"), head: ["", period(spans[0]), period(spans[1]), "Δ"], rows: climateRows(t, then, now) });
        sections.push({
          type: "chart", title: t("r.monthly"), unit: "°C",
          labels: then.months.map((_, i) => formatDate(new Date(Date.UTC(2001, i, 15)), { month: "short", timeZone: "UTC" })),
          series: [{ name: period(spans[0]), color: "#5b8fd6", values: then.months }, { name: period(spans[1]), color: "#e0662b", values: now.months }],
        });
        setMissing(false);
      } catch { setMissing(true); }
    }
    if (parts.events) {
      const rows = events
        .map((e) => ({ e, km: distanceKm(lat, lon, e.lat, e.lon) }))
        .filter((x) => x.km <= 1500)
        .sort((a, b) => a.km - b.km)
        .slice(0, 40)
        .map(({ e, km }) => [e.date ?? "", e.heading, e.info, `${Math.round(km)} km`]);
      if (rows.length) sections.push({ type: "table", title: `${t("r.sEvents")} (1500 km)`, head: [t("y.date"), t("y.name"), t("d.facts"), t("d.distance")], rows });
    }
    if (parts.findings && findings.length) {
      sections.push({
        type: "table", title: t("r.sFindings"), head: [t("y.name"), t("y.place"), t("y.coords"), t("y.date"), t("y.note")],
        rows: findings.map((f) => [f.name, f.place, `${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}`, f.date, f.note]),
      });
    }
    if (notes.trim()) sections.push({ type: "text", title: t("r.conclusions"), text: notes.trim() });
    return buildDocument({
      lang: locale, rtl: locale === "ar", title: title.trim() || `${t("r.document")}: ${place}`, subtitle: place, author: author.trim(),
      meta: [[t("y.coords"), `${lat.toFixed(4)}, ${lon.toFixed(4)}`], [t("y.date"), date], [t("r.generated"), new Date().toISOString().slice(0, 10)]],
      sections,
      footer: [`${t("common.source")}: Open-Meteo (CC BY 4.0), ERA5, NASA EONET, USGS, GDACS, NOAA, NASA/JPL`, t("d.general"), t("x.emergency"), window.location.href],
    });
  };

  const run = async (how: "open" | "save") => {
    // The tab has to be opened while the press is still being handled, or the browser blocks it.
    const tab = how === "open" ? window.open("", "_blank") : null;
    setBusy(true);
    const html = await build();
    setBusy(false);
    if (tab) {
      tab.location.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    } else {
      downloadFile(`orvanta-research-${date}.html`, html, "text/html;charset=utf-8");
    }
  };

  return (
    <form className="ov-form" onSubmit={(e) => { e.preventDefault(); void run("open"); }}>
      <p className="ov-muted" dir="auto">{place} · {date}</p>
      <input value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder={t("r.docTitle")} aria-label={t("r.docTitle")} />
      <input value={author} maxLength={80} onChange={(e) => setAuthor(e.target.value)} placeholder={t("r.author")} aria-label={t("r.author")} />
      <textarea value={notes} maxLength={6000} rows={4} onChange={(e) => setNotes(e.target.value)} placeholder={t("r.conclusions")} aria-label={t("r.conclusions")} />
      <h3>{t("r.sections")}</h3>
      {([["weather", "r.sWeather"], ["climate", "r.sClimate"], ["events", "r.sEvents"], ["findings", "r.sFindings"]] as const).map(([id, key]) => (
        <label key={id} className="ov-check">
          <input type="checkbox" checked={parts[id]} onChange={() => setParts((v) => ({ ...v, [id]: !v[id] }))} />
          {t(key)}{id === "findings" ? ` (${findings.length})` : ""}
        </label>
      ))}
      <button type="submit" disabled={busy}>{busy ? t("common.loading") : `📄 ${t("r.open")}`}</button>
      <button type="button" disabled={busy} onClick={() => void run("save")}>⬇ {t("r.download")}</button>
      {missing && <p className="ov-error">{t("app.someFailed")}</p>}
      <p className="ov-source">{t("r.docHint")}</p>
    </form>
  );
}
