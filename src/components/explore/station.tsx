"use client";

import { useState, useSyncExternalStore } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { distanceKm, downloadFile, readJournal, toCSV, watchJournal, writeJournal, type Finding } from "@/lib/journal";
import { todayISO, fetchRetry } from "@/lib/weather";
import { useLoad } from "./more-panels";
import type { Shown } from "./MapView";

async function read(url: string, signal: AbortSignal) {
  const res = await fetchRetry(url, signal, 20000);
  const data = JSON.parse(res.text);
  if (!res.ok) throw new Error(data.reason || String(res.status));
  return data;
}
const stat = (label: string, value: string) => <div className="ov-stat" key={label}><span>{label}</span><b>{value}</b></div>;
const DAY = { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" } as const;

/* ---------- Everything about one point ---------- */

type Now = { current: Record<string, number | string>; current_units: Record<string, string>; elevation: number; timezone: string };
type Wiki = { query?: { pages?: Record<string, { pageid: number; title: string; index: number; coordinates?: { lat: number; lon: number }[]; description?: string }> } };

export function StationPanel({ lat, lon, place, events, onSelect, onSave, onShare }: {
  lat: number; lon: number; place: string; events: Shown[];
  onSelect: (e: Shown) => void; onSave: () => void; onShare: () => void;
}) {
  const { t, locale, formatDate, formatNumber } = useI18n();
  const [radius, setRadius] = useState(500);
  const at = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=auto`;
  const weather = useLoad<Now>(`st|${at}`, (s) => read(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,visibility,precipitation,snow_depth,soil_temperature_0cm`, s));
  const air = useLoad<Now>(`air|${at}`, (s) => read(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,dust`, s));
  const nearby = useLoad<Wiki>(`wiki|${lat.toFixed(3)}|${lon.toFixed(3)}|${locale}`, (s) =>
    read(`https://${locale}.wikipedia.org/w/api.php?origin=*&action=query&format=json&generator=geosearch&ggscoord=${lat.toFixed(5)}%7C${lon.toFixed(5)}&ggsradius=10000&ggslimit=20&prop=coordinates%7Cdescription&colimit=20`, s));
  const c = weather.data?.current;
  const u = weather.data?.current_units;
  const a = air.data?.current;
  const value = (src: Record<string, number | string> | undefined, key: string, unit = "") => (src?.[key] == null ? "—" : `${src[key]}${unit}`);
  const close = events
    .map((e) => ({ e, km: distanceKm(lat, lon, e.lat, e.lon) }))
    .filter((x) => x.km <= radius)
    .sort((x, y) => x.km - y.km);
  const pages = Object.values(nearby.data?.query?.pages ?? {}).sort((x, y) => x.index - y.index);
  return (
    <>
      <p className="ov-muted" dir="auto">{place} · <span dir="ltr">{lat.toFixed(4)}, {lon.toFixed(4)}</span></p>
      <div className="ov-chips">
        <button onClick={onSave}>⭐ {t("y.saveFinding")}</button>
        <button onClick={onShare}>↗ {t("x.share")}</button>
      </div>

      <h3>{t("y.atmosphere")}</h3>
      {weather.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {weather.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {c && u && (
        <div className="ov-stats" dir="ltr">
          {stat(t("app.temperature"), value(c, "temperature_2m", " °C"))}
          {stat(t("app.feels"), value(c, "apparent_temperature", " °C"))}
          {stat(t("y.dewPoint"), value(c, "dew_point_2m", " °C"))}
          {stat(t("app.humidity"), value(c, "relative_humidity_2m", "%"))}
          {stat(t("y.f_pressure"), value(c, "pressure_msl", " hPa"))}
          {stat(t("app.wind"), value(c, "wind_speed_10m", " km/h"))}
          {stat(t("y.gusts"), value(c, "wind_gusts_10m", " km/h"))}
          {stat(t("y.windDir"), value(c, "wind_direction_10m", "°"))}
          {stat(t("y.f_cloud"), value(c, "cloud_cover", "%"))}
          {stat(t("y.visibility"), c.visibility == null ? "—" : `${(Number(c.visibility) / 1000).toFixed(1)} km`)}
          {stat(t("app.precip"), value(c, "precipitation", " mm"))}
          {stat(t("y.snowDepth"), c.snow_depth == null ? "—" : `${Math.round(Number(c.snow_depth) * 100)} cm`)}
          {stat(t("y.soilTemp"), value(c, "soil_temperature_0cm", " °C"))}
          {stat(t("y.elevation"), `${Math.round(weather.data!.elevation)} m`)}
          {stat(t("y.timezone"), weather.data!.timezone)}
        </div>
      )}

      <h3>{t("y.airTitle")}</h3>
      {air.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {air.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {a && (
        <div className="ov-stats" dir="ltr">
          {stat("US AQI", value(a, "us_aqi"))}
          {stat("PM2.5", value(a, "pm2_5", " µg/m³"))}
          {stat("PM10", value(a, "pm10", " µg/m³"))}
          {stat("O₃", value(a, "ozone", " µg/m³"))}
          {stat("NO₂", value(a, "nitrogen_dioxide", " µg/m³"))}
          {stat("SO₂", value(a, "sulphur_dioxide", " µg/m³"))}
          {stat("CO", value(a, "carbon_monoxide", " µg/m³"))}
          {stat(t("y.dust"), value(a, "dust", " µg/m³"))}
        </div>
      )}
      {a && (
        <p className="ov-source" dir="ltr"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> · Copernicus Atmosphere Monitoring Service information 2026</p>
      )}

      <h3>{t("y.nearEvents")}</h3>
      <div className="ov-chips" dir="ltr">
        {[100, 500, 1500, 5000].map((r) => <button key={r} className={radius === r ? "is-on" : ""} onClick={() => setRadius(r)}>{formatNumber(r)} km</button>)}
      </div>
      <p className="ov-muted">{close.length}</p>
      <ul className="ov-list">
        {close.slice(0, 25).map(({ e, km }) => (
          <li key={e.id}>
            <button onClick={() => onSelect(e)}>
              <i style={{ background: e.color }} />
              <span><b dir="auto">{e.heading}</b><small>{[`${formatNumber(Math.round(km))} km`, e.info, e.date && formatDate(e.date.length === 10 ? e.date : `${e.date.slice(0, 4)}-01-01`, DAY)].filter(Boolean).join(" · ")}</small></span>
            </button>
          </li>
        ))}
      </ul>

      <h3>{t("y.nearPlaces")}</h3>
      {nearby.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {nearby.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {nearby.data && !pages.length && <p className="ov-muted">{t("workspace.noResults")}</p>}
      <ul className="ov-news">
        {pages.map((p) => (
          <li key={p.pageid}>
            <a href={`https://${locale}.wikipedia.org/?curid=${p.pageid}`} target="_blank" rel="noreferrer">
              <b dir="auto">{p.title}</b>
              <small>{[p.coordinates?.[0] && `${distanceKm(lat, lon, p.coordinates[0].lat, p.coordinates[0].lon).toFixed(1)} km`, p.description].filter(Boolean).join(" · ")}</small>
            </a>
          </li>
        ))}
      </ul>
      <p className="ov-source">Open-Meteo · Wikipedia (CC BY-SA 4.0) · {formatDate(todayISO(), DAY)}</p>
    </>
  );
}

/* ---------- Charts of any variable over any period ---------- */

const VARS = [
  { id: "temperature_2m_mean", key: "app.temperature", unit: "°C", sum: false },
  { id: "temperature_2m_max", key: "app.max", unit: "°C", sum: false },
  { id: "temperature_2m_min", key: "app.min", unit: "°C", sum: false },
  { id: "precipitation_sum", key: "app.precip", unit: "mm", sum: true },
  { id: "snowfall_sum", key: "y.f_snow", unit: "cm", sum: true },
  { id: "wind_speed_10m_max", key: "app.wind", unit: "km/h", sum: false },
  { id: "sunshine_duration", key: "y.sunshine", unit: "h", sum: true },
  { id: "pressure_msl_mean", key: "y.f_pressure", unit: "hPa", sum: false },
] as const;
type Series = { daily: Record<string, (number | null)[]> & { time: string[] } };
type Spot = { name: string; lat: number; lon: number };

const back = (days: number) => new Date(Date.parse(todayISO()) - days * 86400000).toISOString().slice(0, 10);

export function LabPanel({ lat, lon, place }: { lat: number; lon: number; place: string }) {
  const { t, locale, formatDate } = useI18n();
  const [variable, setVariable] = useState<string>(VARS[0].id);
  const [from, setFrom] = useState(back(371));
  const [to, setTo] = useState(back(6)); // the ERA5 archive runs about five days behind
  const [other, setOther] = useState<Spot | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Spot[]>([]);
  const findings = useSyncExternalStore(watchJournal, readJournal, readJournal);
  const def = VARS.find((v) => v.id === variable)!;
  const valid = from >= "1940-01-01" && to <= back(5) && from < to;
  const spots: Spot[] = [{ name: place, lat, lon }, ...(other ? [other] : [])];
  const key = `lab|${variable}|${from}|${to}|${spots.map((s) => `${s.lat},${s.lon}`).join("|")}`;
  const data = useLoad<Series[]>(valid ? key : "lab|invalid", async (signal) => {
    if (!valid) return [];
    return Promise.all(spots.map((s) => read(`https://archive-api.open-meteo.com/v1/archive?latitude=${s.lat.toFixed(4)}&longitude=${s.lon.toFixed(4)}&start_date=${from}&end_date=${to}&daily=${variable}&timezone=auto`, signal)));
  });

  // Long periods are drawn by month, very long ones by year; the statistics use the same steps.
  const days = (Date.parse(to) - Date.parse(from)) / 86400000;
  const step = days > 3700 ? 4 : days > 400 ? 7 : 10;
  const group = (s: Series) => {
    const out = new Map<string, number[]>();
    s.daily.time.forEach((d, i) => {
      const raw = s.daily[variable]?.[i];
      if (raw == null) return;
      const v = variable === "sunshine_duration" ? raw / 3600 : raw;
      const k = d.slice(0, step);
      if (!out.has(k)) out.set(k, []);
      out.get(k)!.push(v);
    });
    return new Map([...out].map(([k, v]) => {
      const total = v.reduce((a, b) => a + b, 0);
      return [k, Math.round((def.sum ? total : total / v.length) * 10) / 10];
    }));
  };
  const series = (data.data ?? []).map(group);
  const times = series[0] ? [...series[0].keys()] : [];
  const rows = times.map((time) => ({ time, a: series[0]?.get(time) ?? null, b: series[1]?.get(time) ?? null }));
  const summary = series.map((s) => {
    const v = [...s.values()];
    if (!v.length) return null;
    const total = v.reduce((a, b) => a + b, 0);
    // Least-squares slope, shown per decade and only for periods of ten full years or more.
    let trend: number | null = null;
    if (step === 4 && v.length >= 11) {
      const full = v.slice(1, -1);
      const mx = (full.length - 1) / 2;
      const my = full.reduce((a, b) => a + b, 0) / full.length;
      const top = full.reduce((a, y, i) => a + (i - mx) * (y - my), 0);
      trend = (top / full.reduce((a, _, i) => a + (i - mx) ** 2, 0)) * 10;
    }
    return { min: Math.min(...v), max: Math.max(...v), mean: total / v.length, total, trend };
  });
  const label = (s: number) => (s === 0 ? place : other?.name ?? "");

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}&lang=${locale}`);
    setFound((await res.json()).results ?? []);
  };

  return (
    <>
      <div className="ov-chips">
        {VARS.map((v) => <button key={v.id} className={variable === v.id ? "is-on" : ""} onClick={() => setVariable(v.id)}>{t(v.key)}</button>)}
      </div>
      <div className="ov-range" dir="ltr">
        <input type="date" value={from} min="1940-01-01" max={to} aria-label={t("y.from")} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        <input type="date" value={to} min={from} max={back(5)} aria-label={t("y.to")} onChange={(e) => e.target.value && setTo(e.target.value)} />
      </div>
      <div className="ov-chips" dir="ltr">
        {([["30 d", 36], ["1 y", 371], ["10 y", 3658], ["30 y", 10963], ["1940 →", 0]] as const).map(([name, n]) => (
          <button key={name} onClick={() => { setTo(back(6)); setFrom(n ? back(n) : "1940-01-01"); }}>{name}</button>
        ))}
      </div>

      <h3>{t("y.compare")}</h3>
      {other ? (
        <div className="ov-chips"><button className="is-on" onClick={() => setOther(null)}>{other.name} ✕</button></div>
      ) : (
        <>
          <form className="ov-range" onSubmit={search}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("app.searchShort")} />
            <button type="submit">{t("workspace.go")}</button>
          </form>
          <div className="ov-chips">
            {[...found.slice(0, 5), ...findings.slice(0, 5).map((f) => ({ name: f.name, lat: f.lat, lon: f.lon }))].map((s, i) => (
              <button key={i} onClick={() => { setOther({ name: s.name.split(",")[0], lat: s.lat, lon: s.lon }); setFound([]); setQuery(""); }}>{s.name.split(",")[0]}</button>
            ))}
          </div>
        </>
      )}

      {valid && data.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {data.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {rows.length > 0 && (
        <>
          <div className="ov-chart ov-chart-tall" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6eeea" />
                <XAxis dataKey="time" tick={{ fontSize: 9 }} minTickGap={24} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v, name) => [`${v} ${def.unit}`, name]} />
                <Line dataKey="a" name={label(0)} stroke="#1f6a45" dot={false} strokeWidth={1.6} isAnimationActive={false} />
                {other && <Line dataKey="b" name={label(1)} stroke="#d94f2a" dot={false} strokeWidth={1.6} isAnimationActive={false} />}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {summary.map((s, i) => s && (
            <div key={i}>
              <p className="ov-muted" dir="auto">{label(i)}</p>
              <div className="ov-stats" dir="ltr">
                {stat(t("app.min"), `${s.min.toFixed(1)} ${def.unit}`)}
                {stat(t("app.max"), `${s.max.toFixed(1)} ${def.unit}`)}
                {stat(t("y.average"), `${s.mean.toFixed(1)} ${def.unit}`)}
                {def.sum && stat(t("y.total"), `${s.total.toFixed(0)} ${def.unit}`)}
                {s.trend !== null && stat(t("y.trend"), `${s.trend >= 0 ? "+" : ""}${s.trend.toFixed(2)} ${def.unit}`)}
              </div>
            </div>
          ))}
          <div className="ov-chips">
            <button onClick={() => downloadFile(`orvanta-${variable}.csv`, toCSV([["date", place, other?.name ?? ""], ...rows.map((r) => [r.time, r.a, r.b])]), "text/csv")}>{t("x.csv")}</button>
          </div>
        </>
      )}
      <p className="ov-source">ERA5 · Open-Meteo · {formatDate(from, DAY)} – {formatDate(to, DAY)}</p>
    </>
  );
}

/* ---------- Findings journal and reports ---------- */

export function JournalPanel({ draft, onOpen, onShare }: {
  draft: Omit<Finding, "id" | "name" | "note" | "saved">;
  onOpen: (f: Finding) => void; onShare: (f: Finding) => void;
}) {
  const { t, formatDate } = useI18n();
  const list = useSyncExternalStore(watchJournal, readJournal, readJournal);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState<Finding | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const finding: Finding = { ...draft, id: `${Date.now()}`, name: name.trim() || draft.place, note: note.trim(), saved: new Date().toISOString() };
    const ok = writeJournal([finding, ...list]);
    setFailed(!ok);
    if (ok) { setName(""); setNote(""); }
  };

  const lines = (f: Finding) => [
    `ORVANTA — ${t("y.report")}`,
    "",
    `${t("y.name")}: ${f.name}`,
    `${t("y.place")}: ${f.place}`,
    `${t("y.coords")}: ${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`,
    `${t("y.date")}: ${f.date}`,
    `${t("app.temperature")}: ${f.temp === null ? "—" : `${f.temp} °C`}`,
    ...(f.note ? [`${t("y.note")}: ${f.note}`] : []),
    "",
    `${t("y.nearEvents")} (500 km): ${f.events.length}`,
    ...f.events.map((e) => `• ${e}`),
    "",
    `${t("common.source")}: Open-Meteo, NASA EONET, USGS, GDACS, NOAA`,
    t("x.emergency"),
    `${window.location.origin}/?lat=${f.lat.toFixed(4)}&lon=${f.lon.toFixed(4)}&date=${f.date}`,
  ].join("\n");

  if (report) {
    return (
      <>
        <div className="ov-chips ov-noprint">
          <button onClick={() => setReport(null)}>← {t("app.back")}</button>
          <button onClick={() => window.print()}>{t("y.print")}</button>
          <button onClick={() => downloadFile(`orvanta-report-${report.date}.txt`, lines(report), "text/plain;charset=utf-8")}>{t("y.download")}</button>
          <button onClick={() => onShare(report)}>↗ {t("x.share")}</button>
        </div>
        <pre className="ov-report" dir="auto">{lines(report)}</pre>
      </>
    );
  }
  return (
    <>
      <form className="ov-form" onSubmit={save}>
        <p className="ov-muted" dir="auto">{draft.place} · {draft.date}</p>
        <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder={t("y.name")} aria-label={t("y.name")} />
        <textarea value={note} maxLength={2000} rows={3} onChange={(e) => setNote(e.target.value)} placeholder={t("y.note")} aria-label={t("y.note")} />
        <button type="submit">⭐ {t("y.saveFinding")}</button>
      </form>
      {failed && <p className="ov-error">{t("app.someFailed")}</p>}
      <p className="ov-source">{t("y.localOnly")}</p>
      {!list.length && <p className="ov-muted">{t("y.empty")}</p>}
      <ul className="ov-news">
        {list.map((f) => (
          <li key={f.id}>
            <b dir="auto">{f.name}</b>
            <small>{[f.place, formatDate(f.date, DAY), f.temp === null ? "" : `${f.temp} °C`].filter(Boolean).join(" · ")}</small>
            {f.note && <p dir="auto">{f.note}</p>}
            <div className="ov-chips">
              <button onClick={() => onOpen(f)}>{t("app.showOnMap")}</button>
              <button onClick={() => setReport(f)}>{t("y.report")}</button>
              <button onClick={() => onShare(f)}>↗ {t("x.share")}</button>
              <button onClick={() => window.confirm(`${t("common.delete")}: ${f.name}?`) && writeJournal(list.filter((x) => x.id !== f.id))}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      {list.length > 0 && (
        <div className="ov-chips">
          <button onClick={() => downloadFile("orvanta-findings.csv", toCSV([["name", "place", "lat", "lon", "date", "temp_c", "note"], ...list.map((f) => [f.name, f.place, f.lat, f.lon, f.date, f.temp, f.note])]), "text/csv")}>{t("x.csv")}</button>
        </div>
      )}
    </>
  );
}
