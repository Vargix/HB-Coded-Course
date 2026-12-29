-- Fiber Optic Provisioning: tables, access rules and workflow.
-- The website can only read tables. Every change goes through a function that checks who is asking.

create schema app;
revoke all on schema app from public;
grant usage on schema app to authenticated;

create type public.user_type as enum ('requester', 'supervisor', 'fo_supervisor', 'fo_engineer');
create type public.request_status as enum ('draft', 'supervisor_review', 'awaiting_assignment', 'under_assessment', 'fo_approval', 'reassessment', 'execution', 'closed', 'returned');
create type public.link_type as enum ('permanent', 'temporary');
create type public.activity_action as enum ('submitted', 'resubmitted', 'amended', 'approved', 'rejected', 'assigned', 'closed');

-- Text is either one string, or an object with English and Arabic versions.
create function app.is_text(t jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(octet_length(t::text) <= 20000 and (jsonb_typeof(t) = 'string'
    or (jsonb_typeof(t) = 'object' and jsonb_typeof(t -> 'en') = 'string' and jsonb_typeof(t -> 'ar') = 'string')), false)
$$;
create function app.is_blank(t jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case jsonb_typeof(t) when 'string' then btrim(t #>> '{}', E' \t\r\n') = '' when 'object' then coalesce(btrim(t ->> 'en'), '') = '' else true end
$$;

create sequence app.request_serial;
create function app.new_request_id() returns text language plpgsql set search_path = '' as $$
declare n text := nextval('app.request_serial')::text;
begin
  return 'FO-' || lpad(n, greatest(5, length(n)), '0');
end $$;

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null check (app.is_text(name) and not app.is_blank(name)),
  email text not null unique check (email = lower(btrim(email)) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  type public.user_type not null,
  supervisor_id uuid references public.app_users (id),
  active boolean not null default true,
  is_sample boolean not null default false,
  is_tester boolean not null default false,
  acting_as uuid references public.app_users (id),
  created_at timestamptz not null default now(),
  constraint requesters_have_a_supervisor check ((type = 'requester') = (supervisor_id is not null))
);
comment on table public.app_users is 'People who may use the website. Sign-in is matched by email.';
comment on column public.app_users.is_sample is 'Made-up person. Nobody can sign in as them.';
comment on column public.app_users.is_tester is 'May use the test switch to act as a made-up person.';

create table public.requests (
  id text primary key default app.new_request_id(),
  requester_id uuid not null references public.app_users (id),
  requester_name jsonb not null check (app.is_text(requester_name)),
  requester_email text not null,
  department jsonb not null check (app.is_text(department)),
  requested_at timestamptz not null default now(),
  link_type public.link_type not null default 'permanent',
  start_date date,
  end_date date,
  justification jsonb not null check (app.is_text(justification)),
  status public.request_status not null default 'draft',
  engineer_id uuid references public.app_users (id),
  assessment jsonb check (assessment is null or app.is_text(assessment)),
  updated_at timestamptz not null default now(),
  constraint permanent_links_have_no_dates check (link_type = 'temporary' or (start_date is null and end_date is null))
);

create table public.request_links (
  request_id text not null references public.requests (id) on delete cascade,
  position smallint not null check (position between 1 and 50),
  source jsonb not null check (app.is_text(source)),
  destination jsonb not null check (app.is_text(destination)),
  bandwidth text not null check (length(bandwidth) <= 200),
  primary key (request_id, position)
);

create table public.attachments (
  id uuid primary key,
  request_id text not null references public.requests (id) on delete cascade,
  name text not null check (length(name) between 1 and 255),
  size bigint not null,
  path text not null unique,
  uploaded_by uuid not null references public.app_users (id),
  created_at timestamptz not null default now()
);

create table public.activity (
  id bigint generated always as identity primary key,
  request_id text not null references public.requests (id) on delete cascade,
  at timestamptz not null default clock_timestamp(),
  user_id uuid not null references public.app_users (id),
  action public.activity_action not null,
  comment jsonb check (comment is null or app.is_text(comment)),
  target_id uuid references public.app_users (id),
  acted_by uuid references public.app_users (id)
);
comment on column public.activity.acted_by is 'The real account behind the action, also when the test switch was used.';

create index on public.app_users (supervisor_id);
create index on public.app_users (acting_as);
create index on public.requests (requester_id);
create index on public.requests (engineer_id);
create index on public.requests (status);
create index on public.attachments (request_id);
create index on public.attachments (uploaded_by);
create index on public.activity (request_id);
create index on public.activity (user_id);
create index on public.activity (target_id);
create index on public.activity (acted_by);

-- Who is asking ------------------------------------------------------------

-- The signed-in account. Password sessions are refused: only email links prove the address.
create function app.account() returns public.app_users language sql stable security definer set search_path = '' as $$
  select u.* from auth.users a join public.app_users u on u.email = lower(a.email)
  where a.id = (select auth.uid()) and a.email_confirmed_at is not null and u.active and not u.is_sample
    and not coalesce((select auth.jwt()) -> 'amr', '[]'::jsonb) @> '[{"method": "password"}]'::jsonb
$$;

-- The person the account acts as. The same person, unless the test switch is on.
create function app.me() returns public.app_users language sql stable security definer set search_path = '' as $$
  select u.* from app.account() a join public.app_users u on u.id = case when a.is_tester then coalesce(a.acting_as, a.id) else a.id end
  where u.active and (u.id = a.id or u.is_sample)
$$;

create function app.can_view(r public.requests) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from app.me() m where m.id is not null and (r.requester_id = m.id or (r.status <> 'draft' and case m.type
      when 'fo_supervisor' then true
      when 'supervisor' then exists (select 1 from public.app_users u where u.id = r.requester_id and u.supervisor_id = m.id)
      when 'fo_engineer' then r.engineer_id = m.id
      else false end)))
$$;
create function app.can_view_id(p_id text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.requests r where r.id = p_id and app.can_view(r))
$$;
create function app.can_see_user(p_id uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from app.me() m where m.id is not null and (
      m.type = 'fo_supervisor' or p_id in (m.id, m.supervisor_id)
      or exists (select 1 from public.app_users u where u.id = p_id and u.supervisor_id = m.id)
      or exists (select 1 from public.requests r where p_id in (r.requester_id, r.engineer_id) and app.can_view(r))
      or exists (select 1 from public.activity a where p_id in (a.user_id, a.target_id) and app.can_view_id(a.request_id))))
$$;
create function app.can_read_file(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.attachments a where a.path = p_path and app.can_view_id(a.request_id))
$$;
create function app.can_upload() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app.me() m where m.type in ('requester', 'supervisor'))
$$;

-- Access rules -------------------------------------------------------------

alter table public.app_users enable row level security;
alter table public.requests enable row level security;
alter table public.request_links enable row level security;
alter table public.attachments enable row level security;
alter table public.activity enable row level security;
revoke all on public.app_users, public.requests, public.request_links, public.attachments, public.activity from anon, authenticated;
grant select on public.app_users, public.requests, public.request_links, public.attachments, public.activity to authenticated;

create policy "Read people you work with" on public.app_users for select to authenticated using (app.can_see_user(id));
create policy "Read requests you may see" on public.requests for select to authenticated using (app.can_view(requests));
create policy "Read links of those requests" on public.request_links for select to authenticated using (app.can_view_id(request_id));
create policy "Read attachments of those requests" on public.attachments for select to authenticated using (app.can_view_id(request_id));
create policy "Read activity of those requests" on public.activity for select to authenticated using (app.can_view_id(request_id));

insert into storage.buckets (id, name, public, file_size_limit) values ('attachments', 'attachments', false, 10485760);
create policy "Upload to your own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and split_part(name, '/', 1) = (select auth.uid())::text and app.can_upload());
create policy "Read files of requests you may see" on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and app.can_read_file(name));

