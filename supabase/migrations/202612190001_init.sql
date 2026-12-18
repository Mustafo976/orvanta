-- ORVANTA initial schema
-- Independent project: Earth observation & research platform

create extension if not exists "pgcrypto";

-- Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  organization text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Research categories (public readable)
create table if not exists public.research_categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null,
  color text,
  created_at timestamptz not null default now()
);

alter table public.research_categories enable row level security;
create policy "research_categories_public_read" on public.research_categories
  for select using (true);

-- Research publications (public readable, sample/real labeled)
create table if not exists public.research_publications (
  id text primary key,
  slug text not null unique,
  title text not null,
  summary text not null,
  research_question text,
  region text,
  dataset_sources text[] not null default '{}',
  methodology text,
  analysis_period text,
  results text,
  limitations text,
  author text not null default 'ORVANTA Research',
  published_at date not null default current_date,
  is_sample boolean not null default false,
  category_slug text references public.research_categories(slug) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.research_publications enable row level security;
create policy "research_publications_public_read" on public.research_publications
  for select using (true);

-- Datasets catalog (public readable)
create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  provider text not null,
  description text,
  url text,
  resolution text,
  license text,
  created_at timestamptz not null default now()
);

alter table public.datasets enable row level security;
create policy "datasets_public_read" on public.datasets
  for select using (true);

-- Saved observations (private per user)
create table if not exists public.saved_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category_slug text references public.research_categories(slug) on delete set null,
  region_name text not null,
  lat double precision not null,
  lon double precision not null,
  start_date date not null,
  end_date date not null,
  source text not null,
  parameters jsonb not null default '{}'::jsonb,
  result_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint saved_observations_lat_range check (lat >= -90 and lat <= 90),
  constraint saved_observations_lon_range check (lon >= -180 and lon <= 180),
  constraint saved_observations_date_order check (start_date <= end_date)
);

create index if not exists saved_observations_user_id_idx on public.saved_observations(user_id, created_at desc);

alter table public.saved_observations enable row level security;
create policy "saved_observations_select_own" on public.saved_observations
  for select using (auth.uid() = user_id);
create policy "saved_observations_insert_own" on public.saved_observations
  for insert with check (auth.uid() = user_id);
create policy "saved_observations_update_own" on public.saved_observations
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "saved_observations_delete_own" on public.saved_observations
  for delete using (auth.uid() = user_id);

-- Saved locations (private per user)
create table if not exists public.saved_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  lat double precision not null,
  lon double precision not null,
  notes text,
  created_at timestamptz not null default now(),
  constraint saved_locations_lat_range check (lat >= -90 and lat <= 90),
  constraint saved_locations_lon_range check (lon >= -180 and lon <= 180)
);

create index if not exists saved_locations_user_id_idx on public.saved_locations(user_id, created_at desc);

alter table public.saved_locations enable row level security;
create policy "saved_locations_select_own" on public.saved_locations for select using (auth.uid() = user_id);
create policy "saved_locations_insert_own" on public.saved_locations for insert with check (auth.uid() = user_id);
create policy "saved_locations_update_own" on public.saved_locations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "saved_locations_delete_own" on public.saved_locations for delete using (auth.uid() = user_id);

-- Favorites (private per user)
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  publication_id text not null references public.research_publications(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, publication_id)
);

create index if not exists favorites_user_id_idx on public.favorites(user_id, created_at desc);

alter table public.favorites enable row level security;
create policy "favorites_select_own" on public.favorites for select using (auth.uid() = user_id);
create policy "favorites_insert_own" on public.favorites for insert with check (auth.uid() = user_id);
create policy "favorites_delete_own" on public.favorites for delete using (auth.uid() = user_id);

-- User preferences (private per user)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_map_layer text default 'truecolor',
  default_lat double precision,
  default_lon double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;
create policy "user_preferences_select_own" on public.user_preferences for select using (auth.uid() = user_id);
create policy "user_preferences_insert_own" on public.user_preferences for insert with check (auth.uid() = user_id);
create policy "user_preferences_update_own" on public.user_preferences for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Seed categories
insert into public.research_categories (id, slug, name, description, color) values
  ('forest-change', 'forest-change', 'Forest Change', 'Monitoring vegetation and forest-cover changes through satellite-derived indicators, seasonal comparison, and careful interpretation of land-surface signals.', '#4E8A64'),
  ('water-watch', 'water-watch', 'Water Watch', 'Exploring inland water bodies, surface-water variability, and the environmental factors that influence water availability over time.', '#5B8FB3'),
  ('urban-growth', 'urban-growth', 'Urban Growth', 'Studying urban expansion and land-use changes to understand how cities reshape surrounding landscapes and ecological systems.', '#B07C5A'),
  ('climate-insights', 'climate-insights', 'Climate Insights', 'Examining environmental indicators and long-term observations that help place local change in a broader climate context.', '#7FA6C5')
