-- People sign up themselves with email and password. Everyone starts as a requester,
-- and can ask the FO Supervisor for another role. Nothing opens without signing in.

-- Close the open demo and remove the test switch -----------------------------

drop policy "Demo: read people" on public.app_users;
drop policy "Demo: read requests" on public.requests;
drop policy "Demo: read links" on public.request_links;
drop policy "Demo: read activity" on public.activity;
drop trigger guard_demo_users on public.app_users;
drop trigger guard_demo_requests on public.requests;
drop trigger only_listed_people on auth.users;
revoke all on public.app_users, public.requests, public.request_links, public.attachments, public.activity from anon;
revoke select (id, name, email, type, supervisor_id, active, created_at) on public.app_users from anon;
revoke select (id, request_id, name, size, path, created_at) on public.attachments from anon;
revoke select (id, request_id, at, user_id, action, comment, target_id) on public.activity from anon;
revoke execute on all functions in schema app from anon;
revoke execute on all functions in schema public from anon;
revoke usage on schema app from anon;
drop function public.act_as(uuid), app.act_as(uuid), app.demo_sees_user(uuid), app.demo_sees_request(text), app.guard_demo_users(), app.guard_demo_requests(), app.check_new_account();

-- Tables ---------------------------------------------------------------------

alter table public.app_users drop constraint requesters_have_a_supervisor;
alter table public.app_users
  add column account_id uuid unique references auth.users (id) on delete set null,
  add column department text not null default '' check (length(department) <= 200),
  add column disabled_at timestamptz;
update public.app_users u set account_id = a.id from auth.users a where lower(a.email) = u.email;
comment on table public.app_users is 'One profile for each account. Disabled people stay, so past requests keep their history.';
comment on column public.app_users.account_id is 'The login. Passwords are kept by Supabase, never here.';
comment on column public.app_users.supervisor_id is 'The supervisor this person chose last, offered first on the next request.';

alter table public.requests add column supervisor_id uuid references public.app_users (id);
comment on column public.requests.supervisor_id is 'The requester''s supervisor who reviews this request.';
create index on public.requests (supervisor_id);

create type public.role_request_status as enum ('pending', 'accepted', 'rejected');
create table public.role_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id),
  from_type public.user_type not null,
  requested_type public.user_type not null check (requested_type <> from_type),
  reason text not null check (btrim(reason) <> '' and length(reason) <= 1000),
  status public.role_request_status not null default 'pending',
  created_at timestamptz not null default now(),
  decided_by uuid references public.app_users (id),
  decided_at timestamptz,
  check ((status = 'pending') = (decided_at is null))
);
comment on table public.role_requests is 'Requests to change role, decided by an FO Supervisor.';
create unique index one_pending_role_request on public.role_requests (user_id) where status = 'pending';
create index on public.role_requests (user_id);
create index on public.role_requests (decided_by);

-- Who is asking --------------------------------------------------------------

create or replace function app.me() returns public.app_users language sql stable security definer set search_path = '' as $$
  select u.* from public.app_users u where u.account_id = (select auth.uid()) and u.active
$$;
create or replace function app.log(p_request text, p_action public.activity_action, p_comment jsonb default null, p_target uuid default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.activity (request_id, user_id, action, comment, target_id) values (p_request, (app.me()).id, p_action, p_comment, p_target)
$$;
drop function app.is_demo();
drop function app.demo_person();
drop function app.account();
alter table public.activity drop column acted_by;
alter table public.app_users drop column is_sample, drop column is_tester, drop column acting_as;

-- A new login gets a profile. The role is always requester, whatever the browser sends.
create function app.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.app_users (account_id, name, email, department, type)
  values (new.id, to_jsonb(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1))), lower(new.email),
    coalesce(btrim(new.raw_user_meta_data ->> 'department'), ''), 'requester');
  return new;
end $$;
create trigger create_profile after insert on auth.users for each row execute function app.create_profile();

create function app.follow_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.app_users set email = lower(new.email) where account_id = new.id;
  return new;
end $$;
create trigger follow_email after update of email on auth.users for each row when (new.email is distinct from old.email) execute function app.follow_email();

-- What people may see --------------------------------------------------------

create or replace function app.can_view(r public.requests) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from app.me() m where m.id is not null and (r.requester_id = m.id or (r.status <> 'draft' and case m.type
      when 'fo_supervisor' then true
      when 'supervisor' then r.supervisor_id = m.id
      when 'fo_engineer' then r.engineer_id = m.id
      else false end)))
