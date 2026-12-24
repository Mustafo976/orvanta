// Content Security Policy. Scripts run only with the per-request nonce (or are loaded by such a script).
// Styles keep 'unsafe-inline': the map and the charts position elements with style attributes.
import { ACCOUNTS_ENABLED, NEWS_ENABLED } from "@/lib/config";

const dev = process.env.NODE_ENV === "development";
const connect = [
  "'self'", "https://*.open-meteo.com", "https://overpass-api.de", "https://overpass.private.coffee",
  "https://*.wikipedia.org",
  ...(NEWS_ENABLED ? ["https://api.gdeltproject.org"] : []),
  "https://services.swpc.noaa.gov",
  "https://gibs.earthdata.nasa.gov", "https://tiles.maps.eox.at", "https://tile.openstreetmap.org",
  ...(ACCOUNTS_ENABLED ? ["https://*.supabase.co"] : []),
  ...(dev ? ["ws:"] : []),
];

export function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connect.join(" ")}`,
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
