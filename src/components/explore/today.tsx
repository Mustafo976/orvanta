"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { moon } from "@/lib/astro";
import { distanceKm } from "@/lib/journal";
import { clock, placeOffset, sunCross, upcomingSky } from "@/lib/sky";
import { fetchPointWeather, formatDegrees, todayISO, type PointWeather } from "@/lib/weather";
import { useLoad } from "./more-panels";

/** Plain advice drawn from the day's figures. */
function advice(w: PointWeather): [string, string][] {
  const out: [string, string][] = [];
  const hot = w.max ?? w.temp, cold = w.min ?? w.temp;
  if (hot !== null && hot !== undefined && hot >= 32) out.push(["🥵", "h.tip.hot"]);
  if (cold !== null && cold !== undefined && cold <= -10) out.push(["🥶", "h.tip.frost"]);
  else if (cold !== null && cold !== undefined && cold <= 3) out.push(["🧥", "h.tip.cold"]);
  if ((w.uv ?? 0) >= 6) out.push(["🧴", "h.tip.uv"]);
  if ((w.precip ?? 0) > 0 || (w.days?.[0]?.precip ?? 0) >= 1) out.push(["☂️", "h.tip.rain"]);
  if ((w.wind ?? 0) >= 40) out.push(["💨", "h.tip.wind"]);
  if ((w.aqi ?? 0) > 100) out.push(["😷", "h.tip.air"]);
  if (!out.length) out.push(["✅", "h.tip.fine"]);
  return out;
}

const zone = (seconds: number) => `UTC${seconds >= 0 ? "+" : "−"}${Math.abs(seconds) / 3600}`;

