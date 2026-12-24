// Emergency telephone numbers from government pages, checked on 24 December 2026:
// UK Foreign Office travel advice (Open Government Licence v3.0), GOV.UK for the UK and the
// European Commission for EU countries. Order: one number for everything, police, ambulance,
// fire, source. An empty string means the source gives no such number.
type Numbers = [string, string, string, string, string];

const gov = (country: string) => `https://www.gov.uk/foreign-travel-advice/${country}/getting-help`;
const EU = "https://digital-strategy.ec.europa.eu/en/policies/112";

export const EMERGENCY: Record<string, Numbers> = {
  UZ: ["112", "102", "103", "101", gov("uzbekistan")],
  RU: ["112", "", "", "", gov("russia")],
  KZ: ["112", "102", "103", "101", gov("kazakhstan")],
  KG: ["112", "102", "103", "101", gov("kyrgyzstan")],
  TJ: ["", "102", "103", "101", gov("tajikistan")],
  TM: ["", "002", "003", "001", gov("turkmenistan")],
  AF: ["", "119", "", "", gov("afghanistan")],
  CN: ["", "110", "120", "119", gov("china")],
  IN: ["112", "", "", "", gov("india")],
  PK: ["", "15", "1122", "1122", gov("pakistan")],
  US: ["911", "", "", "", gov("usa")],
  CA: ["911", "", "", "", gov("canada")],
  MX: ["911", "", "", "", gov("mexico")],
  AR: ["", "911", "107", "100", gov("argentina")],
  BR: ["", "190", "192", "193", gov("brazil")],
  JP: ["", "110", "119", "119", gov("japan")],
  KR: ["", "112", "119", "119", gov("south-korea")],
  VN: ["112", "113", "115", "114", gov("vietnam")],
  ID: ["", "110", "118", "112", gov("indonesia")],
  AU: ["000", "", "", "", gov("australia")],
  NZ: ["111", "", "", "", gov("new-zealand")],
  SA: ["911", "", "", "", gov("saudi-arabia")],
  AE: ["", "999", "998", "997", gov("united-arab-emirates")],
  EG: ["", "122", "123", "180", gov("egypt")],
  IR: ["", "110", "115", "125", gov("iran")],
  UA: ["", "102", "103", "101", gov("ukraine")],
  BY: ["", "102", "103", "101", gov("belarus")],
  AZ: ["", "102", "103", "101", gov("azerbaijan")],
  GE: ["112", "", "", "", gov("georgia")],
  AM: ["911", "", "", "", gov("armenia")],
  TR: ["112", "", "", "", gov("turkey")],
  GB: ["999", "", "", "", "https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers"],
  ...Object.fromEntries("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" ").map((code) => [code, ["112", "", "", "", EU] as Numbers])),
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