-- Only people on the list can get an account.
create function app.check_new_account() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.app_users u where u.email = lower(new.email) and u.active and not u.is_sample) then
    raise exception 'This email is not on the Users list';
  end if;
  return new;
end $$;
create trigger only_listed_people before insert on auth.users for each row execute function app.check_new_account();

-- Changes ------------------------------------------------------------------

create function app.refuse() returns void language plpgsql set search_path = '' as $$
begin
  raise exception 'not_allowed' using errcode = 'P0001';
end $$;

create function app.log(p_request text, p_action public.activity_action, p_comment jsonb default null, p_target uuid default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.activity (request_id, user_id, action, comment, target_id, acted_by)
  values (p_request, (app.me()).id, p_action, p_comment, p_target, (app.account()).id)
$$;

create function app.waiting_for(s public.request_status) returns public.user_type language sql immutable set search_path = '' as $$
  select case
    when s in ('draft', 'returned') then 'requester'
    when s = 'supervisor_review' then 'supervisor'
    when s in ('awaiting_assignment', 'fo_approval') then 'fo_supervisor'
    when s in ('under_assessment', 'reassessment', 'execution') then 'fo_engineer'
  end::public.user_type
$$;

-- Locks a request and makes sure the next step belongs to the person asking.
create function app.take(p_id text) returns public.requests language plpgsql security definer set search_path = '' as $$
declare r public.requests; m public.app_users := app.me();
begin
  select * into r from public.requests where id = p_id for update;
  if r.id is null or m.id is null or not app.can_view(r) or app.waiting_for(r.status) is distinct from m.type then perform app.refuse(); end if;
  return r;
end $$;

-- What a person can type into a request, for noticing changes.
create function app.body(p_id text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_array(r.link_type, r.start_date, r.end_date, r.justification,
    (select jsonb_agg(jsonb_build_array(l.source, l.destination, l.bandwidth) order by l.position) from public.request_links l where l.request_id = r.id),
    (select jsonb_agg(a.id order by a.id) from public.attachments a where a.request_id = r.id))
  from public.requests r where r.id = p_id
$$;

create function app.write_body(p_id text, p jsonb, p_can_remove boolean) returns void language plpgsql security definer set search_path = '' as $$
declare f jsonb; stored record; temporary_link boolean := p ->> 'linkType' = 'temporary';
begin
  if jsonb_typeof(p -> 'links') is distinct from 'array' or jsonb_array_length(p -> 'links') not between 1 and 50 then perform app.refuse(); end if;
  update public.requests set
    link_type = (p ->> 'linkType')::public.link_type,
    start_date = case when temporary_link then nullif(p ->> 'startDate', '')::date end,
    end_date = case when temporary_link then nullif(p ->> 'endDate', '')::date end,
    justification = p -> 'justification',
    updated_at = now()
  where id = p_id;

  delete from public.request_links where request_id = p_id;
  insert into public.request_links (request_id, position, source, destination, bandwidth)
  select p_id, l.n, l.v -> 'source', l.v -> 'destination', l.v ->> 'bandwidth' from jsonb_array_elements(p -> 'links') with ordinality l (v, n);

  if p_can_remove then
    delete from public.attachments where request_id = p_id and id::text not in (select v ->> 'id' from jsonb_array_elements(p -> 'attachments') v);
  end if;
  for f in select v from jsonb_array_elements(p -> 'attachments') v loop
    continue when exists (select 1 from public.attachments a where a.request_id = p_id and a.id::text = f ->> 'id');
    -- Only a file this account uploaded itself can be attached.
    select o.name, coalesce((o.metadata ->> 'size')::bigint, 0) as size into stored from storage.objects o
    where o.bucket_id = 'attachments' and o.name = f ->> 'path' and split_part(o.name, '/', 1) = (select auth.uid())::text;
    if stored.name is null then perform app.refuse(); end if;
    insert into public.attachments (id, request_id, name, size, path, uploaded_by)
    values ((f ->> 'id')::uuid, p_id, f ->> 'name', stored.size, stored.name, (app.me()).id);
  end loop;
end $$;

create function app.check_complete(p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.requests r where r.id = p_id and (
      app.is_blank(r.requester_name) or app.is_blank(r.department) or app.is_blank(r.justification)
      or (r.link_type = 'temporary' and (r.start_date is null or r.end_date is null or r.end_date < r.start_date))))
    or not exists (select 1 from public.request_links l where l.request_id = p_id)
    or exists (select 1 from public.request_links l where l.request_id = p_id and (app.is_blank(l.source) or app.is_blank(l.destination) or btrim(l.bandwidth) = ''))
  then perform app.refuse(); end if;
end $$;

create function app.save_request(p_id text, p jsonb, p_submit boolean) returns text language plpgsql security definer set search_path = '' as $$
declare r public.requests; m public.app_users := app.me();
begin
  if m.id is null or m.type <> 'requester' then perform app.refuse(); end if;
  if p_id is null then
    insert into public.requests (requester_id, requester_name, requester_email, department, justification)
    values (m.id, p -> 'requesterName', m.email, p -> 'department', p -> 'justification') returning * into r;
  else
    r := app.take(p_id);
    update public.requests set requester_name = p -> 'requesterName', department = p -> 'department' where id = r.id;
  end if;
  perform app.write_body(r.id, p, true);
  if p_submit then
    perform app.check_complete(r.id);
    update public.requests set status = 'supervisor_review' where id = r.id;
    perform app.log(r.id, case r.status when 'draft' then 'submitted' else 'resubmitted' end::public.activity_action);
  end if;
  return r.id;
end $$;

create function app.review_request(p_id text, p jsonb, p_approve boolean, p_comment jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests := app.take(p_id); before jsonb := app.body(p_id);
begin
  if r.status <> 'supervisor_review' then perform app.refuse(); end if;
  perform app.write_body(p_id, p, false);
  perform app.check_complete(p_id);
  if app.body(p_id) is distinct from before then perform app.log(p_id, 'amended'); end if;
  perform app.decide(p_id, p_approve, p_comment);
end $$;

create function app.decide(p_id text, p_approve boolean, p_comment jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests := app.take(p_id); next_status public.request_status; is_assessment boolean := r.status in ('under_assessment', 'reassessment');
begin
  next_status := case
    when r.status = 'supervisor_review' then case when p_approve then 'awaiting_assignment' else 'returned' end
    when is_assessment then case when p_approve then 'fo_approval' else 'returned' end
    when r.status = 'fo_approval' then case when p_approve then 'execution' else 'reassessment' end
  end;
  if next_status is null or p_approve is null or ((not p_approve or is_assessment) and app.is_blank(p_comment) is not false) then perform app.refuse(); end if;
  update public.requests set status = next_status, assessment = case when is_assessment then p_comment else assessment end, updated_at = now() where id = p_id;
  perform app.log(p_id, case when p_approve then 'approved' else 'rejected' end::public.activity_action, case when app.is_blank(p_comment) then null else p_comment end);
end $$;

create function app.assign_request(p_id text, p_engineer uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests := app.take(p_id);
begin
  if r.status <> 'awaiting_assignment' or not exists (select 1 from public.app_users u where u.id = p_engineer and u.type = 'fo_engineer' and u.active) then perform app.refuse(); end if;
  update public.requests set status = 'under_assessment', engineer_id = p_engineer, updated_at = now() where id = p_id;
  perform app.log(p_id, 'assigned', null, p_engineer);
end $$;

create function app.close_request(p_id text) returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests := app.take(p_id);
begin
  if r.status <> 'execution' then perform app.refuse(); end if;
  update public.requests set status = 'closed', updated_at = now() where id = p_id;
  perform app.log(p_id, 'closed');
end $$;

-- Returns the problems found by field, or an empty object when saved.
create function app.save_user(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  m public.app_users := app.me(); old public.app_users; errors jsonb := '{}';
  v_id uuid := (p ->> 'id')::uuid; v_email text := lower(btrim(p ->> 'email')); v_type public.user_type := (p ->> 'type')::public.user_type;
  v_active boolean := (p ->> 'active')::boolean; v_supervisor uuid := case when v_type = 'requester' then nullif(p ->> 'supervisorId', '')::uuid end; field text;
begin
  if m.id is null or m.type <> 'fo_supervisor' then perform app.refuse(); end if;
  if v_id is not null then
    select * into old from public.app_users where id = v_id for update;
    if old.id is null then perform app.refuse(); end if;
  end if;
  if app.is_blank(p -> 'name') is not false then errors := errors || '{"name": "errRequired"}'; end if;
  if v_email is null or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then errors := errors || '{"email": "errEmail"}';
  elsif exists (select 1 from public.app_users u where u.email = v_email and u.id is distinct from v_id) then errors := errors || '{"email": "errEmailUsed"}';
  elsif (old.id = m.id or old.is_tester) and old.email <> v_email then errors := errors || '{"email": "errOwnAccount"}'; end if;
  if v_type = 'requester' and not exists (select 1 from public.app_users u where u.id = v_supervisor and u.type = 'supervisor' and u.active) then
    errors := errors || '{"supervisorId": "errSupervisor"}';
  end if;
  -- Stop changes that would leave requests with nobody to act on them.
  if old.type <> v_type or (old.active and not v_active) then
    field := case when old.type <> v_type then 'type' else 'active' end;
    if old.id = m.id or old.is_tester then errors := errors || jsonb_build_object(field, 'errOwnAccount');
    elsif old.type = 'supervisor' and exists (select 1 from public.app_users u where u.supervisor_id = old.id and u.active) then errors := errors || jsonb_build_object(field, 'errHasRequesters');
    elsif exists (select 1 from public.requests r where r.status <> 'closed' and ((old.type = 'requester' and r.requester_id = old.id)
      or (old.type = 'fo_engineer' and r.engineer_id = old.id and r.status in ('under_assessment', 'reassessment', 'fo_approval', 'execution')))) then errors := errors || jsonb_build_object(field, 'errHasRequests');
    end if;
  end if;
  if errors <> '{}' then return errors; end if;
  if v_id is null then
    insert into public.app_users (name, email, type, supervisor_id, active) values (p -> 'name', v_email, v_type, v_supervisor, v_active);
  else
    update public.app_users set name = p -> 'name', email = v_email, type = v_type, supervisor_id = v_supervisor, active = v_active where id = v_id;
  end if;
  return errors;
end $$;

create function app.act_as(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare a public.app_users := app.account();
begin
  if a.is_tester is not true or (p_user is not null and not exists (select 1 from public.app_users u where u.id = p_user and u.is_sample and u.active)) then perform app.refuse(); end if;
  update public.app_users set acting_as = p_user where id = a.id;
end $$;

create function app.session_info() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'meId', (app.me()).id,
    'nextSerial', (select 'FO-' || lpad(s.n::text, greatest(5, length(s.n::text)), '0') from (select last_value + is_called::int as n from app.request_serial) s),
    'testUsers', case when a.is_tester then (select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'type', u.type) order by u.type, u.email) from public.app_users u where u.is_sample and u.active) end,
    'actingAs', a.acting_as)
  from app.account() a where a.id is not null
$$;

-- What the website may call. These run with the caller's own rights. ---------

-- Everything the signed-in person may see. The table access rules apply. Null when they have no access.
create function public.get_app_data() returns jsonb language sql stable security invoker set search_path = '' as $$
  select s.info || jsonb_build_object(
    'users', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'type', u.type, 'supervisorId', u.supervisor_id, 'active', u.active) order by u.created_at, u.email) from public.app_users u), '[]'),
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'requesterId', r.requester_id, 'requesterName', r.requester_name, 'requesterEmail', r.requester_email, 'department', r.department, 'date', r.requested_at,
      'linkType', r.link_type, 'startDate', coalesce(r.start_date::text, ''), 'endDate', coalesce(r.end_date::text, ''), 'justification', r.justification,
      'status', r.status, 'engineerId', r.engineer_id, 'assessment', r.assessment,
      'links', coalesce((select jsonb_agg(jsonb_build_object('source', l.source, 'destination', l.destination, 'bandwidth', l.bandwidth) order by l.position) from public.request_links l where l.request_id = r.id), '[]'),
      'attachments', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size, 'path', f.path) order by f.created_at, f.id) from public.attachments f where f.request_id = r.id), '[]'),
      'activity', coalesce((select jsonb_agg(jsonb_build_object('at', a.at, 'userId', a.user_id, 'action', a.action, 'comment', a.comment, 'targetId', a.target_id) order by a.id) from public.activity a where a.request_id = r.id), '[]')
    ) order by r.id) from public.requests r), '[]'))
  from (select app.session_info() as info) s where s.info is not null