$$;
create or replace function app.can_see_user(p_id uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from app.me() m where m.id is not null and (
      m.type = 'fo_supervisor' or p_id = m.id
      or exists (select 1 from public.requests r where p_id in (r.requester_id, r.supervisor_id, r.engineer_id) and app.can_view(r))
      or exists (select 1 from public.activity a where p_id in (a.user_id, a.target_id) and app.can_view_id(a.request_id))))
$$;
create function app.can_see_role_request(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app.me() m where m.id = p_user or m.type = 'fo_supervisor')
$$;
alter table public.role_requests enable row level security;
revoke all on public.role_requests from anon, authenticated;
grant select on public.role_requests to authenticated;
create policy "Read your own, or all as FO Supervisor" on public.role_requests for select to authenticated using (app.can_see_role_request(user_id));

-- Files: Word, Excel, PDF and images only ------------------------------------

update storage.buckets set allowed_mime_types = array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/jpeg', 'image/png'] where id = 'attachments';

create or replace function app.write_body(p_id text, p jsonb, p_can_remove boolean) returns void language plpgsql security definer set search_path = '' as $$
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
    if stored.name is null or (f ->> 'name' ~* '\.(pdf|docx?|xlsx?|jpe?g|png)$') is not true then perform app.refuse(); end if;
    insert into public.attachments (id, request_id, name, size, path, uploaded_by)
    values ((f ->> 'id')::uuid, p_id, f ->> 'name', stored.size, stored.name, (app.me()).id);
  end loop;
end $$;

-- Requests: the requester picks who reviews them -----------------------------

create or replace function app.save_request(p_id text, p jsonb, p_submit boolean) returns text language plpgsql security definer set search_path = '' as $$
declare r public.requests; m public.app_users := app.me(); v_supervisor uuid := nullif(p ->> 'supervisorId', '')::uuid;
begin
  if m.id is null or m.type <> 'requester' then perform app.refuse(); end if;
  if v_supervisor is not null then
    perform 1 from public.app_users u where u.id = v_supervisor and u.type = 'supervisor' and u.active for share;
    if not found then v_supervisor := null; end if;
  end if;
  if p_submit and v_supervisor is null then perform app.refuse(); end if;
  if p_id is null then
    insert into public.requests (requester_id, requester_name, requester_email, department, justification, supervisor_id)
    values (m.id, p -> 'requesterName', m.email, p -> 'department', p -> 'justification', v_supervisor) returning * into r;
  else
    r := app.take(p_id);
    update public.requests set requester_name = p -> 'requesterName', department = p -> 'department', supervisor_id = v_supervisor where id = r.id;
  end if;
  if v_supervisor is not null then update public.app_users set supervisor_id = v_supervisor where id = m.id; end if;
  perform app.write_body(r.id, p, true);
  if p_submit then
    perform app.check_complete(r.id);
    update public.requests set status = 'supervisor_review' where id = r.id;
    perform app.log(r.id, case r.status when 'draft' then 'submitted' else 'resubmitted' end::public.activity_action);
  end if;
  return r.id;
end $$;

