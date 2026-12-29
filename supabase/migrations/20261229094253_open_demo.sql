-- Open demo: no login for now. Visitors pick a made-up person and the website sends that choice with every call.
-- Visitors can only reach made-up people and their requests. Files stay closed, and real accounts stay hidden.
-- To close it again: revoke what this file grants to anon and drop the "Demo:" policies.

create function app.is_demo() returns boolean language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'role' = 'anon', false)
$$;

-- The made-up person the visitor picked.
create function app.demo_person() returns uuid language sql stable set search_path = '' as $$
  select case when h.v ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then h.v::uuid end
  from (select nullif(current_setting('request.headers', true), '')::json ->> 'x-acting-as' as v) h
$$;

create or replace function app.me() returns public.app_users language sql stable security definer set search_path = '' as $$
  select u.* from app.account() a join public.app_users u on u.id = case when a.is_tester then coalesce(a.acting_as, a.id) else a.id end
  where u.active and (u.id = a.id or u.is_sample)
  union all
  select u.* from public.app_users u where app.is_demo() and u.id = app.demo_person() and u.active and u.is_sample
$$;

-- What visitors may read: the usual rules, and only made-up people and their requests.
create function app.demo_sees_user(p_id uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select app.can_see_user(p_id) and exists (select 1 from public.app_users u where u.id = p_id and u.is_sample)
$$;
create function app.demo_sees_request(p_id text) returns boolean language sql stable security definer set search_path = '' as $$
  select app.can_view_id(p_id) and exists (select 1 from public.requests r join public.app_users u on u.id = r.requester_id where r.id = p_id and u.is_sample)
$$;

create policy "Demo: read people" on public.app_users for select to anon using (app.demo_sees_user(id));
create policy "Demo: read requests" on public.requests for select to anon using (app.demo_sees_request(id));
create policy "Demo: read links" on public.request_links for select to anon using (app.demo_sees_request(request_id));
create policy "Demo: read activity" on public.activity for select to anon using (app.demo_sees_request(request_id));
-- Attachments have no policy for visitors, so they always see none.

grant usage on schema app to anon;
grant select (id, name, email, type, supervisor_id, active, created_at) on public.app_users to anon;
grant select on public.requests, public.request_links to anon;
grant select (id, request_id, name, size, path, created_at) on public.attachments to anon;
grant select (id, request_id, at, user_id, action, comment, target_id) on public.activity to anon;

-- Whatever a visitor changes stays among made-up people. Nobody a visitor adds can ever sign in.
create function app.guard_demo_users() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if app.is_demo() then
    if tg_op = 'INSERT' then new.is_sample := true;
    elsif not old.is_sample then perform app.refuse(); end if;
  end if;
  return new;
end $$;
create trigger guard_demo_users before insert or update on public.app_users for each row execute function app.guard_demo_users();

create function app.guard_demo_requests() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if app.is_demo() and not exists (select 1 from public.app_users u where u.id = new.requester_id and u.is_sample) then perform app.refuse(); end if;
  return new;
end $$;
create trigger guard_demo_requests before insert or update on public.requests for each row execute function app.guard_demo_requests();

-- Same as before, except that visitors never change which files a request has.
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

  if app.is_demo() then return; end if;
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

-- Visitors also get the people to choose from, before they pick one.
create or replace function app.session_info() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'meId', (app.me()).id,
    'nextSerial', (select 'FO-' || lpad(s.n::text, greatest(5, length(s.n::text)), '0') from (select last_value + is_called::int as n from app.request_serial) s),
    'testUsers', case when a.is_tester or app.is_demo() then (select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'type', u.type) order by u.type, u.created_at, u.email) from public.app_users u where u.is_sample and u.active) end,
    'actingAs', a.acting_as)
  from app.account() a where a.id is not null or app.is_demo()
$$;

revoke execute on function app.is_demo(), app.demo_person(), app.demo_sees_user(uuid), app.demo_sees_request(text), app.guard_demo_users(), app.guard_demo_requests() from public, anon, authenticated;
grant execute on function app.demo_sees_user(uuid), app.demo_sees_request(text), app.session_info(),
  app.save_request(text, jsonb, boolean), app.review_request(text, jsonb, boolean, jsonb), app.decide(text, boolean, jsonb), app.assign_request(text, uuid),
  app.close_request(text), app.save_user(jsonb) to anon;
grant execute on function public.get_app_data(), public.save_request(text, jsonb, boolean), public.review_request(text, jsonb, boolean, jsonb), public.decide_request(text, boolean, jsonb),
  public.assign_request(text, uuid), public.close_request(text), public.save_user(jsonb) to anon;