on conflict (id) do update set name=excluded.name, description=excluded.description, color=excluded.color;

-- Seed datasets
insert into public.datasets (name, provider, description, url, resolution, license) values
  ('MOD13Q1 Vegetation Indices (NDVI/EVI)', 'NASA LP DAAC / MODIS Terra', '16-day composite vegetation indices at 250 m resolution. Used by ORVANTA for NDVI observations.', 'https://modis.gsfc.nasa.gov/data/dataprod/mod13.php', '250 m, 16-day', 'Open (NASA Earthdata)'),
  ('NASA GIBS Imagery', 'NASA EOSDIS GIBS', 'Global tiled imagery layers for visualization (true color, NDVI, and more).', 'https://www.earthdata.nasa.gov/data/projects/gibs', 'Varies by layer', 'Open (NASA)'),
  ('NASA POWER Daily', 'NASA LaRC POWER', 'Daily meteorological and solar parameters for climate context.', 'https://power.larc.nasa.gov/', '0.5° x 0.625° (model)', 'Open (NASA)')
on conflict do nothing;

-- Seed sample publications (clearly labeled as samples/templates)
insert into public.research_publications (id, slug, title, summary, research_question, region, dataset_sources, methodology, analysis_period, results, limitations, author, published_at, is_sample, category_slug) values
  ('pub-ndvi-template', 'vegetation-change-observation-template', 'Vegetation Change Observation: A Reproducible NDVI Workflow',
   'A sample research template demonstrating how ORVANTA structures a satellite-based vegetation observation—defining a question, documenting data sources, comparing time periods, and reporting limitations transparently.',
   'How can multi-date satellite observations be used to document vegetation-signal change in a selected region, and what are the limits of that evidence?',
   'User-selected region (template)',
   array['NASA MODIS MOD13Q1 (NDVI), 250 m, 16-day composite, via ORNL DAAC MODIS/VIIRS Subset API','NASA GIBS true-color and NDVI imagery for visual context','NASA POWER daily agroclimatology variables for contextual interpretation'],
   '1) Define a geographic point and analysis window. 2) Retrieve MOD13Q1 NDVI observations for the location. 3) Apply the MODIS scale factor (0.0001) to convert raw values to NDVI units. 4) Group observations by year and compute period means. 5) Compare periods and visualize the time series. 6) Interpret alongside cloud/quality context and seasonal timing. This template describes the workflow; it is not a completed field study.',
   'User-defined (example: 2016–2024)',
   'No pre-filled results. When an observation is run in Explore Earth, measured NDVI values, period summaries, and charts are generated from the selected location and dates. Any interpretation must be grounded in those measured values and stated limitations.',
   'NDVI is a vegetation-signal indicator, not a direct measurement of forest area, biomass, or deforestation cause. MODIS 250 m pixels mix land covers. Cloud, smoke, snow, sensor angle, and seasonal phenology can affect values. Conclusions should be supported by quality screening, local context, and where possible higher-resolution or ground evidence.',
   'ORVANTA Research', '2026-12-19', true, 'forest-change'),
  ('pub-methods-note', 'reading-satellite-vegetation-indices', 'Reading Satellite Vegetation Indices Responsibly',
   'A methods note on what NDVI can and cannot tell us. Intended as a public reference for interpreting ORVANTA observations with scientific care.',
   'What does NDVI measure, and which common interpretation errors should non-specialists avoid?',
   'Global (methods note)',
   array['NASA/USGS Landsat and NASA MODIS vegetation index literature (general reference)','NASA Earthdata documentation'],
   'This note synthesizes standard remote-sensing practice for vegetation indices: definition of NDVI, scale factors, common data products, quality considerations, and interpretation boundaries. It is an explanatory reference, not a new empirical study.',
   'Not applicable',
   'Key takeaways: (1) NDVI reflects the normalized difference between near-infrared and red reflectance. (2) Higher values generally indicate denser or healthier green vegetation, but context matters. (3) Change in NDVI is evidence of surface-signal change, not automatic proof of a specific cause. (4) Responsible analysis reports source, resolution, date, processing, and uncertainty.',
   'This is a general educational note. It does not replace peer-reviewed methods for a specific ecosystem, sensor, or research question.',
   'ORVANTA Research', '2026-12-19', true, 'forest-change')
on conflict (id) do update set title=excluded.title, summary=excluded.summary, updated_at=now();