$$;
create function public.save_request(p_id text, p_body jsonb, p_submit boolean) returns text language sql security invoker set search_path = '' as $$ select app.save_request(p_id, p_body, p_submit) $$;
create function public.review_request(p_id text, p_body jsonb, p_approve boolean, p_comment jsonb) returns void language sql security invoker set search_path = '' as $$ select app.review_request(p_id, p_body, p_approve, p_comment) $$;
create function public.decide_request(p_id text, p_approve boolean, p_comment jsonb) returns void language sql security invoker set search_path = '' as $$ select app.decide(p_id, p_approve, p_comment) $$;
create function public.assign_request(p_id text, p_engineer uuid) returns void language sql security invoker set search_path = '' as $$ select app.assign_request(p_id, p_engineer) $$;
create function public.close_request(p_id text) returns void language sql security invoker set search_path = '' as $$ select app.close_request(p_id) $$;
create function public.save_user(p_user jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select app.save_user(p_user) $$;
create function public.act_as(p_user uuid) returns void language sql security invoker set search_path = '' as $$ select app.act_as(p_user) $$;

revoke execute on all functions in schema app from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function app.can_view(public.requests), app.can_view_id(text), app.can_see_user(uuid), app.can_read_file(text), app.can_upload(), app.session_info(),
  app.save_request(text, jsonb, boolean), app.review_request(text, jsonb, boolean, jsonb), app.decide(text, boolean, jsonb), app.assign_request(text, uuid),
  app.close_request(text), app.save_user(jsonb), app.act_as(uuid) to authenticated;
grant execute on function public.get_app_data(), public.save_request(text, jsonb, boolean), public.review_request(text, jsonb, boolean, jsonb), public.decide_request(text, boolean, jsonb),
  public.assign_request(text, uuid), public.close_request(text), public.save_user(jsonb), public.act_as(uuid) to authenticated;
