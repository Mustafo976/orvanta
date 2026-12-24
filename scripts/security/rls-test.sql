-- Two throwaway users; B must not read, change, delete or impersonate A's rows.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@example.test'), ('00000000-0000-0000-0000-00000000000b','b@example.test');

do $$
declare
  a constant uuid := '00000000-0000-0000-0000-00000000000a';
  b constant uuid := '00000000-0000-0000-0000-00000000000b';
  t record; col text; n int; total int := 0;
begin
  -- one row for A in every personal table
  insert into public.saved_observations (id, user_id, title, region_name, lat, lon, start_date, end_date, source) values ('00000000-0000-0000-0000-0000000000a2', a, 'A private', 'r', 1, 1, '2025-01-01', '2025-02-01', 's');
  insert into public.saved_locations (user_id, name, lat, lon) values (a, 'A home', 1, 1);
  insert into public.research_projects (id, user_id, title) values ('00000000-0000-0000-0000-0000000000a1', a, 'A project');
  insert into public.project_notes (project_id, user_id, body) values ('00000000-0000-0000-0000-0000000000a1', a, 'A note');
  insert into public.project_observations (project_id, observation_id, user_id) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', a);
  insert into public.favorites (user_id, publication_id) select a, id from public.research_publications limit 1;
  insert into public.user_preferences (user_id) values (a) on conflict do nothing;

  for t in select c.relname, c.relrowsecurity from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  loop
    if not t.relrowsecurity then raise exception 'RLS OFF on %', t.relname; end if;
    select attname into col from pg_attribute where attrelid = format('public.%I', t.relname)::regclass and attname in ('user_id') and not attisdropped;
    if col is null and t.relname = 'profiles' then col := 'id'; end if;
    continue when col is null;
    total := total + 1;
    set local role authenticated;
    perform set_config('request.jwt.claim.sub', b::text, true);
    execute format('select count(*) from public.%I where %I = %L', t.relname, col, a) into n;
    if n <> 0 then raise exception 'B can READ %', t.relname; end if;
    execute format('update public.%I set %I = %I where %I = %L', t.relname, col, col, col, a); get diagnostics n = row_count;
    if n <> 0 then raise exception 'B can UPDATE %', t.relname; end if;
    execute format('delete from public.%I where %I = %L', t.relname, col, a); get diagnostics n = row_count;
    if n <> 0 then raise exception 'B can DELETE %', t.relname; end if;
    reset role;
    raise notice 'isolated: %', t.relname;
  end loop;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', b::text, true);
  begin
    insert into public.saved_locations (user_id, name, lat, lon) values (a, 'forged', 1, 1);
    raise exception 'B can INSERT as A';
  exception when insufficient_privilege then raise notice 'insert as A refused';
  end;
  begin
    insert into public.project_notes (project_id, user_id, body) values ('00000000-0000-0000-0000-0000000000a1', b, 'into A project');
    raise exception using errcode = 'P0002', message = 'B can attach a note to A''s project';
  exception when insufficient_privilege then raise notice 'note into A project refused';
  end;
  reset role;
  raise notice 'personal tables tested: %', total;
end $$;
