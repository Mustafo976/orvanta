-- Tightens two policies and two functions. No data is changed.
-- Advisor warnings: the new-user helper is only for its trigger, and the timestamp helper gets a fixed search path.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
alter function public.set_updated_at() set search_path = '';

-- A note or link may only point at a project (and observation) of the same user.
alter policy "project_notes_insert_own" on public.project_notes with check (
  auth.uid() = user_id and (project_id is null or exists (select 1 from public.research_projects p where p.id = project_id and p.user_id = auth.uid())));
alter policy "project_notes_update_own" on public.project_notes with check (
  auth.uid() = user_id and (project_id is null or exists (select 1 from public.research_projects p where p.id = project_id and p.user_id = auth.uid())));
alter policy "project_observations_insert_own" on public.project_observations with check (
  auth.uid() = user_id
  and exists (select 1 from public.research_projects p where p.id = project_id and p.user_id = auth.uid())
  and exists (select 1 from public.saved_observations o where o.id = observation_id and o.user_id = auth.uid()));