export function TodayPanel({ lat, lon, place, country }: { lat: number; lon: number; place: string; country: string | null }) {
  const { t, formatDate } = useI18n();
  const today = todayISO();
  const { data: w, loading, error } = useLoad<PointWeather>(`today|${lat.toFixed(2)}|${lon.toFixed(2)}`, (s) => fetchPointWeather(lat, lon, today, s));
  const guess = placeOffset(country, lon, today);
  const offset = w?.offset ?? guess.seconds;
  const exact = w?.offset !== undefined || guess.exact;
  const sun = sunCross(today, lat, lon, -0.833);
  const dawn = sunCross(today, lat, lon, -6);
  const gold = sunCross(today, lat, lon, 6);
  const tonight = moon(new Date());
  const day = (d: string) => formatDate(new Date(`${d}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const rows: [string, string, string][] = [
    ["🌅", "h.sunrise", sun ? clock(sun[0], offset) : "—"],
    ["🌇", "h.sunset", sun ? clock(sun[1], offset) : "—"],
    ["🌘", "h.dawn", dawn ? `${clock(dawn[0], offset)} · ${clock(dawn[1], offset)}` : "—"],
    ["📷", "h.golden", sun && gold ? `${clock(sun[0], offset)}–${clock(gold[0], offset)} · ${clock(gold[1], offset)}–${clock(sun[1], offset)}` : "—"],
  ];
  return (
    <>
      <p className="ov-muted" dir="auto">{place}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{t("app.someFailed")}</p>}
      {w && (
        <>
          <div className="ov-stats">
            <div className="ov-stat"><span>{t("app.temperature")}</span><b dir="ltr">{formatDegrees(w.temp)}</b></div>
            <div className="ov-stat"><span>{t("h.range")}</span><b dir="ltr">{formatDegrees(w.min)} … {formatDegrees(w.max)}</b></div>
            {w.uv != null && <div className="ov-stat"><span>{t("h.uv")}</span><b dir="ltr">{Math.round(w.uv)}</b></div>}
            {w.aqi != null && <div className="ov-stat"><span>US AQI</span><b dir="ltr">{w.aqi}</b></div>}
          </div>
          <ul className="ov-tips">{advice(w).map(([icon, key]) => <li key={key}><i>{icon}</i>{t(key)}</li>)}</ul>
          {w.provider && <p className="ov-source">{t("common.source")}: {w.provider}</p>}
        </>
      )}

      <h3>{t("h.sun")} <small dir="ltr">({exact ? "" : "≈ "}{zone(offset)})</small></h3>
      <table className="ov-compare">
        <tbody>{rows.map(([icon, key, value]) => <tr key={key}><th>{icon} {t(key)}</th><td dir="ltr">{value}</td></tr>)}</tbody>
      </table>
      <p>{tonight.icon} {t("r.moon")}: <bdi dir="ltr">{tonight.lit}%</bdi></p>

      <h3>{t("h.calendar")}</h3>
      <ul className="ov-news">
        {upcomingSky(today).map((e) => (
          <li key={e.date + (e.name ?? "")}>
            <b>{e.eclipse ? (e.eclipse[0] === "solar" ? "🌞 " : "🌕 ") + t(`h.ecl.${e.eclipse[0]}.${e.eclipse[1]}`) : <>🌠 <bdi>{e.name}</bdi></>}</b>
            <small>{day(e.date)} · {e.days === 0 ? t("h.today") : t("h.inDays", { n: e.days })}{e.rate ? ` · ${t("h.rate", { n: e.rate })}` : ""}</small>
          </li>
        ))}
      </ul>
      <p className="ov-source">{t("h.skyNote")} NASA · IMO.</p>
    </>
  );
}

type Hit = { name: string; lat: number; lon: number };

/** The chosen place beside any other one. */
export function ComparePanel({ lat, lon, place }: { lat: number; lon: number; place: string }) {
  const { t, locale, formatNumber } = useI18n();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [other, setOther] = useState<Hit | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayISO();
  const a = useLoad<PointWeather>(`cmp|${lat.toFixed(2)}|${lon.toFixed(2)}`, (s) => fetchPointWeather(lat, lon, today, s));
  const b = useLoad<PointWeather | null>(`cmp2|${other?.lat.toFixed(2)}|${other?.lon.toFixed(2)}`, async (s) => (other ? fetchPointWeather(other.lat, other.lon, today, s) : null));

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    const found = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}&lang=${locale}`).then((r) => r.json()).catch(() => ({}));
    setHits(found.results?.slice(0, 5) ?? []);
    setBusy(false);
  };

  const sunlight = (la: number, lo: number) => {
    const s = sunCross(today, la, lo, -0.833);
    if (!s) return "—";
    const minutes = Math.round((s[1].getTime() - s[0].getTime()) / 60000);
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  };
  const rows = (w: PointWeather | null, la: number, lo: number) => [
    formatDegrees(w?.temp), `${formatDegrees(w?.min)} … ${formatDegrees(w?.max)}`, w?.humidity != null ? `${w.humidity}%` : "—",
    w?.wind != null ? `${Math.round(w.wind)} km/h` : "—", w?.aqi != null ? String(w.aqi) : "—", sunlight(la, lo),
  ];
  const labels = [t("app.temperature"), t("h.range"), t("app.humidity"), t("app.wind"), "US AQI", t("r.hours")];
  const left = rows(a.data, lat, lon);
  const right = other ? rows(b.data, other.lat, other.lon) : null;

  return (
    <>
      <form className="ov-form" onSubmit={search}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("h.second")} aria-label={t("h.second")} />
        <button type="submit" disabled={busy}>{busy ? t("common.loading") : `🔍 ${t("h.find")}`}</button>
      </form>
      <ul className="ov-news">
        {hits.map((h) => <li key={`${h.lat},${h.lon}`}><button className="ov-hit" dir="auto" onClick={() => { setOther(h); setHits([]); }}>{h.name}</button></li>)}
      </ul>
      <table className="ov-compare">
        <thead><tr><th /><th dir="auto">{place.split(",")[0]}</th>{other && <th dir="auto">{other.name.split(",")[0]}</th>}</tr></thead>
        <tbody>{labels.map((label, i) => <tr key={label}><th>{label}</th><td dir="ltr">{left[i]}</td>{right && <td dir="ltr">{right[i]}</td>}</tr>)}</tbody>
      </table>
      {other && <p className="ov-muted">{t("h.apart")}: <bdi dir="ltr">{formatNumber(Math.round(distanceKm(lat, lon, other.lat, other.lon)))} km</bdi></p>}
      {(a.error || b.error) && <p className="ov-error">{t("app.someFailed")}</p>}
    </>
  );
}
