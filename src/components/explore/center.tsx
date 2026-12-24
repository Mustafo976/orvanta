"use client";

import { NEWS_ENABLED } from "@/lib/config";

import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from "recharts";
import { BookOpen, Compass, FileText, FlaskConical, IdCard, Layers, Microscope, Ruler, Scale, Siren, Star, Sunrise } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { moon } from "@/lib/astro";
import { fetchRetry } from "@/lib/weather";
import type { Planet, Series } from "@/app/api/planet/route";
import type { Space } from "@/app/api/space/route";
import { useLoad } from "./more-panels";
import { kindKey } from "./panels";
import type { Shown } from "./MapView";

async function read(url: string, signal: AbortSignal) {
  const res = await fetchRetry(url, signal, 30000);
  const data = JSON.parse(res.text);
  if (!res.ok) throw new Error(data.error || String(res.status));
  return data;
}

export type Tool = "safety" | "today" | "compare" | "passport" | "document" | "ruler" | "station" | "lab" | "journal" | "layers" | "chronicle";

const TOOLS: { id: Tool; key: string; icon: typeof Compass; tone: string }[] = [
  { id: "safety", key: "h.safety", icon: Siren, tone: "#c62828" },
  { id: "today", key: "h.myDay", icon: Sunrise, tone: "#f08a24" },
  { id: "compare", key: "h.compare", icon: Scale, tone: "#0f766e" },
  { id: "passport", key: "r.passport", icon: IdCard, tone: "#e0662b" },
  { id: "document", key: "r.document", icon: FileText, tone: "#7d55c4" },
  { id: "station", key: "y.station", icon: Microscope, tone: "#1f7a55" },
  { id: "lab", key: "y.lab", icon: FlaskConical, tone: "#1d6fb8" },
  { id: "layers", key: "r.collections", icon: Layers, tone: "#8a6b4a" },
  { id: "ruler", key: "r.ruler", icon: Ruler, tone: "#c8961c" },
  { id: "journal", key: "y.journal", icon: Star, tone: "#c2410c" },
  ...(NEWS_ENABLED ? [{ id: "chronicle" as const, key: "x.chronicle", icon: BookOpen, tone: "#2b9c95" }] : []),
];

const magnitude = (e: Shown) => Number(/M (\d+(\.\d+)?)/.exec(e.info)?.[1] ?? 0);

function Vital({ name, unit, source, data }: { name: string; unit: string; source: string; data: Series }) {
  const { t, formatNumber } = useI18n();
  if (!data.length) return null;
  const last = data[data.length - 1], first = data[0];
  const change = Math.round((last.value - first.value) * 100) / 100;
  return (
    <div className="ov-vital">
      <span>{name}</span>
      <b dir="ltr">{formatNumber(last.value)} {unit}</b>
      <small>{t("r.since", { year: first.year })}: <bdi dir="ltr">{change > 0 ? "+" : ""}{formatNumber(change)}</bdi> · {last.year}</small>
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={52}>
          <LineChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
            <XAxis dataKey="year" hide />
            <YAxis domain={["dataMin", "dataMax"]} hide />
            <Tooltip />
            <Line dataKey="value" name={unit} stroke="#1f7a55" dot={false} strokeWidth={2} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <em>{source}</em>
    </div>
  );
}

