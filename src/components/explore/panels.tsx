"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { eventColor, quakeColor } from "@/lib/phenomena";
import { formatTemp, formatDegrees, tempColor, todayISO, weatherKind, type PointWeather } from "@/lib/weather";
import type { Shown } from "./MapView";
import { colorAt, field, type LayerId } from "@/lib/layers";
import { toCSV, downloadFile, distanceKm } from "@/lib/journal";

export function WeatherPanel({ weather, loading, error, place, date }: { weather: PointWeather | null; loading: boolean; error: string | null; place: string; date: string }) {
  const { t, formatDate } = useI18n();
  const kind = weatherKind(weather?.code);
  const live = date === todayISO();
  const stat = (label: string, value: string) => <div className="ov-stat"><span>{label}</span><b>{value}</b></div>;
  return (
    <>
      <p className="ov-muted">{place} · {live ? t("app.now") : formatDate(date, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{t(error)}</p>}
      {weather && !loading && (
        <>
          <div className="ov-bigtemp" style={{ borderColor: weather.temp === null ? "#dbe5df" : tempColor(weather.temp) }}>
            <span className="ov-bigtemp-icon">{kind?.icon ?? "🌡️"}</span>
            <strong>{formatDegrees(weather.temp)}</strong>
            <span>{weather.temp === null ? t("app.noData") : kind ? t(`app.${kind.key}`) : ""}</span>
            {!live && weather.temp !== null && <small>{t(weather.source === "20cr" ? "app.monthAvg" : "app.dayAvg")}</small>}
          </div>
          <div className="ov-stats">
            {weather.feels != null && stat(t("app.feels"), formatDegrees(weather.feels))}
            {weather.max != null && stat(t("app.max"), formatDegrees(weather.max))}
            {weather.min != null && stat(t("app.min"), formatDegrees(weather.min))}
            {weather.humidity != null && stat(t("app.humidity"), `${weather.humidity}%`)}
            {weather.wind != null && stat(t("app.wind"), `${weather.wind} km/h`)}
            {weather.precip != null && stat(t("app.precip"), `${weather.precip} mm`)}
            {weather.aqi != null && stat(t("app.air"), String(weather.aqi))}
          </div>
          {weather.days && (
            <>
              <h3>{t("app.forecast")}</h3>
              <ul className="ov-days">
                {weather.days.map((d) => (
                  <li key={d.date}>
                    <span>{formatDate(d.date, { weekday: "short", day: "numeric", timeZone: "UTC" })}</span>
                    <span>{weatherKind(d.code)?.icon}</span>
                    <b style={{ color: "#8a5a00" }}>{formatTemp(d.max)}</b>
                    <span className="ov-muted">{formatTemp(d.min)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="ov-source">{weather.provider ? `${t("common.source")}: ${weather.provider}` : t(weather.source === "20cr" ? "app.src20cr" : weather.source === "era5" ? "app.srcEra5" : "app.srcLive")}</p>
        </>
      )}
    </>
  );
}

const KIND_KEY: Record<string, string> = {
  meteor: "d.meteors", blast: "x.blast", drought: "x.drought", tsunami: "x.tsunami", dust: "y.dust", landslide: "y.landslide", water: "y.water", manmade: "y.manmade" };
export const kindKey = (kind: string) => KIND_KEY[kind] ?? `app.${kind}`;

function downloadCSV(events: Shown[]) {
  const rows = [["date", "type", "title", "detail", "lat", "lon", "source"], ...events.map((e) => [e.date, e.kind, e.heading, e.info, e.lat, e.lon, e.url])];
  downloadFile(`orvanta-events-${todayISO()}.csv`, toCSV(rows), "text/csv");
}

export function EventsPanel({ events, loading, failed, savedAt, onRetry, live, period, from, onSelect, onShare }: {
  events: Shown[]; loading: boolean; failed: boolean; savedAt: number; onRetry: () => void; live: boolean; period: string; from: { lat: number; lon: number }; onSelect: (e: Shown) => void; onShare: () => void;
}) {
  const [order, setOrder] = useState<"new" | "near" | "big">("new");
  const { t } = useI18n();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const kinds = Array.from(new Set(events.map((e) => e.kind)));
  const needle = search.trim().toLowerCase();
  const shown = events.filter((e) => (filter === "all" || e.kind === filter) && (!needle || `${e.heading} ${e.title}`.toLowerCase().includes(needle))).sort((a, b) =>
    order === "near" ? distanceKm(from.lat, from.lon, a.lat, a.lon) - distanceKm(from.lat, from.lon, b.lat, b.lon)
    : order === "big" ? b.size - a.size || (b.date || "").localeCompare(a.date || "")
    : (b.date || "").localeCompare(a.date || ""));
  return (
    <>
      <p className="ov-muted">{live ? t("app.happeningNow") : t("app.eventsFor", { period })} · {shown.length}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {failed && <p className="ov-error">{t("app.someFailed")}</p>}
      {savedAt > 0 && <p className="ov-muted">💾 {t("s.saved")} <bdi dir="ltr">{new Date(savedAt).toLocaleString()}</bdi></p>}
      {(failed || savedAt > 0) && !loading && <button className="ov-big" onClick={onRetry}>🔄 {t("s.retry")}</button>}
      {kinds.length > 1 && (
        <div className="ov-chips">
          <button className={filter === "all" ? "is-on" : ""} onClick={() => setFilter("all")}>∑ {events.length}</button>
          {kinds.map((k) => (
            <button key={k} className={filter === k ? "is-on" : ""} onClick={() => setFilter(k)}>{t(kindKey(k))} {events.filter((e) => e.kind === k).length}</button>
          ))}
        </div>
      )}
      <input className="ov-date" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("y.filter")} aria-label={t("y.filter")} />
      <div className="ov-chips">
        {([["new", "d.sortNew"], ["near", "d.sortNear"], ["big", "d.sortBig"]] as const).map(([id, key]) => (
          <button key={id} className={order === id ? "is-on" : ""} onClick={() => setOrder(id)}>{t(key)}</button>
        ))}
      </div>
      {!loading && !shown.length && <p className="ov-muted">{t("app.noEvents")}</p>}
      <ul className="ov-list">
        {shown.slice(0, 80).map((e) => (
          <li key={e.id}>
            <button onClick={() => onSelect(e)}>
              <i style={{ background: e.color }} />
              <span><b dir="auto">{e.heading}</b><small>{[order === "near" ? `${Math.round(distanceKm(from.lat, from.lon, e.lat, e.lon))} km` : "", e.info, e.date].filter(Boolean).join(" · ")}</small></span>
              <em className="ov-more">›</em>
            </button>
          </li>
        ))}
      </ul>
      {!live && <p className="ov-source">{t("app.coverage")}</p>}
      {shown.length > 0 && (
        <div className="ov-chips">
          <button onClick={onShare}>↗ {t("x.share")}</button>
          <button onClick={() => downloadCSV(shown)}>{t("x.csv")}</button>
        </div>
      )}
      <p className="ov-source">NASA EONET · USGS · NOAA NCEI · GDACS · NASA/JPL</p>
    </>
  );
}

type Row = { year: number; old?: number | null; era?: number | null };

export function HistoryPanel({ lat, lon, place, month, onYear }: { lat: number; lon: number; place: string; month: number; onYear: (year: number) => void }) {
  const { t, formatDate } = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const [global, setGlobal] = useState<{ year: number; anomaly: number }[]>([]);
  const [baseline, setBaseline] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const monthName = formatDate(new Date(Date.UTC(2000, month - 1, 15)), { month: "long", timeZone: "UTC" });

  useEffect(() => {
    let cancelled = false;
    const mm = String(month).padStart(2, "0");
    const end = todayISO();
    const read = async (url: string) => {
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(String(res.status));
      return data;
    };
    void (async () => {
      setLoading(true);
      setError(null);
      const [old, era, world] = await Promise.allSettled([
        read(`/api/reanalysis?mode=series&month=${month}&lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`),
        read(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&start_date=2016-01-01&end_date=${end}&daily=temperature_2m_mean&timezone=auto`),
        read("/api/temperature"),
      ]);
      if (cancelled) return;
      const next: Row[] = [];
      if (old.status === "fulfilled") for (const p of old.value.series) next.push({ year: p.year, old: p.t });
      if (era.status === "fulfilled") {
        const sums = new Map<number, [number, number]>();
        (era.value.daily.time as string[]).forEach((day, i) => {
          const v = era.value.daily.temperature_2m_mean[i];
          if (v === null || day.slice(5, 7) !== mm) return;
          const year = Number(day.slice(0, 4));
          const [s, n] = sums.get(year) || [0, 0];
          sums.set(year, [s + v, n + 1]);
        });
        sums.forEach(([s, n], year) => next.push({ year, era: Math.round((s / n) * 10) / 10 }));
      }
      setRows(next);
      if (world.status === "fulfilled") {
        setGlobal((world.value.records as { year: number; anomaly: number | null }[]).filter((r): r is { year: number; anomaly: number } => r.anomaly !== null));
        setBaseline(world.value.baseline);
      }
      if (old.status === "rejected" || era.status === "rejected") setError(t("app.someFailed"));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [lat, lon, month, t]);

  const mean = (from: number, to: number) => {
    const v = rows.filter((r) => r.old != null && r.year >= from && r.year <= to).map((r) => r.old as number);
    return v.length >= 20 ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const early = mean(1850, 1900);
  const late = mean(1986, 2015);
  const diff = early !== null && late !== null ? late - early : null;

  const pick = (state: unknown) => {
    const year = Number((state as { activeLabel?: string | number } | null)?.activeLabel);
    if (year) onYear(year);
  };

  return (
    <>
      <p className="ov-muted">{place}</p>
      <h3>{t("app.historyTitle", { month: monthName })}</h3>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{error}</p>}
      {rows.length > 0 && (
        <div className="ov-chart" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 6, right: 6, left: -24, bottom: 0 }} onClick={pick}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6eeea" />
              <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 10 }} />
              <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v, name) => [`${v} °C`, name]} />
              <Line dataKey="old" name="NOAA 20CR" stroke="#8a5a00" dot={false} strokeWidth={1.5} isAnimationActive={false} />
              <Line dataKey="era" name="ERA5" stroke="#d7301f" dot={false} strokeWidth={2} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {diff !== null && (
        <p className="ov-change" style={{ borderColor: diff >= 0 ? "#d94f2a" : "#2c8fd6" }}>
          {t(diff >= 0 ? "x.warmer" : "x.colder", { diff: Math.abs(diff).toFixed(1) })}
        </p>
      )}
      <p className="ov-source">{t("app.historyNote")}</p>
      {global.length > 0 && (
        <>
          <h3>{t("app.globalTitle")}</h3>
          <div className="ov-chart" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={global} margin={{ top: 6, right: 6, left: -24, bottom: 0 }} onClick={pick}>
                <XAxis dataKey="year" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => [`${Number(v) > 0 ? "+" : ""}${Number(v).toFixed(2)} °C`, `vs ${baseline.replace(" mean", "")}`]} />
                <Bar dataKey="anomaly" isAnimationActive={false}>
                  {global.map((d) => <Cell key={d.year} fill={d.anomaly >= 0 ? "#d94f2a" : "#2c8fd6"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="ov-source">NOAA NCEI / NASA GISTEMP · °C vs {baseline.replace(" mean", "")}</p>
        </>
      )}
    </>
  );
}

export function LegendPanel({ layer }: { layer: LayerId }) {
  const { t } = useI18n();
  const def = field(layer);
  const rows: [string, string][] = [
    [eventColor("wildfires"), t("app.fire")], [eventColor("volcanoes"), t("app.volcano")], [eventColor("severeStorms"), t("app.storm")],
    [eventColor("floods"), t("app.flood")], [eventColor("tsunami"), t("x.tsunami")], [eventColor("drought"), t("x.drought")], [eventColor("blast"), t("x.blast")], [eventColor("dustHaze"), t("y.dust")], [eventColor("landslides"), t("y.landslide")], [eventColor("waterColor"), t("y.water")], [eventColor("manmade"), t("y.manmade")], [eventColor("seaLakeIce"), t("app.ice")],
    [quakeColor(4), `${t("app.quake")} M < 5`], [quakeColor(5), "M 5–6"], [quakeColor(6), "M 6–7"], [quakeColor(7), "M 7+"],
  ];
  return (
    <>
      <h3>{def.icon} {t(`y.f_${def.id}`)} · {def.unit}</h3>
      <div className="ov-scale" dir="ltr" style={{ background: `linear-gradient(90deg, ${def.stops.map(([v]) => `rgb(${colorAt(def.stops, v).join(",")})`).join(",")})` }} />
      <div className="ov-scale-labels" dir="ltr">{def.stops.filter((_, i) => i % 2 === 0).map(([v]) => <span key={v}>{v}</span>)}</div>
      <p className="ov-source">{t("app.approxTemp")}</p>
      <ul className="ov-legend">
        {rows.map(([color, label]) => <li key={label}><i style={{ background: color }} />{label}</li>)}
      </ul>
    </>
  );
}
