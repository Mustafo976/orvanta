-- ORVANTA workspace expansion: projects, notes, location labels, observation links

create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  objective text,
  status text not null default 'active' check (status in ('active','archived','draft')),
  region_name text,
  lat double precision,
  lon double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_projects_user_idx on public.research_projects(user_id, updated_at desc);
alter table public.research_projects enable row level security;
create policy "research_projects_select_own" on public.research_projects for select using (auth.uid() = user_id);
create policy "research_projects_insert_own" on public.research_projects for insert with check (auth.uid() = user_id);
create policy "research_projects_update_own" on public.research_projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "research_projects_delete_own" on public.research_projects for delete using (auth.uid() = user_id);

create table if not exists public.project_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.research_projects(id) on delete cascade,
  observation_id uuid references public.saved_observations(id) on delete set null,
  title text,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_notes_user_idx on public.project_notes(user_id, updated_at desc);
create index if not exists project_notes_project_idx on public.project_notes(project_id, updated_at desc);
alter table public.project_notes enable row level security;
create policy "project_notes_select_own" on public.project_notes for select using (auth.uid() = user_id);
create policy "project_notes_insert_own" on public.project_notes for insert with check (auth.uid() = user_id);
create policy "project_notes_update_own" on public.project_notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "project_notes_delete_own" on public.project_notes for delete using (auth.uid() = user_id);

-- link observations to projects
create table if not exists public.project_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.research_projects(id) on delete cascade,
  observation_id uuid not null references public.saved_observations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (project_id, observation_id)
);
create index if not exists project_observations_project_idx on public.project_observations(project_id, created_at desc);
alter table public.project_observations enable row level security;
create policy "project_observations_select_own" on public.project_observations for select using (auth.uid() = user_id);
create policy "project_observations_insert_own" on public.project_observations for insert with check (auth.uid() = user_id);
create policy "project_observations_delete_own" on public.project_observations for delete using (auth.uid() = user_id);

-- add label to saved locations for UX
alter table public.saved_locations add column if not exists label text;

-- updated_at triggers
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists research_projects_updated_at on public.research_projects;
create trigger research_projects_updated_at before update on public.research_projects for each row execute procedure public.set_updated_at();
drop trigger if exists project_notes_updated_at on public.project_notes;
create trigger project_notes_updated_at before update on public.project_notes for each row execute procedure public.set_updated_at();
