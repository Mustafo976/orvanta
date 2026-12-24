"use client";

import { MapContainer, TileLayer, Marker, Popup, ImageOverlay, ZoomControl, useMapEvents, useMap } from "./leaflet-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { colorAt, field, formatValue } from "@/lib/layers";
import type { Grid } from "@/lib/weather";
import type { Label } from "@/app/api/places/route";
import { AuroraLayer, Night, Plates, Ruler, Sites, type Mark } from "./map-extras";
import type { Aurora } from "@/app/api/aurora/route";
import type { Site } from "@/app/api/sites/route";

export type MapOverlay = { id: string; url: string; attribution: string; opacity: number; maxNativeZoom?: number };
export type MapEvent = {
  id: string; kind: string; lat: number; lon: number; title: string;
  detail?: string; date?: string; url?: string; color: string; size: number; pulse?: boolean;
  /** Set when the list source already gave everything there is to know. */
  facts?: [string, string][];
};
export type View = { lats: number[]; lons: number[] };

const GLYPH: Record<string, string> = { fire: "🔥", volcano: "🌋", storm: "🌀", flood: "🌊", ice: "❄️", quake: "", other: "•", blast: "💥", drought: "🏜️", tsunami: "🌊", dust: "🌫️", landslide: "⛰️", water: "🧪", manmade: "🏭", meteor: "☄️" };

function eventIcon(e: MapEvent) {
  return L.divIcon({
    className: "",
    iconSize: [e.size, e.size],
    iconAnchor: [e.size / 2, e.size / 2],
    html: `<div class="ov-dot${e.pulse ? " is-pulsing" : ""}" style="width:${e.size}px;height:${e.size}px;background:${e.color};color:${e.color};font-size:${Math.round(e.size * 0.55)}px">${GLYPH[e.kind] ?? ""}</div>`,
  });
}

/** The same place on the copy of the world that is on screen. */
const nearLon = (lon: number, center: number) => lon + 360 * Math.round((center - lon) / 360);
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** Sample points for the colour field: evenly spaced on screen, on whichever copy of the world is shown. */
function viewOf(map: L.Map): View {
  const b = map.getBounds().pad(0.08);
  const south = Math.max(-80, b.getSouth());
  const north = Math.min(80, b.getNorth());
  let west = b.getWest();
  let east = b.getEast();
  if (east - west > 350) { const c = map.getCenter().lng; west = c - 175; east = c + 175; }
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
  const stops = field(grid.layer).stops;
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
      const [red, green, blue] = colorAt(stops, sum / weight);
      img.data.set([red, green, blue, 255], (y * W + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

function ValueField({ grid }: { grid: Grid }) {
  const url = useMemo(() => paint(grid), [grid]);
  const def = field(grid.layer);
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
              key={`${grid.layer}-${r}-${c}-${v}`}
              position={[lat, lon]}
              interactive={false}
              zIndexOffset={-500}
              icon={L.divIcon({ className: "", iconSize: [38, 18], iconAnchor: [19, 9], html: `<div class="ov-temp" style="border-color:rgb(${colorAt(def.stops, v).join(",")})">${formatValue(def, v)}</div>` })}
            />
          );
        }),
      )}
    </>
  );
}

/** Open-Meteo asks for a link wherever its figures are shown. */
function Credit() {
  const map = useMap();
  useEffect(() => {
    const text = '<a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>';
    map.attributionControl?.addAttribution(text);
    return () => { map.attributionControl?.removeAttribution(text); };
  }, [map]);
  return null;
}

/**
 * Country borders without the English names printed on the tiles: only the orange border
 * pixels of the EOX overlay are kept. Names are drawn separately in the visitor's language.
 */
function Borders() {
  const map = useMap();
  useEffect(() => {
    const Layer = L.GridLayer.extend({
      createTile(coords: L.Coords, done: L.DoneCallback) {
        const tile = document.createElement("canvas");
        tile.width = tile.height = 256;
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const ctx = tile.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const data = ctx.getImageData(0, 0, 256, 256);
            for (let i = 0; i < data.data.length; i += 4) {
              const [r, g, b] = [data.data[i], data.data[i + 1], data.data[i + 2]];
              if (!(r > 120 && r - b > 45 && r > g && g > b)) data.data[i + 3] = 0;
            }
            ctx.putImageData(data, 0, 0);
          }
          done(undefined, tile);
        };
        img.onerror = () => done(new Error("tile"), tile);
        const n = 2 ** coords.z;
        img.src = `https://tiles.maps.eox.at/wmts/1.0.0/overlay_bright_3857/default/g/${coords.z}/${coords.y}/${((coords.x % n) + n) % n}.png`;
        return tile;
      },
    }) as unknown as new (o: L.GridLayerOptions) => L.GridLayer;
    const layer = new Layer({ zIndex: 300, maxNativeZoom: 14, attribution: '<a href="https://maps.eox.at">Overlay bright</a>: data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, rendering &copy; <a href="https://eox.at">EOX</a> and <a href="https://github.com/mapserver/basemaps">MapServer</a>' });
    layer.addTo(map);
    return () => { layer.remove(); };
  }, [map]);
  return null;
}

