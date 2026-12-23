"use client";

import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";

function ClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({ click(e) { onMapClick(e.latlng.lat, e.latlng.lng); } });
  return null;
}

function Recenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lon], map.getZoom(), { animate: true }); }, [lat, lon, map]);
  return null;
}

export type MapOverlay = {
  id: string;
  url: string;
  attribution: string;
  opacity: number;
  maxNativeZoom?: number;
};

export type MapMarker = { id: string; lat: number; lon: number; label: string; kind?: string };

export type PhenomenonMarker = {
  id: string;
  lat: number;
  lon: number;
  label: string;
  detail?: string;
  date?: string | null;
  url?: string | null;
  color: string;
  radius: number;
};

const savedIcon = new L.DivIcon({
  className: "",
  html: `<div style="width:12px;height:12px;border-radius:999px;background:#7fd4e6;border:2px solid #f3f7fb;box-shadow:0 0 0 3px rgba(127,212,230,0.25)"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

export default function MapView({
  lat, lon, onMapClick, overlays, markers, basemap, phenomena = [], sourceLabel = "Source",
}: {
  lat: number;
  lon: number;
  onMapClick: (lat: number, lon: number) => void;
  overlays: MapOverlay[];
  markers: MapMarker[];
  basemap: "osm" | "sat";
  phenomena?: PhenomenonMarker[];
  sourceLabel?: string;
}) {
  return (
    <MapContainer center={[lat, lon]} zoom={5} scrollWheelZoom={true} className="w-full h-full" style={{ background: "#dfe8e3", height: "100%", minHeight: 420 }}>
      {basemap === "sat" ? (
        <TileLayer attribution='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics' url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
      ) : (
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      )}
      {overlays.map((o) => (
        <TileLayer key={o.id} url={o.url} attribution={o.attribution} opacity={o.opacity} maxNativeZoom={o.maxNativeZoom} />
      ))}
      {phenomena.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lon]}
          radius={p.radius}
          pathOptions={{ color: "#ffffff", fillColor: p.color, fillOpacity: 0.88, weight: 1.5 }}
        >
          <Popup>
            <div style={{fontSize:12, maxWidth:240}}>
              <strong>{p.label}</strong>
              {p.detail ? <><br />{p.detail}</> : null}
              {p.date ? <><br />{p.date.slice(0, 10)}</> : null}
              <br /><span style={{color:"#6f8379"}}>{p.lat.toFixed(3)}, {p.lon.toFixed(3)}</span>
              {p.url ? <><br /><a href={p.url} target="_blank" rel="noreferrer" style={{color:"#2f7a57"}}>{sourceLabel} ↗</a></> : null}
            </div>
          </Popup>
        </CircleMarker>
      ))}
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lon]} icon={savedIcon}>
          <Popup><div style={{fontSize:12}}><strong>{m.label}</strong><br />{m.lat.toFixed(4)}, {m.lon.toFixed(4)}{m.kind ? <><br />{m.kind}</> : null}</div></Popup>
        </Marker>
      ))}
      <CircleMarker center={[lat, lon]} radius={8} pathOptions={{ color: "#1f7a45", fillColor: "#6fe3a1", fillOpacity: 0.95, weight: 2 }} />
      <CircleMarker center={[lat, lon]} radius={18} pathOptions={{ color: "#7fd4e6", fillColor: "#7fd4e6", fillOpacity: 0.08, weight: 1 }} />
      <ClickHandler onMapClick={onMapClick} />
      <Recenter lat={lat} lon={lon} />
    </MapContainer>
  );
}