create or replace function app.assign_request(p_id text, p_engineer uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests := app.take(p_id);
begin
  perform 1 from public.app_users u where u.id = p_engineer and u.type = 'fo_engineer' and u.active for share;
  if not found or r.status <> 'awaiting_assignment' then perform app.refuse(); end if;
  update public.requests set status = 'under_assessment', engineer_id = p_engineer, updated_at = now() where id = p_id;
  perform app.log(p_id, 'assigned', null, p_engineer);
end $$;

-- Roles and disabling --------------------------------------------------------

-- Changes a person's role or active state, and makes sure no request gets stuck.
-- Returns the problem, or null when it worked.
create function app.change_account(p_user uuid, p_type public.user_type, p_active boolean) returns text language plpgsql security definer set search_path = '' as $$
declare u public.app_users; q record; leaving boolean;
begin
  perform 1 from public.app_users x where x.id = p_user or (x.type = 'fo_supervisor' and x.active) order by x.id for update;
  select * into u from public.app_users where id = p_user;
  if u.id is null or p_type is null or p_active is null then perform app.refuse(); end if;
  leaving := u.active and (not p_active or u.type <> p_type);
  if leaving and u.type = 'fo_supervisor' and not exists (select 1 from public.app_users x where x.type = 'fo_supervisor' and x.active and x.id <> u.id) then return 'errLastSupervisor'; end if;

  if leaving and p_active and u.type = 'requester' and exists (select 1 from public.requests r where r.requester_id = u.id and r.status not in ('draft', 'closed', 'rejected')) then return 'errHasRequests'; end if;

  if not p_active then
    -- Their own open requests end here.
    for q in update public.requests r set status = 'rejected', updated_at = now() where r.requester_id = u.id and r.status not in ('draft', 'closed', 'rejected') returning r.id loop
      perform app.log(q.id, 'rejected', '{"en": "Account disabled", "ar": "تم تعطيل الحساب"}');
    end loop;
    update public.role_requests set status = 'rejected', decided_by = (app.me()).id, decided_at = now() where user_id = u.id and status = 'pending';
  end if;
  if leaving then
    -- Other people's requests that need them go back one step, to be given to someone else.
    for q in update public.requests r set status = 'returned', updated_at = now() where r.supervisor_id = u.id and r.status = 'supervisor_review' returning r.id loop
      perform app.log(q.id, 'handed_back', '{"en": "The chosen supervisor is no longer available. Select another supervisor and submit again.", "ar": "المشرف المختار لم يعد متاحًا. اختر مشرفًا آخر وأعد التقديم."}');
    end loop;
    for q in update public.requests r set status = 'awaiting_assignment', engineer_id = null, assessment = null, updated_at = now()
      where r.engineer_id = u.id and r.status in ('under_assessment', 'reassessment', 'fo_approval', 'execution') returning r.id loop
      perform app.log(q.id, 'handed_back', '{"en": "The engineer is no longer available. Assign another engineer.", "ar": "المهندس لم يعد متاحًا. عيّن مهندسًا آخر."}');
    end loop;
  end if;
  update public.app_users set type = p_type, active = p_active, disabled_at = case when p_active then null else coalesce(disabled_at, now()) end where id = u.id;
  return null;
end $$;

create function app.name_problems(p_name jsonb, p_department text) returns jsonb language sql immutable set search_path = '' as $$
  select case when app.is_blank(p_name) is not false then '{"name": "errRequired"}'::jsonb else '{}' end
    || case when coalesce(btrim(p_department), '') = '' then '{"department": "errRequired"}'::jsonb else '{}' end
$$;

create function app.save_profile(p_name jsonb, p_department text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.app_users := app.me(); errors jsonb := app.name_problems(p_name, p_department);
begin
  if m.id is null then perform app.refuse(); end if;
  if errors = '{}' then update public.app_users set name = p_name, department = btrim(p_department) where id = m.id; end if;
  return errors;
end $$;

-- "Delete account": the person can no longer sign in, and their records stay.
create function app.disable_my_account() returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.app_users := app.me(); problem text;
begin
  if m.id is null then perform app.refuse(); end if;
  problem := app.change_account(m.id, m.type, false);
  return case when problem is null then '{}' else jsonb_build_object('active', problem) end;
end $$;

create function app.request_role(p_type public.user_type, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.app_users := app.me();
begin
  if m.id is null or p_type is null or p_type = m.type or coalesce(btrim(p_reason), '') = ''
    or exists (select 1 from public.role_requests q where q.user_id = m.id and q.status = 'pending') then perform app.refuse(); end if;
  insert into public.role_requests (user_id, from_type, requested_type, reason) values (m.id, m.type, p_type, btrim(p_reason));
end $$;

create function app.decide_role_request(p_id uuid, p_accept boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.app_users := app.me(); q public.role_requests; problem text;
begin
  if m.id is null or m.type <> 'fo_supervisor' or p_accept is null then perform app.refuse(); end if;
  select * into q from public.role_requests where id = p_id for update;
  if q.id is null or q.status <> 'pending' then perform app.refuse(); end if;
  update public.role_requests set status = case when p_accept then 'accepted' else 'rejected' end::public.role_request_status, decided_by = m.id, decided_at = now() where id = p_id;
  if p_accept then
    problem := app.change_account(q.user_id, q.requested_type, true);
    if problem is not null then
      update public.role_requests set status = 'pending', decided_by = null, decided_at = null where id = p_id;
      return jsonb_build_object('type', problem);
    end if;
  end if;
  return '{}';
end $$;

-- The FO Supervisor edits people. New people sign up themselves, and only they choose their email.
create or replace function app.save_user(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  m public.app_users := app.me(); old public.app_users; errors jsonb := app.name_problems(p -> 'name', p ->> 'department'); problem text;
  v_type public.user_type := (p ->> 'type')::public.user_type; v_active boolean := (p ->> 'active')::boolean;
begin
  if m.id is null or m.type <> 'fo_supervisor' then perform app.refuse(); end if;
  select * into old from public.app_users where id = (p ->> 'id')::uuid;
  if old.id is null or v_type is null or v_active is null then perform app.refuse(); end if;
  if old.id = m.id and v_type <> old.type then errors := errors || '{"type": "errOwnAccount"}'; end if;
  if old.id = m.id and not v_active then errors := errors || '{"active": "errOwnAccount"}'; end if;
  if errors <> '{}' then return errors; end if;
  problem := app.change_account(old.id, v_type, v_active);
  if problem is not null then return jsonb_build_object(case when v_type <> old.type then 'type' else 'active' end, problem); end if;
  update public.app_users set name = p -> 'name', department = btrim(p ->> 'department') where id = old.id;
  return '{}';
end $$;

-- What the website may call --------------------------------------------------

create or replace function app.session_info() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'meId', m.id,
    'nextSerial', (select 'FO-' || lpad(s.n::text, greatest(5, length(s.n::text)), '0') from (select last_value + is_called::int as n from app.request_serial) s),
    'supervisors', case when m.type = 'requester' then coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name) order by u.created_at, u.id) from public.app_users u where u.type = 'supervisor' and u.active), '[]') else '[]' end)
  from app.me() m where m.id is not null
