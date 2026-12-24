import type { NextConfig } from "next";

// Inline scripts and styles are what Next.js and the map use; everything else is listed by name.
const connect = [
  "'self'", "https://*.open-meteo.com", "https://overpass-api.de", "https://overpass.private.coffee",
  "https://*.wikipedia.org", "https://api.gdeltproject.org", "https://services.swpc.noaa.gov",
  "https://gibs.earthdata.nasa.gov", "https://tiles.maps.eox.at", "https://tile.openstreetmap.org",
  ...(process.env.NEXT_PUBLIC_ACCOUNTS === "on" ? ["https://*.supabase.co"] : []),
  ...(process.env.NODE_ENV === "development" ? ["ws:"] : []),
];
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "gibs.earthdata.nasa.gov" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // OpenStreetMap's tile policy needs a referrer, so only the origin is sent to others.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=(), usb=()" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
