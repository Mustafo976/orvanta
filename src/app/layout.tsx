import type { Metadata, Viewport } from "next";
import { Source_Serif_4, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const serif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://orvanta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ORVANTA — Earth Intelligence & Research",
    template: "%s | ORVANTA",
  },
  description:
    "ORVANTA explores Earth's changing environment through satellite imagery, science, and technology.",
  applicationName: "ORVANTA",
  keywords: [
    "Earth observation",
    "satellite imagery",
    "environmental research",
    "NDVI",
    "remote sensing",
    "climate insights",
    "geospatial analysis",
  ],
  authors: [{ name: "Mustafo Nigmanjonov" }],
  creator: "Mustafo Nigmanjonov",
  publisher: "ORVANTA",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "ORVANTA",
    title: "ORVANTA — Earth Intelligence & Research",
    description:
      "ORVANTA explores Earth's changing environment through satellite imagery, science, and technology.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "ORVANTA — Earth Intelligence & Research",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ORVANTA — Earth Intelligence & Research",
    description:
      "ORVANTA explores Earth's changing environment through satellite imagery, science, and technology.",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
  category: "science",
};

export const viewport: Viewport = {
  themeColor: "#14283D",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${sans.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
