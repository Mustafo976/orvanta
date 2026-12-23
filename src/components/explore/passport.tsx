"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from "recharts";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { daylightHours } from "@/lib/astro";
import { climate, PERIODS, type Climate } from "@/lib/climate";
import { RATE_LIMITED } from "@/lib/weather";
import { useLoad } from "./more-panels";

export const period = (i: 0 | 1) => `${PERIODS[i][0]}–${PERIODS[i][1]}`;

export function climateRows(t: (k: string) => string, then: Climate, now: Climate): string[][] {
  const row = (label: string, a: number, b: number, unit: string) => [label, `${a} ${unit}`.trim(), `${b} ${unit}`.trim(), `${b - a > 0 ? "+" : ""}${Math.round((b - a) * 10) / 10}`];
  return [
    row(t("r.meanTemp"), then.mean, now.mean, "°C"),
    row(t("r.hotDays"), then.hot, now.hot, ""),
    row(t("r.veryHot"), then.veryHot, now.veryHot, ""),
    row(t("r.frostDays"), then.frost, now.frost, ""),
    row(t("r.rainYear"), then.rain, now.rain, "mm"),
  ];
}

/** How a place's climate has changed, and how long its days are through the year. */
export function PassportPanel({ lat, lon, place }: { lat: number; lon: number; place: string }) {
  const { t, formatDate } = useI18n();
  const { data, error, loading } = useLoad<[Climate, Climate] | string>(`cl|${lat.toFixed(2)}|${lon.toFixed(2)}`, () =>
    climate(lat, lon).catch((e: Error) => (e.message === RATE_LIMITED ? "d.limit" : "app.someFailed")));
  const month = (i: number) => formatDate(new Date(Date.UTC(2001, i, 15)), { month: "short", timeZone: "UTC" });
  const pair = Array.isArray(data) ? data : null;
  const months = pair ? pair[0].months.map((v, i) => ({ m: month(i), then: v, now: pair[1].months[i] })) : [];
  const light = Array.from({ length: 12 }, (_, i) => ({ m: month(i), h: Math.round(daylightHours(lat, i * 30.4 + 15) * 10) / 10 }));
  return (
    <>
      <p className="ov-muted" dir="auto">{place}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {(error || typeof data === "string") && <p className="ov-error">{t(typeof data === "string" ? data : "app.someFailed")}</p>}
      {pair && (
        <>
          <table className="ov-compare">
            <thead><tr><th /><th dir="ltr">{period(0)}</th><th dir="ltr">{period(1)}</th><th>Δ</th></tr></thead>
            <tbody>
              {climateRows(t, ...pair).map((r) => <tr key={r[0]}><th>{r[0]}</th>{r.slice(1).map((c, i) => <td key={i} dir="ltr">{c}</td>)}</tr>)}
            </tbody>
          </table>
          <h3>{t("r.monthly")}</h3>
          <div className="ov-chart" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={months} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#eef3f0" />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line dataKey="then" name={period(0)} stroke="#5b8fd6" dot={false} strokeWidth={2} isAnimationActive={false} />
                <Line dataKey="now" name={period(1)} stroke="#e0662b" dot={false} strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      <h3>{t("r.daylight")}</h3>
      <div className="ov-chart" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={light} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
            <XAxis dataKey="m" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 24]} ticks={[0, 6, 12, 18, 24]} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Area dataKey="h" name={t("r.hours")} stroke="#c8961c" fill="#f7e3a1" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="ov-source">{t("r.passportNote")} ERA5 · Open-Meteo (CC BY 4.0).</p>
    </>
  );
}
