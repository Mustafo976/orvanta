# ORVANTA — Production Status

## Current: 1.8.0 (24 December 2026)
- News headlines and the day chronicle are switched off (`NEXT_PUBLIC_NEWS`), pending legal advice.
- The medical card asks for agreement before anything about health is stored.
- Live: <https://orvanta-blush.vercel.app>. Guest access only; registration disabled in Supabase.
- Per-request script nonces (CSP), API rate limit at the edge, first-aid text hidden pending qualified review.
- Contact mailbox configured; it has not been confirmed as monitored. No operator has been appointed.
- Source and licence register: [LICENSES.md](LICENSES.md).
- **Not ready for public announcement:** an adult operator and professional legal review are still needed.

---

## History (19 December 2026, outdated: accounts and Google sign-in are now switched off)

Last updated: 2026-12-19 (final)

## Infrastructure

| Item | Status | Details |
| --- | --- | --- |
| Local folder | Complete | `~/Projects/orvanta` |
| Independent codebase | Complete | Next.js 16 + TypeScript, no EduBridge code reused |
| GitHub repo | Complete | this repository |
| Supabase project | Created | `orvanta`, ref `zcstrxcuinuuhbbfddhy`, region `eu-central-1`, plan: free org `BrightMinds` |
| Supabase schema | Applied | Migration `202612190001_init.sql` executed; 8 tables verified |
| RLS | Applied | All tables RLS-enabled; own-row policies verified |
| Vercel project | Complete | `bright-minds11/orvanta` |
| Deployment | READY | Production URL: <https://orvanta-blush.vercel.app>; deployment ID `dpl_2ho2UN8ttGZjWHmpZG6xBatTaH8m`; smoke tests passed on all public routes. |

## Implemented & verified

- Homepage, Explore Earth, Research Areas (index + 4 detail pages), Research Library (index + detail), About, Account, Sign-in.
- Guest access to all public pages.
- NASA GIBS map layers; NASA MODIS NDVI via ORNL DAAC chunked API (max 10 dates/request respected).
- NASA POWER climate context API route.
- Period comparison, chart, methodology, limitations, source attribution.
- Profile, saved observations, favorites, RLS enforcement.
- PWA manifest, service worker, offline page, icons, OG image, sitemap, robots.
- TypeScript check: pass. ESLint: pass (0 errors). Production build: pass. Unit tests: 3/3 pass.

## Incomplete / manual actions

### 1. Google OAuth credentials (owner action)

Google sign-in code and callback are complete, but Supabase needs OAuth credentials.

**Where:** Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application).  
**Then:** Supabase Dashboard → Authentication → Providers → Google → enable and paste Client ID/Secret.  
**Redirect URI:** `https://zcstrxcuinuuhbbfddhy.supabase.co/auth/v1/callback`  
**Supabase URL config:** add production Vercel URL to Site URL and Redirect URLs.

Until this is configured, clicking “Continue with Google” will return a provider error. Guests can still explore public content.

### 2. Full authenticated-user QA

Google OAuth is required to test a real authenticated session end-to-end (save observation, favorites, sign-out). The code and RLS policies are in place, but cannot be verified without configured OAuth credentials.

### 3. Expanded research workflows

Water Watch, Urban Growth, and Climate Insights are documented research-area pages with planned workflows. They do not claim completed findings. Climate context data integration exists server-side; a dedicated trends UI is a future enhancement.

### 4. Data provider notices

ORNL DAAC MODIS subset API limits requests to 10 dates. The implementation fetches in 140-day chunks. Very large date ranges take longer; the UI limits ranges to 5 years.

## EduBridge preservation

EduBridge-AI Supabase project (`rusbaqnmaorchdkllpqk`) remained `ACTIVE_HEALTHY`. It was inspected read-only (table list, RLS policies) and was **not** modified, paused, deleted, or overwritten. A new independent Supabase project (`orvanta`) was created successfully without pausing EduBridge, so no backup of EduBridge was required for capacity reasons.

## Security notes

- No service-role keys or Google secrets committed.
- `.env.local` is git-ignored.
- Public anon/publishable key only used in browser/server public client contexts.
- API routes validate coordinates and dates and cap ranges.
- All personal tables enforce RLS with owner-only policies.
