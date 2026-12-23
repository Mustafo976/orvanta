"use client";

import { MapContainer, TileLayer, Marker, Popup, ImageOverlay, ZoomControl, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { formatTemp, tempColor, tempRGB, type Grid } from "@/lib/weather";

export type MapOverlay = { id: string; url: string; attribution: string; opacity: number; maxNativeZoom?: number };
export type MapEvent = {
  id: string; kind: string; lat: number; lon: number; title: string;
  detail?: string; date?: string; url?: string; color: string; size: number; pulse?: boolean;
};
export type View = { lats: number[]; lons: number[] };

const GLYPH: Record<string, string> = { fire: "🔥", volcano: "🌋", storm: "🌀", flood: "🌊", ice: "❄️", quake: "", other: "•", blast: "💥", drought: "🏜️", tsunami: "🌊" };

function eventIcon(e: MapEvent) {
  return L.divIcon({
    className: "",
    iconSize: [e.size, e.size],
    iconAnchor: [e.size / 2, e.size / 2],
    html: `<div class="ov-dot${e.pulse ? " is-pulsing" : ""}" style="width:${e.size}px;height:${e.size}px;background:${e.color};color:${e.color};font-size:${Math.round(e.size * 0.55)}px">${GLYPH[e.kind] ?? ""}</div>`,
  });
}

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** Sample points for the temperature field: evenly spaced on screen. */
function viewOf(map: L.Map): View {
  const b = map.getBounds().pad(0.08);
  const south = Math.max(-80, b.getSouth());
  const north = Math.min(80, b.getNorth());
  let west = b.getWest();
  let east = b.getEast();
  if (east - west > 340) { west = -170; east = 170; }
  const tall = map.getSize().y > map.getSize().x;
  const rows = tall ? 7 : 5;
  const cols = tall ? 5 : 8;
  const y0 = mercY(south), y1 = mercY(north);
  return {
    lats: Array.from({ length: rows }, (_, i) => invMercY(y0 + ((y1 - y0) * i) / (rows - 1))),
    lons: Array.from({ length: cols }, (_, i) => west + ((east - west) * i) / (cols - 1)),
  };
}

/** Bilinear interpolation of the sampled grid onto a small canvas, stretched by Leaflet. */
function paint(grid: Grid): string {
  const W = 160, H = 200;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(W, H);
  const rows = grid.lats.length, cols = grid.lons.length;
  for (let y = 0; y < H; y++) {
    const fr = (1 - y / (H - 1)) * (rows - 1);
    const r = Math.min(rows - 2, Math.floor(fr));
    for (let x = 0; x < W; x++) {
      const fc = (x / (W - 1)) * (cols - 1);
      const c = Math.min(cols - 2, Math.floor(fc));
      const kr = fr - r, kc = fc - c;
      let sum = 0, weight = 0;
      for (const [dr, dc, w] of [[0, 0, (1 - kr) * (1 - kc)], [0, 1, (1 - kr) * kc], [1, 0, kr * (1 - kc)], [1, 1, kr * kc]]) {
        const v = grid.values[r + dr]?.[c + dc];
        if (v !== null && v !== undefined) { sum += v * w; weight += w; }
      }
      if (!weight) continue;
      const [red, green, blue] = tempRGB(sum / weight);
      img.data.set([red, green, blue, 255], (y * W + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

function TemperatureField({ grid }: { grid: Grid }) {
  const url = useMemo(() => paint(grid), [grid]);
  const bounds: L.LatLngBoundsExpression = [
    [grid.lats[0], grid.lons[0]],
    [grid.lats[grid.lats.length - 1], grid.lons[grid.lons.length - 1]],
  ];
  return (
    <>
      <ImageOverlay url={url} bounds={bounds} opacity={0.5} zIndex={250} />
      {grid.lats.slice(1, -1).flatMap((lat, r) =>
        grid.lons.slice(1, -1).map((lon, c) => {
          const v = grid.values[r + 1]?.[c + 1];
          if (v === null || v === undefined) return null;
          return (
            <Marker
              key={`${r}-${c}-${v}`}
              position={[lat, lon]}
              interactive={false}
              zIndexOffset={-500}
              icon={L.divIcon({ className: "", iconSize: [34, 18], iconAnchor: [17, 9], html: `<div class="ov-temp" style="border-color:${tempColor(v)}">${formatTemp(v)}</div>` })}
            />
          );
        }),
      )}
    </>
  );
}

function Watcher({ lat, lon, flyKey, onPick, onView }: { lat: number; lon: number; flyKey: number; onPick: (lat: number, lon: number) => void; onView: (v: View) => void }) {
  const map = useMap();
  useMapEvents({
    click(e) { const p = e.latlng.wrap(); onPick(p.lat, p.lng); },
    moveend() { onView(viewOf(map)); },
  });
  const seen = useRef(0);
  useEffect(() => { onView(viewOf(map)); }, [map, onView]);
  useEffect(() => {
    if (flyKey === seen.current) return;
    seen.current = flyKey;
    map.setView([lat, lon], Math.max(map.getZoom(), 8));
  }, [flyKey, lat, lon, map]);
  useEffect(() => {
    const observer = new (window.ResizeObserver || class { observe() {} disconnect() {} })(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export default function MapView({
  lat, lon, flyKey, pointLabel, onPick, onView, overlays, basemap, labels, grid, events, sourceLabel,
}: {
  lat: number; lon: number; flyKey: number; pointLabel: string;
  onPick: (lat: number, lon: number) => void;
  onView: (v: View) => void;
  overlays: MapOverlay[]; basemap: "osm" | "sat"; labels: boolean;
  grid: Grid | null; events: MapEvent[]; sourceLabel: string;
}) {
  const view = useCallback((v: View) => onView(v), [onView]);
  const pin = useMemo(
    () => L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="ov-pin"><span>${pointLabel}</span><i></i></div>` }),
    [pointLabel],
  );
  return (
    <MapContainer center={[lat, lon]} zoom={5} minZoom={2} worldCopyJump zoomControl={false} className="ov-map">
      <ZoomControl position="bottomright" />
      {basemap === "sat" ? (
        <TileLayer attribution='<a href="https://cloudless.eox.at">Sentinel-2 cloudless</a> by EOX (modified Copernicus Sentinel data 2016), CC BY 4.0' url="https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg" maxNativeZoom={14} />
      ) : (
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      )}
      {overlays.map((o) => (
        <TileLayer key={o.url} url={o.url} attribution={o.attribution} opacity={o.opacity} maxNativeZoom={o.maxNativeZoom} zIndex={200} />
      ))}
      {grid && <TemperatureField grid={grid} />}
      {labels && basemap === "sat" && (
        <TileLayer attribution="&copy; OpenStreetMap contributors, EOX" url="https://tiles.maps.eox.at/wmts/1.0.0/overlay_bright_3857/default/g/{z}/{y}/{x}.png" maxNativeZoom={14} zIndex={300} />
      )}
      {events.map((e) => (
        <Marker key={e.id} position={[e.lat, e.lon]} icon={eventIcon(e)}>
          <Popup>
            <div style={{ fontSize: 12, maxWidth: 220 }}>
              <strong>{e.title}</strong>
              {e.detail ? <><br />{e.detail}</> : null}
              {e.date ? <><br />{e.date}</> : null}
              {e.url ? <><br /><a href={e.url} target="_blank" rel="noreferrer">{sourceLabel} ↗</a></> : null}
            </div>
          </Popup>
        </Marker>
      ))}
      <Marker position={[lat, lon]} icon={pin} interactive={false} zIndexOffset={1000} />
      <Watcher lat={lat} lon={lon} flyKey={flyKey} onPick={onPick} onView={view} />
    </MapContainer>
  );
}