$$;

create or replace function public.get_app_data() returns jsonb language sql stable security invoker set search_path = '' as $$
  select s.info || jsonb_build_object(
    'users', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'department', u.department, 'type', u.type, 'supervisorId', u.supervisor_id, 'active', u.active, 'joinedAt', u.created_at) order by u.created_at, u.email) from public.app_users u), '[]'),
    'roleRequests', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'userId', q.user_id, 'fromType', q.from_type, 'type', q.requested_type, 'reason', q.reason, 'status', q.status, 'at', q.created_at, 'decidedAt', q.decided_at) order by q.created_at) from public.role_requests q), '[]'),
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'requesterId', r.requester_id, 'requesterName', r.requester_name, 'requesterEmail', r.requester_email, 'department', r.department, 'date', r.requested_at,
      'linkType', r.link_type, 'startDate', coalesce(r.start_date::text, ''), 'endDate', coalesce(r.end_date::text, ''), 'justification', r.justification,
      'status', r.status, 'supervisorId', r.supervisor_id, 'engineerId', r.engineer_id, 'assessment', r.assessment,
      'links', coalesce((select jsonb_agg(jsonb_build_object('source', l.source, 'destination', l.destination, 'bandwidth', l.bandwidth) order by l.position) from public.request_links l where l.request_id = r.id), '[]'),
      'attachments', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size, 'path', f.path) order by f.created_at, f.id) from public.attachments f where f.request_id = r.id), '[]'),
      'activity', coalesce((select jsonb_agg(jsonb_build_object('at', a.at, 'userId', a.user_id, 'action', a.action, 'comment', a.comment, 'targetId', a.target_id) order by a.id) from public.activity a where a.request_id = r.id), '[]')
    ) order by r.id) from public.requests r), '[]'))
  from (select app.session_info() as info) s where s.info is not null
$$;
create function public.save_profile(p_name jsonb, p_department text) returns jsonb language sql security invoker set search_path = '' as $$ select app.save_profile(p_name, p_department) $$;
create function public.disable_my_account() returns jsonb language sql security invoker set search_path = '' as $$ select app.disable_my_account() $$;
create function public.request_role(p_type public.user_type, p_reason text) returns void language sql security invoker set search_path = '' as $$ select app.request_role(p_type, p_reason) $$;
create function public.decide_role_request(p_id uuid, p_accept boolean) returns jsonb language sql security invoker set search_path = '' as $$ select app.decide_role_request(p_id, p_accept) $$;

revoke execute on function app.create_profile(), app.follow_email(), app.can_see_role_request(uuid), app.change_account(uuid, public.user_type, boolean), app.name_problems(jsonb, text),
  app.save_profile(jsonb, text), app.disable_my_account(), app.request_role(public.user_type, text), app.decide_role_request(uuid, boolean),
  public.save_profile(jsonb, text), public.disable_my_account(), public.request_role(public.user_type, text), public.decide_role_request(uuid, boolean) from public, anon, authenticated;
grant execute on function app.can_see_role_request(uuid), app.save_profile(jsonb, text), app.disable_my_account(), app.request_role(public.user_type, text), app.decide_role_request(uuid, boolean),
  public.save_profile(jsonb, text), public.disable_my_account(), public.request_role(public.user_type, text), public.decide_role_request(uuid, boolean) to authenticated;
