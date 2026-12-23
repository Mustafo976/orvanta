"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { distanceKm, downloadFile } from "@/lib/journal";
import { fetchPointWeather, fetchRetry, formatDegrees, todayISO } from "@/lib/weather";
import type { EventDetail } from "@/app/api/event/route";
import { useLoad } from "./more-panels";
import { Translate } from "./translate";
import type { Shown } from "./MapView";

async function read(url: string, signal: AbortSignal) {
  const res = await fetchRetry(url, signal, 25000);
  const data = JSON.parse(res.text);
  if (!res.ok) throw new Error(data.error || String(res.status));
  return data;
}

const KINDS = ["quake", "volcano", "storm", "flood", "fire", "drought", "ice", "dust", "landslide", "water", "blast", "tsunami", "manmade", "meteor"];
const FACT_LABELS: Record<string, string> = { elevation: "y.elevation" };

/** One event on its own screen: what happened, what it is, what to do, and where the facts come from. */
export function DetailPanel({ event, from, nearby, onShowMap, onSave, onShare, onOpen }: {
  event: Shown; from: { lat: number; lon: number }; nearby: Shown[];
  onShowMap: () => void; onSave: () => void; onShare: () => void; onOpen: (e: Shown) => void;
}) {
  const { t, locale, formatDate, formatNumber } = useI18n();
  const day = event.date?.length === 10 && event.date <= todayISO() ? event.date : "";
  const full = useLoad<EventDetail>(`ev|${event.id}`, async (s) => event.facts
    ? { facts: event.facts, text: "", links: event.url ? [{ label: "NASA/JPL CNEOS", url: event.url }] : [], track: [] } as unknown as EventDetail
    : read(`/api/event?id=${encodeURIComponent(event.id)}`, s));
  const place = useLoad<string>(`geo|${event.id}|${locale}`, (s) => read(`/api/geocode?lat=${event.lat}&lon=${event.lon}&lang=${locale}`, s).then((d) => d.name || ""));
  const weather = useLoad(`w|${event.id}|${day}`, async (s) => (day ? fetchPointWeather(event.lat, event.lon, day, s) : null));

  const kind = KINDS.includes(event.kind) ? event.kind : "other";
  const coords = `${event.lat.toFixed(4)}, ${event.lon.toFixed(4)}`;
  const date = event.date?.length === 10 ? formatDate(event.date, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) : event.date;
  const value = (raw: string) => {
    if (raw.startsWith("@")) return t(raw.slice(1));
    if (!raw.startsWith("#")) return raw;
    let names: Intl.DisplayNames | null = null;
    try { names = new Intl.DisplayNames([locale], { type: "region" }); } catch { /* codes are shown instead */ }
    return raw.slice(1).split(",").map((c) => names?.of(c) ?? c).join(", ");
  };
  const facts = (full.data?.facts ?? []).map(([key, raw]) => [t(FACT_LABELS[key] ?? `d.${key}`), value(raw)]);
  const around = nearby
    .filter((e) => e.id !== event.id)
    .map((e) => ({ e, km: distanceKm(event.lat, event.lon, e.lat, e.lon) }))
    .filter((x) => x.km <= 500)
    .sort((a, b) => a.km - b.km)
    .slice(0, 6);
  const km = (n: number) => `${formatNumber(Math.round(n))} km`;

  const report = () => [
    `ORVANTA — ${event.heading}`,
    [event.info, date].filter(Boolean).join(" · "),
    `${t("y.place")}: ${place.data || "—"}`,
    `${t("y.coords")}: ${coords}`,
    "",
    ...facts.map(([label, v]) => `${label}: ${v}`),
    ...(full.data?.text ? ["", full.data.text] : []),
    "",
    t(`d.about_${kind}`),
    t(`d.do_${kind}`),
    "",
    ...(full.data?.links ?? []).map((l) => `${l.label}: ${l.url}`),
    t("x.emergency"),
  ].join("\n");

  return (
    <div className="ov-detail">
      <h3 className="ov-detail-title" dir="auto"><i style={{ background: event.color }} />{event.heading}</h3>
      <p className="ov-muted">{[event.info, date].filter(Boolean).join(" · ")}</p>
      <div className="ov-chips ov-noprint">
        <button onClick={onShowMap}>📍 {t("d.showMap")}</button>
        <button onClick={onSave}>⭐ {t("y.saveFinding")}</button>
        <button onClick={onShare}>↗ {t("x.share")}</button>
        <button onClick={() => downloadFile(`orvanta-event-${event.id}.txt`, report(), "text/plain;charset=utf-8")}>{t("y.download")}</button>
        <button onClick={() => window.print()}>{t("y.print")}</button>
      </div>

      <div className="ov-stats">
        <div className="ov-stat"><span>{t("y.place")}</span><b dir="auto">{place.loading ? "…" : place.data || "—"}</b></div>
        <div className="ov-stat"><span>{t("y.coords")}</span><b dir="ltr">{coords}</b></div>
        <div className="ov-stat"><span>{t("d.distance")}</span><b dir="ltr">{km(distanceKm(from.lat, from.lon, event.lat, event.lon))}</b></div>
      </div>

      <h3>{t("d.facts")}</h3>
      {full.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {full.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {full.data && !facts.length && <p className="ov-muted">{t("d.noFacts")}</p>}
      {facts.length > 0 && (
        <dl className="ov-facts">
          {facts.map(([label, v]) => <div key={label}><dt>{label}</dt><dd dir="auto">{v}</dd></div>)}
        </dl>
      )}
      {full.data?.text && (
        <>
          <h3>{t("d.sourceText")}</h3>
          <p className="ov-quote" lang="en" dir="ltr">{full.data.text}</p>
          <Translate text={full.data.text} from="en" />
        </>
      )}

      <h3>{t("d.about")}</h3>
      <p>{t(`d.about_${kind}`)}</p>
      <h3>{t("d.safety")}</h3>
      <p>{t(`d.do_${kind}`)}</p>
      <p className="ov-source">⚠️ {t("x.emergency")}</p>

      {weather.data && (
        <>
          <h3>{t("d.weather")}</h3>
          <div className="ov-stats" dir="ltr">
            <div className="ov-stat"><span>{t("app.temperature")}</span><b>{formatDegrees(weather.data.temp)}</b></div>
            {weather.data.max != null && <div className="ov-stat"><span>{t("app.max")}</span><b>{formatDegrees(weather.data.max)}</b></div>}
            {weather.data.min != null && <div className="ov-stat"><span>{t("app.min")}</span><b>{formatDegrees(weather.data.min)}</b></div>}
            {weather.data.wind != null && <div className="ov-stat"><span>{t("app.wind")}</span><b>{Math.round(weather.data.wind)} km/h</b></div>}
            {weather.data.precip != null && <div className="ov-stat"><span>{t("app.precip")}</span><b>{weather.data.precip} mm</b></div>}
          </div>
          <p className="ov-source">Open-Meteo (CC BY 4.0)</p>
        </>
      )}

      {!!full.data?.track.length && (
        <>
          <h3>{t("d.track")}</h3>
          <table className="ov-track" dir="ltr">
            <tbody>
              {full.data.track.map((s, i) => <tr key={i}><td>{s.date}</td><td>{s.lat.toFixed(2)}, {s.lon.toFixed(2)}</td><td>{s.value}</td></tr>)}
            </tbody>
          </table>
        </>
      )}

      {around.length > 0 && (
        <>
          <h3>{t("y.nearEvents")} (500 km)</h3>
          <ul className="ov-list">
            {around.map(({ e, km: d }) => (
              <li key={e.id}>
                <button onClick={() => onOpen(e)}>
                  <i style={{ background: e.color }} />
                  <span><b dir="auto">{e.heading}</b><small>{[km(d), e.info, e.date].filter(Boolean).join(" · ")}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>{t("common.source")}</h3>
      <div className="ov-links">
        {full.data?.links.map((l) => <a key={l.url + l.label} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
        {!full.data?.links.length && event.url && <a href={event.url} target="_blank" rel="noreferrer">{event.url} ↗</a>}
        <a href={`https://${locale}.wikipedia.org/w/index.php?search=${encodeURIComponent(event.title)}`} target="_blank" rel="noreferrer">Wikipedia ↗</a>
      </div>
      <p className="ov-source">{t("d.general")}</p>
    </div>
  );
}