/** Country and city names, thinned out so that they never overlap. */
function Names({ labels, moved }: { labels: Label[]; moved: number }) {
  const map = useMap();
  const shown = useMemo(() => {
    void moved;
    const zoom = map.getZoom();
    const bounds = map.getBounds().pad(0.05);
    const center = map.getCenter().lng;
    const taken: [number, number, number, number][] = [];
    const out: { label: Label; lon: number }[] = [];
    for (const label of labels) {
      if (label.type === "city" && zoom < 4) continue;
      const lon = nearLon(label.lon, center);
      if (!bounds.contains([label.lat, lon])) continue;
      const p = map.latLngToContainerPoint([label.lat, lon]);
      const w = Math.min(150, label.name.length * 8 + 12);
      const box: [number, number, number, number] = [p.x - w / 2, p.y - 9, p.x + w / 2, p.y + 9];
      if (taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      taken.push(box);
      out.push({ label, lon });
      if (out.length >= 45) break;
    }
    return out;
  }, [labels, map, moved]);
  return (
    <>
      {shown.map(({ label, lon }) => (
        <Marker key={`${label.type}-${label.name}-${lon}`} position={[label.lat, lon]} interactive={false} zIndexOffset={-800}
          icon={L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="ov-name is-${label.type}">${escapeHtml(label.name)}</div>` })} />
      ))}
    </>
  );
}

function Watcher({ lat, lon, flyKey, onPick, onView, onMove }: { lat: number; lon: number; flyKey: number; onPick: (lat: number, lon: number, shownLon: number) => void; onView: (v: View) => void; onMove: () => void }) {
  const map = useMap();
  useMapEvents({
    click(e) { const p = e.latlng.wrap(); onPick(p.lat, p.lng, e.latlng.lng); },
    moveend() { onView(viewOf(map)); onMove(); },
  });
  const seen = useRef(0);
  useEffect(() => { onView(viewOf(map)); onMove(); }, [map, onView, onMove]);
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

export type Shown = MapEvent & { heading: string; info: string };

export default function MapView({
  lat, lon, flyKey, pointLabel, onPick, onView, overlays, basemap, labels, grid, events, words, onSave, onShare, onMore, night, aurora, plates, sites, ruler, onSite,
}: {
  lat: number; lon: number; flyKey: number; pointLabel: string;
  onPick: (lat: number, lon: number, shownLon: number) => void;
  onView: (v: View) => void;
  overlays: MapOverlay[]; basemap: "osm" | "sat"; labels: Label[] | null;
  grid: Grid | null; events: Shown[];
  words: { source: string; save: string; share: string; more: string };
  onSave: (e: Shown) => void; onShare: (e: Shown) => void; onMore: (e: Shown) => void;
  /** Day of the night shadow, or null to hide it. */
  night: string | null; aurora: Aurora | null; plates: boolean; sites: { list: Mark[]; color: string; fit?: [number, number][] }[]; ruler: [number, number][]; onSite: (s: Site) => void;
}) {
  const view = useCallback((v: View) => onView(v), [onView]);
  const [moved, setMoved] = useState(0);
  const [center, setCenter] = useState(lon);
  const mapRef = useRef<L.Map | null>(null);
  const onMove = useCallback(() => {
    setMoved((v) => v + 1);
    if (mapRef.current) setCenter(mapRef.current.getCenter().lng);
  }, []);
  const pin = useMemo(
    () => L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="ov-pin"><span>${pointLabel}</span><i></i></div>` }),
    [pointLabel],
  );
  return (
    <MapContainer ref={mapRef} attributionControl center={[lat, lon]} zoom={5} minZoom={2} worldCopyJump maxBounds={[[-85, -100000], [85, 100000]]} maxBoundsViscosity={1} zoomControl={false} className="ov-map">
      <ZoomControl position="bottomright" />
      <Credit />
      {basemap === "sat" ? (
        <TileLayer attribution='<a href="https://cloudless.eox.at">EOxCloudless 2016</a> by EOX (contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>' url="https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg" maxNativeZoom={14} />
      ) : (
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      )}
      {overlays.map((o) => (
        <TileLayer key={o.url} url={o.url} attribution={o.attribution} opacity={o.opacity} maxNativeZoom={o.maxNativeZoom} zIndex={200} />
      ))}
      {grid && <ValueField grid={grid} />}
      {basemap === "sat" && <Borders />}
      {labels && basemap === "sat" && <Names labels={labels} moved={moved} />}
      {night && <Night date={night} />}
      {aurora && <AuroraLayer data={aurora} />}
      {plates && <Plates center={center} />}
      {sites.map((group) => <Sites key={group.color} sites={group.list} color={group.color} fit={group.fit} center={center} moreLabel={words.more} onPick={onSite} />)}
      <Ruler points={ruler} />
      {events.map((e) => (
        <Marker key={e.id} position={[e.lat, nearLon(e.lon, center)]} icon={eventIcon(e)}>
          <Popup>
            <div style={{ fontSize: 12, maxWidth: 220 }} dir="auto">
              <strong>{e.heading}</strong>
              {e.info ? <><br />{e.info}</> : null}
              {e.date ? <><br />{e.date}</> : null}
              {e.url ? <><br /><a href={e.url} target="_blank" rel="noreferrer">{words.source} ↗</a></> : null}
              <div className="ov-pop">
                <button className="is-main" onClick={() => onMore(e)}>{words.more}</button>
                <button onClick={() => onSave(e)}>⭐ {words.save}</button>
                <button onClick={() => onShare(e)}>↗ {words.share}</button>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
      <Marker position={[lat, nearLon(lon, center)]} icon={pin} interactive={false} zIndexOffset={1000} />
      <Watcher lat={lat} lon={lon} flyKey={flyKey} onPick={onPick} onView={view} onMove={onMove} />
    </MapContainer>
  );
}
