import type { Metadata, Viewport } from "next";
import { Source_Serif_4, Inter } from "next/font/google";
import "./globals.css";
import "./app.css";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { getLocale } from "@/lib/i18n/server";
import { getDir } from "@/lib/i18n/config";

const serif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin", "cyrillic", "latin-ext", "greek", "vietnamese"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic", "latin-ext", "greek", "vietnamese"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://orvanta-blush.vercel.app";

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
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "ORVANTA",
    title: "ORVANTA — Earth Intelligence & Research",
    description:
      "ORVANTA explores Earth's changing environment through satellite imagery, science, and technology.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "ORVANTA — Earth Intelligence & Research" }],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "ORVANTA — Earth Intelligence & Research",
    description:
      "ORVANTA explores Earth's changing environment through satellite imagery, science, and technology.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: true, follow: true },
  category: "science",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const dir = getDir(locale);
  return (
    <html lang={locale} dir={dir}>
      <body className={`${serif.variable} ${sans.variable} antialiased`}>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
