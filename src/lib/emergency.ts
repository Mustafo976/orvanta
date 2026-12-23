// Emergency telephone numbers, from Wikipedia's "List of emergency telephone numbers"
// (CC BY-SA 4.0), read in December 2026. Order: one number for everything, police,
// ambulance, fire, gas leak. An empty string means the list gives no separate number.
export const EMERGENCY: Record<string, [string, string, string, string, string]> = {
  UZ: ["", "102", "103", "101", "104"], RU: ["112", "102", "103", "101", "104"], KZ: ["112", "102", "103", "101", "104"],
  KG: ["112", "", "", "", ""], TJ: ["112", "102", "103", "101", "104"], TM: ["", "002", "003", "001", "004"],
  AF: ["", "119", "112", "119", ""], CN: ["", "110", "120", "119", ""], IN: ["112", "", "", "", ""], PK: ["", "15", "1122", "16", ""],
  US: ["911", "", "", "", ""], CA: ["911", "", "", "", ""], MX: ["911", "", "", "", ""], AR: ["911", "101", "107", "100", ""],
  BR: ["", "190", "192", "193", ""], GB: ["999", "", "", "", ""], DE: ["112", "110", "", "", ""], FR: ["112", "17", "15", "18", ""],
  ES: ["112", "", "", "", ""], IT: ["112", "", "", "", ""], TR: ["112", "", "", "", "187"], JP: ["", "110", "119", "119", ""],
  KR: ["", "112", "119", "119", ""], VN: ["", "113", "115", "114", ""], ID: ["112", "110", "119", "113", ""], AU: ["000", "", "", "", ""],
  SA: ["911", "999", "997", "998", ""], AE: ["", "999", "998", "997", ""], EG: ["", "122", "123", "180", "129"],
  IR: ["", "110", "115", "125", ""], UA: ["112", "102", "103", "101", "104"], BY: ["", "102", "103", "101", "104"],
  AZ: ["112", "102", "103", "101", "104"], GE: ["112", "", "", "", ""], AM: ["112", "102", "103", "101", "104"],
};

export const HAZARDS = ["quake", "flood", "fire", "storm", "heat", "cold", "volcano", "tsunami", "accident", "blackout"] as const;
export type Hazard = (typeof HAZARDS)[number];
export const HAZARD_ICON: Record<Hazard, string> = { quake: "🌎", flood: "🌊", fire: "🔥", storm: "🌪️", heat: "🥵", cold: "🥶", volcano: "🌋", tsunami: "🌊", accident: "⚠️", blackout: "💡" };

/** The advice that fits an event on the map, if any does. */
export function hazardOf(kind: string): Hazard | null {
  const map: Record<string, Hazard> = {
    quake: "quake", wildfires: "fire", volcanoes: "volcano", severeStorms: "storm", floods: "flood", tsunami: "tsunami",
    temperatureExtremes: "heat", snow: "cold", blast: "accident", manmade: "accident", dustHaze: "storm", landslides: "flood",
  };
  return map[kind] ?? null;
}

export const BAG = ["water", "food", "light", "radio", "power", "aid", "medicine", "documents", "cash", "clothes", "whistle", "masks"] as const;
