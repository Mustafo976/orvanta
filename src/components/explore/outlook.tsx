"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { ACTIVITY_ICON, RISK_ICON, canDo, farm, fetchOutlook, risks, type Outlook, type Risk } from "@/lib/outlook";
import { formatDegrees, weatherKind } from "@/lib/weather";
import { useLoad } from "./more-panels";

const TABS = [["today", "⚠️"], ["hours", "🕒"], ["air", "😮‍💨"], ["farm", "🌱"]] as const;
export type OutlookTab = (typeof TABS)[number][0];

/** World Health Organization 2021 guideline levels, µg/m³ (ozone over 8 hours, the rest over 24). */
const WHO = [["pm2_5", "PM2.5", 15], ["pm10", "PM10", 45], ["no2", "NO₂", 25], ["o3", "O₃", 100], ["so2", "SO₂", 40], ["co", "CO", 4000]] as const;

export const useOutlook = (lat: number, lon: number) => useLoad<Outlook>(`out|${lat.toFixed(2)}|${lon.toFixed(2)}`, (s) => fetchOutlook(lat, lon, s));

function useWhen() {
  const { formatDate } = useI18n();
  // Local times at the place are written as they are, whatever zone the device is in.
  const day = (time: string) => formatDate(new Date(`${time.slice(0, 10)}T12:00:00Z`), { weekday: "short", day: "numeric", timeZone: "UTC" });
  const hour = (time: string) => time.slice(11, 16);
  const span = (r: Risk) => (!r.from || !r.to ? "" : r.from === r.to ? `${day(r.from)}, ${hour(r.from)}` : r.from.slice(0, 10) === r.to.slice(0, 10) ? `${day(r.from)}, ${hour(r.from)}–${hour(r.to)}` : `${day(r.from)} ${hour(r.from)} – ${day(r.to)} ${hour(r.to)}`);
  return { day, hour, span };
}

/** A strip on the map that names what to watch for; it opens the details. */
export function RiskBanner({ lat, lon, onOpen }: { lat: number; lon: number; onOpen: () => void }) {
  const { t } = useI18n();
  const [hidden, setHidden] = useState("");
  const { data } = useOutlook(lat, lon);
  const list = data ? risks(data) : [];
  const key = `${lat.toFixed(1)},${lon.toFixed(1)}`;
  if (!list.length || hidden === key) return null;
  return (
    <div className={`ov-risk ${list.some((r) => r.serious) ? "is-serious" : ""}`} role="status">
      <button onClick={onOpen}>
        <i>{list.slice(0, 3).map((r) => RISK_ICON[r.kind]).join("")}</i>
        <span>{list.slice(0, 2).map((r) => t(`o.${r.kind}`)).join(" · ")}{list.length > 2 ? ` +${list.length - 2}` : ""}</span>
      </button>
      <button onClick={() => setHidden(key)} aria-label={t("common.close")}>✕</button>
    </div>
  );
}

