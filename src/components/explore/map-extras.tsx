"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleMarker, ImageOverlay, Polygon, Polyline, Popup, Tooltip, useMap } from "./leaflet-react";
import { nightPolygon } from "@/lib/astro";
import type { Aurora } from "@/app/api/aurora/route";
import type { Site } from "@/app/api/sites/route";

const nearLon = (lon: number, center: number) => lon + 360 * Math.round((center - lon) / 360);

/** The night side, moving with the clock. */
export function Night({ date }: { date: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  // A chosen day shows the shadow at the current clock time of that day.
  const points = useMemo(() => {
    const at = new Date(now);
    const [y, m, d] = date.split("-").map(Number);
    at.setFullYear(y, m - 1, d);
    return nightPolygon(at);
  }, [date, now]);
  return <Polygon positions={points} pathOptions={{ stroke: false, fillColor: "#0b1330", fillOpacity: 0.42 }} interactive={false} />;
}

export function AuroraLayer({ data }: { data: Aurora }) {
  const url = useMemo(() => {
    const W = 360, H = 360;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    const value = new Map(data.points.map(([lon, lat, v]) => [`${lon},${lat}`, v]));
    const top = Math.log(Math.tan(Math.PI / 4 + (85 * Math.PI) / 360));
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      // Rows are spaced as on the map projection, not evenly in degrees.
      const lat = Math.round(((2 * Math.atan(Math.exp(top - (2 * top * y) / (H - 1))) - Math.PI / 2) * 180) / Math.PI);
      for (let x = 0; x < W; x++) {
        const v = value.get(`${(x + 180) % 360},${lat}`);
        if (v) img.data.set([60, 255, 150, Math.min(220, 40 + v * 4)], (y * W + x) * 4);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
  }, [data]);
  return (
    <>
      {[-360, 0, 360].map((shift) => <ImageOverlay key={shift} url={url} bounds={[[-85, -180 + shift], [85, 180 + shift]]} zIndex={260} />)}
    </>
  );
}

/** Boundaries of tectonic plates (PB2002, ODC-By). */
export function Plates({ center }: { center: number }) {
  const [lines, setLines] = useState<[number, number][][]>([]);
  useEffect(() => {
    let gone = false;
    fetch("/data/plates.json").then((r) => r.json()).then((d: { lines: [number, number][][] }) => {
      if (!gone) setLines(d.lines.map((l) => l.map(([x, y]) => [y, x])));
    }).catch(() => {});
    return () => { gone = true; };
  }, []);
  const world = Math.round(center / 360) * 360;
  const shown = useMemo(() => [-360, 0, 360].flatMap((shift) => lines.map((l) => l.map(([y, x]) => [y, x + shift + world] as [number, number]))), [lines, world]);
  return <Polyline positions={shown} pathOptions={{ color: "#ff5a36", weight: 1.6, opacity: 0.85 }} interactive={false} />;
}

/** A mapped point; places that help also carry directions and a phone. */
export type Mark = Site & { route?: string; phone?: string };

/** Brings a set of found places into view once. */
function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    const list = JSON.parse(key) as [number, number][];
    if (list.length) map.fitBounds(list, { padding: [50, 50], maxZoom: 15 });
  }, [key, map]);
  return null;
}

export function Sites({ sites, color, center, moreLabel, onPick, fit }: { sites: Mark[]; color: string; center: number; moreLabel: string; onPick: (s: Site) => void; fit?: [number, number][] }) {
  return (
    <>
      {fit && <Fit points={fit} />}
      {sites.map((s) => (
        <CircleMarker key={`${s.name}-${s.lat}-${s.lon}`} center={[s.lat, nearLon(s.lon, center)]} radius={6} pathOptions={{ color: "#fff", weight: 1.5, fillColor: color, fillOpacity: 0.95 }} bubblingMouseEvents={false}>
          <Popup>
            <div style={{ fontSize: 12 }} dir="auto">
              <strong>{s.name}</strong>
              <div className="ov-pop">
                {s.route ? <a href={s.route} target="_blank" rel="noreferrer">🧭</a> : <button className="is-main" onClick={() => onPick(s)}>{moreLabel}</button>}
                {s.phone && <a href={`tel:${s.phone.replace(/[^+\d]/g, "")}`} dir="ltr">📞 {s.phone}</a>}
              </div>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </>
  );
}

export function Ruler({ points }: { points: [number, number][] }) {
  return (
    <>
      {points.length > 2 && <Polygon positions={points} pathOptions={{ stroke: false, fillColor: "#ffd166", fillOpacity: 0.2 }} interactive={false} />}
      {points.length > 1 && <Polyline positions={points} pathOptions={{ color: "#ffd166", weight: 3, dashArray: "6 6" }} interactive={false} />}
      {points.map((p, i) => (
        <CircleMarker key={i} center={p} radius={5} pathOptions={{ color: "#3b2f00", weight: 2, fillColor: "#ffd166", fillOpacity: 1 }} interactive={false}>
          <Tooltip direction="top">{i + 1}</Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}
