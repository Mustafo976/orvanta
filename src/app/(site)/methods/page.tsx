import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLocale } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "Methods" };

// Keep in step with lib/outlook.ts (risks, canDo), lib/places.ts and lib/data/ndvi.ts.
const SECTIONS = [
  ["What is what", "Figures from providers are shown with their source. Averages, differences, warnings and “can I today” are calculated by ORVANTA with the simple rules below. None of them is an official government warning, and what they mean for you is your own judgement."],
  ["Warnings for the next 48 hours", "- Heat: feels like 35 °C or more (serious from 40)", "- Cold: feels like −15 °C or less (serious from −25)", "- Ice: freezing rain or drizzle, or at most 1 °C after rain in the last 12 hours", "- Snow: 3 cm or more in total (serious from 15)", "- Rain: 20 mm in total, or 5 mm in one hour", "- Wind: gusts of 60 km/h or more (serious from 90)", "- UV index 6 or more (serious from 8)", "- Air: US AQI above 100 (serious above 150); dust above 100 µg/m³", "- Fog: fog code or visibility under 1 km. Thunder: thunderstorm code. Pressure: change of 8 hPa in 24 hours"],
  ["Weekly notes for saved places", "- Heat from 35 °C, frost from −10 °C, freezing from 0 °C, rain from 20 mm a day, snow and thunder by weather code"],
];

export default async function MethodsPage() {
  const locale = await getLocale();
  return (
    <LegalPage eyebrow="ORVANTA" title={t(locale, "g.methods")} sections={[...SECTIONS, ["NDVI", t(locale, "g.ndviMethod")]]} />
  );
}
