# ORVANTA

**Earth Intelligence & Research**  
*Understand Our Planet. Discover What Changes.*

ORVANTA is an independent Earth-observation and research platform. It combines satellite imagery, open environmental datasets, and transparent methods so people can explore environmental change with evidence rather than speculation.

> This is an independent project built by Mustafo Nigmanjonov. It is not affiliated with, endorsed by, or partnered with NASA, ESA, USGS, or any university.

---

## 1. What ORVANTA does

- **Explore Earth:** interactive map with NASA GIBS imagery layers, selectable locations, and time ranges.
- **Real NDVI observations:** computes vegetation index observations from NASA MODIS MOD13Q1 (250 m, 16-day) via the ORNL DAAC MODIS/VIIRS Subset API.
- **Time-series chart:** shows measured NDVI values over the selected period with period-over-period comparison.
- **Provenance & limits:** every observation names its dataset, method, scale factor, and limitations.
- **Research areas:** Forest Change, Water Watch, Urban Growth, Climate Insights.
- **Research library:** publication templates and methods notes with explicit sample labeling—no fabricated findings.
- **Authentication:** Google sign-in via Supabase Auth, protected account pages, guest browsing.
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
git clone https://github.com/Mustafo976/orvanta.git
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

## 5. Google OAuth configuration

Google sign-in is wired in code at:

- `/auth/sign-in` — initiates OAuth
- `/auth/callback` — exchanges code for session

To enable it in Supabase:

1. Go to **Supabase Dashboard → Authentication → Providers → Google**.
2. Enable Google.
3. Create OAuth credentials in **Google Cloud Console → APIs & Services → Credentials**.
4. Set the **Authorized redirect URI** to:
   ```
   https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
   ```
5. Paste the Google **Client ID** and **Client Secret** into Supabase.
6. In **Supabase → Authentication → URL Configuration**, add:
   - Site URL: `https://YOUR_PRODUCTION_URL`
   - Redirect URLs: `https://YOUR_PRODUCTION_URL/auth/callback`, `http://localhost:3000/auth/callback`

No Google secrets are stored in this repository.

---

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

- Raw MOD13Q1 NDVI integers are scaled by `0.0001`.
- Fill/invalid values are excluded.
- Observations are split chronologically into two periods; means are compared.
- NDVI is a vegetation-signal indicator—not a direct measurement of forest area, biomass, or deforestation cause.
- Limitations displayed in the UI: spatial resolution, cloud/snow/smoke, seasonality, sensor angle, mixed pixels.

No scientific results are fabricated. If a provider is unavailable, the interface returns an explicit error.

---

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

The app is deployed on Vercel from the GitHub repository `Mustafo976/orvanta`.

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
