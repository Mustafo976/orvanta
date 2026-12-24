# ORVANTA

**Earth Intelligence & Research**  
*Understand Our Planet. Discover What Changes.*

ORVANTA is an independent Earth-observation and research platform. It combines satellite imagery, open environmental datasets, and transparent methods so people can explore environmental change with evidence rather than speculation.

> This is an independent project. It is not affiliated with, endorsed by, or partnered with NASA, ESA, USGS, or any university.

---

## 1. What ORVANTA does

- **Explore Earth:** interactive map with NASA GIBS imagery layers, selectable locations, and time ranges.
- **Real NDVI observations:** computes vegetation index observations from NASA MODIS MOD13Q1 (250 m, 16-day) via the ORNL DAAC MODIS/VIIRS Subset API.
- **Time-series chart:** shows measured NDVI values over the selected period with period-over-period comparison.
- **Provenance & limits:** every observation names its dataset, method, scale factor, and limitations.
- **Research areas:** Forest Change, Water Watch, Urban Growth, Climate Insights.
- **Research library:** publication templates and methods notes with explicit sample labeling—no fabricated findings.
- **Guest access:** no registration. Accounts (Supabase Auth, protected pages) stay in the code but are switched off; see Launch settings.
- **Private user data:** saved observations and favorites protected by Supabase Row Level Security (RLS).
- **PWA:** installable web manifest, icons, service worker, and offline fallback page.

---

## 2. Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, custom design system |
| Components | Custom component system (shadcn-style patterns), lucide-react icons |
| Maps | Leaflet + react-leaflet, NASA GIBS WMTS layers |
| Charts | Recharts |
| Backend | Supabase PostgreSQL, Supabase Auth, Supabase RLS |
| Server client | @supabase/ssr |
| Hosting | Vercel |
| Data | NASA MODIS MOD13Q1 (ORNL DAAC), NASA GIBS, NASA POWER |

---

## 3. Local setup

### Requirements

- Node.js 22+
- npm 10+
- Supabase CLI (for migrations; optional)
- Git

### Install

```bash
git clone <repository-url>
cd orvanta
npm install
cp .env.example .env.local
# Fill in your Supabase URL and publishable/anon key in .env.local
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Variable | Where used | Required | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Client & server | Yes | Local: `http://localhost:3000`; production: your Vercel URL. |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & server | Yes | `https://PROJECT_REF.supabase.co`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & server | Yes | Supabase publishable/anon key. Safe for public client. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | No | Used only by optional admin scripts. Never prefix with `NEXT_PUBLIC_`. |
| `NASA_EARTHDATA_TOKEN` | Server only | No | Not required for current public data sources. |

`.env.local` is git-ignored. Never commit credentials.

---

## 4. Supabase setup

The production project is named `orvanta`, a separate project from EduBridge-AI.

### Schema & migrations

All database structure lives in `supabase/migrations/202612190001_init.sql`.

To apply locally or to a new project:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The migration creates:

- `profiles` (private, RLS)
- `research_categories` (public read)
- `research_publications` (public read, sample labeling)
- `datasets` (public read)
- `saved_observations` (private per user, RLS)
- `saved_locations` (private per user, RLS)
- `favorites` (private per user, RLS)
- `user_preferences` (private per user, RLS)
- Triggers for automatic profile creation on signup

It also seeds four research categories, three dataset records, and two clearly labeled sample publications.

### Row Level Security

RLS is enabled on every table. Personal tables allow users to read, insert, update, and delete only rows where `auth.uid() = user_id` (or `id` for profiles). Public research tables are select-only.

---

## 5. Launch settings

| Variable | Effect |
| --- | --- |
| `NEXT_PUBLIC_NEWS` | `on` restores news headlines and the day chronicle. Off pending legal advice on news aggregation. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Private mailbox shown on the Contact page. Also required before NASA/JPL (asteroids, meteors) is called. |
| `NEXT_PUBLIC_ACCOUNTS=on` | Turns sign-in and account pages back on. Before that: a responsible adult operator, custom SMTP in Supabase, self-service account deletion, updated privacy and terms. |
| `PHOTON_URL` | Another Photon server for place names, if the public one is not enough. |

The register of data sources and their licences is `src/lib/sources.ts` (shown at `/data-attribution`).
After changing dependencies run `node scripts/third-party-licenses.mjs`.

## 6. Scientific data sources

ORVANTA uses legitimate open data sources:

1. **NASA MODIS MOD13Q1 Vegetation Indices**  
   NDVI values at 250 m resolution, 16-day composites.  
   Accessed through the **ORNL DAAC MODIS/VIIRS Subset API** (public, no API key).  
   <https://modis.ornl.gov/data/modis_webservice.html>

2. **NASA GIBS (Global Imagery Browse Services)**  
   Map visualization layers including MODIS/VIIRS true color and MODIS NDVI.  
   <https://www.earthdata.nasa.gov/data/projects/gibs>

3. **NASA POWER Daily API**  
   Temperature and precipitation context.  
   <https://power.larc.nasa.gov/>

### NDVI method

MODIS MOD13Q1 v6.1, one 250 m pixel. Observations with pixel reliability 0 or 1 are kept. The chosen
period (one year at most) is compared with the same composite dates one year earlier; no difference is
shown with fewer than 3 pairs or when part of the download failed. NDVI is a vegetation signal, not a
measurement of forest area or proof of a cause.

## 7. Development commands

```bash
npm run dev      # development server
npm run build    # production build
npm start        # production server
npm run lint     # ESLint
npm test         # unit tests
npx tsc --noEmit # TypeScript check
```

---

## 8. Deployment

The app is deployed on Vercel from its GitHub repository.

Production environment variables must be set in **Vercel → Project → Settings → Environment Variables**:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Production branch: `main`.

---

## 9. Project structure

```
public/            logos, icons, PWA manifest, service worker, OG image
src/app/           Next.js App Router pages & API routes
src/components/    layout, home, explorer, UI
src/features/      reserved for future research modules
src/lib/supabase/  browser, server, middleware clients
src/lib/data/      scientific data integration
src/types/         TypeScript types
supabase/migrations/ version-controlled SQL
docs/              production status & notes
tests/             unit tests
```

---

## 10. License

No license has been deliberately selected yet. All rights reserved unless stated otherwise.
