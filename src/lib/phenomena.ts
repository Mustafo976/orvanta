// Shared color scale for real NASA EONET event categories and USGS earthquake magnitudes.
// Warm hues indicate heat/fire/volcanic or strong seismic phenomena; cool hues indicate
// cold/ice/snow/water phenomena. These are categorical visual encodings, not temperature measurements.

export const EVENT_COLORS: Record<string, string> = {
  wildfires: "#d94f2a",
  drought: "#b8862b",
  tsunami: "#0f8f9c",
  blast: "#222b35",
  manmade: "#5b5f66",
  meteor: "#c2410c",
  volcanoes: "#b83124",
  temperatureExtremes: "#e07b26",
  severeStorms: "#7d55c4",
  floods: "#1d6fb8",
  seaLakeIce: "#2c8fd6",
  snow: "#5eb6e8",
  dustHaze: "#b8862b",
  landslides: "#8a6b4a",
  waterColor: "#2b9c95",
};

export const DEFAULT_EVENT_COLOR = "#6f8379";

export function eventColor(categoryId?: string, categoryTitle?: string): string {
  if (categoryId && EVENT_COLORS[categoryId]) return EVENT_COLORS[categoryId];
  const key = (categoryTitle || "").toLowerCase();
  if (key.includes("fire") || key.includes("heat") || key.includes("temperature")) return "#d94f2a";
  if (key.includes("volcan")) return "#b83124";
  if (key.includes("ice") || key.includes("snow") || key.includes("cold")) return "#2c8fd6";
  if (key.includes("flood") || key.includes("water")) return "#1d6fb8";
  if (key.includes("storm")) return "#7d55c4";
  return DEFAULT_EVENT_COLOR;
}

export function quakeColor(mag: number | null): string {
  if (mag === null) return "#b8862b";
  if (mag >= 7) return "#9b1c1c";
  if (mag >= 6) return "#d94f2a";
  if (mag >= 5) return "#e07b26";
  return "#d8a657";
}

export function quakeRadius(mag: number | null): number {
  if (mag === null) return 5;
  return Math.min(14, Math.max(5, 5 + (mag - 4) * 2));
}
