"use client";

import { MapContainer, TileLayer, CircleMarker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";

function ClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Recenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom(), { animate: true });
  }, [lat, lon, map]);
  return null;
}

export default function MapView({
  lat,
  lon,
  onMapClick,
  tileUrl,
  tileAttribution,
  tileOpacity,
}: {
  lat: number;
  lon: number;
  onMapClick: (lat: number, lon: number) => void;
  tileUrl: string;
  tileAttribution: string;
  tileOpacity: number;
}) {
  return (
    <MapContainer center={[lat, lon]} zoom={5} scrollWheelZoom={true} className="w-full h-full" style={{ background: "#081321", height: "100%", minHeight: 420 }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <TileLayer url={tileUrl} attribution={tileAttribution} opacity={tileOpacity} />
      <CircleMarker center={[lat, lon]} radius={8} pathOptions={{ color: "#D7B875", fillColor: "#D7B875", fillOpacity: 0.95, weight: 2 }} />
      <CircleMarker center={[lat, lon]} radius={18} pathOptions={{ color: "#7fd4e6", fillColor: "#7fd4e6", fillOpacity: 0.08, weight: 1 }} />
      <ClickHandler onMapClick={onMapClick} />
      <Recenter lat={lat} lon={lon} />
    </MapContainer>
  );
}