/** The front desk of the research centre: tools, what is happening now, the planet's long trends and near space. */
export function CenterPanel({ events, loading, onTool, onEvent, onEvents }: {
  events: Shown[]; loading: boolean; onTool: (t: Tool) => void; onEvent: (e: Shown) => void; onEvents: () => void;
}) {
  const { t, formatDate, formatNumber } = useI18n();
  const planet = useLoad<Planet>("planet", (s) => read("/api/planet", s));
  const warming = useLoad<Series>("warming", (s) => read("/api/temperature", s).then((d) =>
    (d.records as { year: number; anomaly: number | null }[]).filter((r) => r.anomaly !== null).map((r) => ({ year: r.year, value: r.anomaly! }))));
  const space = useLoad<Space>("space", (s) => read("/api/space", s));
  const tonight = moon(new Date());

  const kinds = Array.from(new Set(events.map((e) => e.kind)))
    .map((k) => ({ kind: k, name: t(kindKey(k)), n: events.filter((e) => e.kind === k).length, color: events.find((e) => e.kind === k)!.color }))
    .sort((a, b) => b.n - a.n);
  const days = Array.from(events.reduce((map, e) => (e.date?.length === 10 ? map.set(e.date, (map.get(e.date) ?? 0) + 1) : map), new Map<string, number>()))
    .sort((a, b) => a[0].localeCompare(b[0])).slice(-14).map(([d, n]) => ({ d: d.slice(5), n }));
  const strongest = events.filter((e) => e.kind === "quake").sort((a, b) => magnitude(b) - magnitude(a)).slice(0, 5);
  const when = (iso: string) => formatDate(new Date(iso), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

  return (
    <div className="ov-center">
      <div className="ov-tiles">
        {TOOLS.map(({ id, key, icon: Icon, tone }) => (
          <button key={id} onClick={() => onTool(id)}>
            <i style={{ background: tone }}><Icon size={20} /></i>
            <span>{t(key)}</span>
          </button>
        ))}
      </div>

      <p className="ov-free">💚 {t("h.free")}</p>

      <h3>{t("r.now")}</h3>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      <div className="ov-kinds">
        {kinds.map((k) => (
          <button key={k.kind} onClick={onEvents} style={{ borderInlineStartColor: k.color }}><b>{formatNumber(k.n)}</b><span>{k.name}</span></button>
        ))}
      </div>
      {days.length > 1 && (
        <>
          <p className="ov-source">{t("r.perDay")}</p>
          <div dir="ltr">
            <ResponsiveContainer width="100%" height={110}>
              <BarChart data={days} margin={{ top: 4, right: 4, left: -30, bottom: 0 }}>
                <XAxis dataKey="d" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="n" fill="#1f7a55" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      {strongest.length > 0 && (
        <>
          <h4>{t("r.strongest")}</h4>
          <ul className="ov-list">
            {strongest.map((e) => (
              <li key={e.id}>
                <button onClick={() => onEvent(e)}>
                  <i style={{ background: e.color }} />
                  <span><b dir="auto">{e.heading}</b><small>{[e.info, e.date].filter(Boolean).join(" · ")}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>{t("r.planet")}</h3>
      {(planet.loading || warming.loading) && <p className="ov-muted">{t("common.loading")}</p>}
      {(planet.error || warming.error) && <p className="ov-error">{t("app.someFailed")}</p>}
      <div className="ov-vitals">
        {planet.data && <Vital name={t("r.co2")} unit="ppm" source="NOAA GML (Mauna Loa)" data={planet.data.co2} />}
        {planet.data && <Vital name={t("r.ch4")} unit="ppb" source="NOAA GML" data={planet.data.ch4} />}
        {warming.data && <Vital name={t("r.temp")} unit="°C" source="NOAA NCEI / NASA GISTEMP" data={warming.data} />}
        {planet.data && <Vital name={t("r.ice")} unit="M km²" source="NSIDC Sea Ice Index" data={planet.data.ice} />}
      </div>

      <h3>{t("r.space")}</h3>
      <div className="ov-stats">
        <div className="ov-stat"><span>{t("r.moon")}</span><b>{tonight.icon} <bdi dir="ltr">{tonight.lit}%</bdi></b></div>
        <div className="ov-stat"><span>{t("x.kp")}</span><b dir="ltr">{space.data?.kp != null ? `Kp ${space.data.kp}` : "—"}</b></div>
      </div>
      {space.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {space.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {space.data?.asteroidsOff && <p className="ov-muted">{t("g.jplOff")}</p>}
      {!!space.data?.asteroids.length && (
        <>
          <h4>{t("r.asteroids")}</h4>
          <ul className="ov-news">
            {space.data.asteroids.slice(0, 6).map((a) => (
              <li key={a.name + a.time}>
                <b dir="ltr">☄️ {a.name}</b>
                <small dir="ltr">{a.time} UTC · {formatNumber(a.km)} km · ~{formatNumber(a.size)} m · {a.speed} km/s</small>
              </li>
            ))}
          </ul>
          <p className="ov-source">{t("r.asteroidNote")} NASA/JPL.</p>
        </>
      )}
      {space.data && (
        <>
          <h4>{t("r.flares")}</h4>
          {!space.data.flares.length && <p className="ov-muted">{t("r.noFlares")}</p>}
          <ul className="ov-news">
            {space.data.flares.map((f) => <li key={f.time}><b dir="ltr">☀️ {f.level}</b><small>{when(f.time)} UTC</small></li>)}
          </ul>
          <p className="ov-source">NOAA SWPC</p>
        </>
      )}
    </div>
  );
}