export function OutlookView({ lat, lon, place, start = "today" }: { lat: number; lon: number; place: string; start?: OutlookTab }) {
  const { t, formatNumber } = useI18n();
  const { day, hour, span } = useWhen();
  const [tab, setTab] = useState<OutlookTab>(start);
  const { data: o, loading, error } = useOutlook(lat, lon);
  const list = o ? risks(o) : [];
  const field = o && tab === "farm" ? farm(o) : null;

  return (
    <>
      <p className="ov-muted" dir="auto">{place}</p>
      <div className="ov-chips">
        {TABS.map(([id, icon]) => <button key={id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>{icon} {t(`o.tab.${id}`)}</button>)}
      </div>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{t("app.someFailed")}</p>}
      {o?.stale && <p className="ov-muted">💾 {t("s.saved")} <bdi dir="ltr">{new Date(o.at).toLocaleString()}</bdi></p>}

      {o && tab === "today" && (
        <>
          <h3>{t("o.watch")}</h3>
          {!list.length && <p className="ov-ok">✅ {t("o.calm")}</p>}
          <ul className="ov-risks">
            {list.map((r) => (
              <li key={r.kind} className={r.serious ? "is-serious" : ""}>
                <i>{RISK_ICON[r.kind]}</i>
                <span>
                  <b>{t(`o.${r.kind}`)} <bdi dir="ltr">{r.value}</bdi></b>
                  {r.from && <small>{span(r)}</small>}
                  <p>{t(`o.${r.kind}.do`)}</p>
                </span>
              </li>
            ))}
          </ul>
          <h3>{t("o.can")}</h3>
          <ul className="ov-can">
            {canDo(o).map((v) => (
              <li key={v.activity} className={`is-${v.level}`}>
                <i>{ACTIVITY_ICON[v.activity]}</i>
                <span><b>{t(`o.a.${v.activity}`)}</b><small>{t(`o.why.${v.why}`)}</small></span>
                <em aria-label={t(`o.l.${v.level}`)}>{v.level === "yes" ? "✅" : v.level === "care" ? "⚠️" : "⛔"}</em>
              </li>
            ))}
          </ul>
          <p className="ov-source">{t("o.note")}</p>
        </>
      )}

      {o && tab === "hours" && (
        <table className="ov-compare ov-hours">
          <thead><tr><th>🕒</th><th /><th>🌡️</th><th>💧</th><th>💨 km/h</th></tr></thead>
          <tbody>
            {o.hours.slice(o.now, o.now + 48).map((h, i) => (
              <tr key={h.time} className={i === 0 || h.time.slice(11, 13) === "00" ? "is-day" : ""}>
                <th>{i === 0 || h.time.slice(11, 13) === "00" ? <small>{day(h.time)}</small> : null}<bdi dir="ltr">{hour(h.time)}</bdi></th>
                <td>{h.code <= 1 && h.uv === 0 ? "🌙" : weatherKind(h.code)?.icon}</td>
                <td dir="ltr">{formatDegrees(h.temp)}</td>
                <td dir="ltr">{h.rain >= 0.1 ? `${Math.round(h.rain * 10) / 10} mm` : h.chance !== null ? `${h.chance}%` : "—"}</td>
                <td dir="ltr">{h.wind === null ? "—" : Math.round(h.wind)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {o && tab === "air" && (
        !o.air || o.air.aqi === null ? <p className="ov-muted">{t("o.noAir")}</p> : (
          <>
            {(() => {
              const level = o.air.aqi <= 50 ? 1 : o.air.aqi <= 100 ? 2 : o.air.aqi <= 150 ? 3 : o.air.aqi <= 200 ? 4 : o.air.aqi <= 300 ? 5 : 6;
              return (
                <div className={`ov-aqi is-${level}`}>
                  <b dir="ltr">{o.air.aqi}</b>
                  <span><strong>{t(`o.aqi.${level}`)}</strong><small>US AQI</small></span>
                  <p>{t(`o.aqi.${level}.do`)}</p>
                </div>
              );
            })()}
            <table className="ov-compare">
              <thead><tr><th /><th>µg/m³</th><th>{t("o.who")}</th></tr></thead>
              <tbody>
                {WHO.map(([id, label, limit]) => {
                  const value = o.air![id];
                  return value === null ? null : (
                    <tr key={id}>
                      <th dir="ltr">{label}</th>
                      <td dir="ltr">{formatNumber(Math.round(value))}</td>
                      <td>{value <= limit ? "✅" : <bdi dir="ltr">⚠️ ×{formatNumber(Math.round((value / limit) * 10) / 10)}</bdi>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="ov-source">{t("o.airNote")} CAMS · Open-Meteo.</p>
          </>
        )
      )}

      {field && (
        <>
          <div className="ov-stats">
            {field.soilTemp !== null && <div className="ov-stat"><span>{t("o.soilTemp")}</span><b dir="ltr">{formatDegrees(field.soilTemp)}</b></div>}
            {field.soilMoisture !== null && <div className="ov-stat"><span>{t("o.soilWater")}</span><b dir="ltr">{Math.round(field.soilMoisture * 100)}%</b></div>}
            <div className="ov-stat"><span>{t("o.rain7")}</span><b dir="ltr">{formatNumber(Math.round(field.rain))} mm</b></div>
            {field.evaporation !== null && <div className="ov-stat"><span>{t("o.evap7")}</span><b dir="ltr">{formatNumber(Math.round(field.evaporation))} mm</b></div>}
          </div>
          <ul className="ov-tips">
            {field.days.some((d) => d.min <= 1) && <li><i>🧊</i><span>{t("o.f.frost")}<br /><b>{field.days.filter((d) => d.min <= 1).map((d) => day(d.date)).join(", ")}</b></span></li>}
            {field.soilTemp !== null && <li><i>🌱</i><span>{t(field.soilTemp < 5 ? "o.f.sleep" : field.soilTemp < 10 ? "o.f.coolSow" : "o.f.warmSow")}</span></li>}
            {field.evaporation !== null && (field.soilTemp ?? 0) >= 5 && <li><i>💧</i><span>{t(field.evaporation - field.rain > 10 ? "o.f.water" : "o.f.noWater")}</span></li>}
          </ul>
          <table className="ov-compare">
            <thead><tr><th /><th>🌡️ min</th><th>🌡️ max</th><th>💧 mm</th></tr></thead>
            <tbody>{field.days.map((d) => <tr key={d.date}><th>{day(d.date)}</th><td dir="ltr">{formatDegrees(d.min)}</td><td dir="ltr">{formatDegrees(d.max)}</td><td dir="ltr">{Math.round(d.rain * 10) / 10}</td></tr>)}</tbody>
          </table>
          <p className="ov-source">{t("o.farmNote")}</p>
        </>
      )}
      {o && <p className="ov-source">{t("common.source")}: {o.provider}</p>}
    </>
  );
}
