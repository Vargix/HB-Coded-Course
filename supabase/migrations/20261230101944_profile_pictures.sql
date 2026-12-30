-- Profile pictures. The website makes each one small and square before sending it.
-- Pictures are private: only people who may see a person can see their picture.

alter table public.app_users add column avatar_path text unique;
comment on column public.app_users.avatar_path is 'The profile picture in the avatars storage. Empty shows the initials, or a cat for FO Supervisors.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatars', 'avatars', false, 204800, array['image/jpeg']);

create function app.owns_avatar(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(p_path, '/', 1) = (select auth.uid())::text and exists (select 1 from app.me() m where m.id is not null)
$$;
create function app.can_read_avatar(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select app.owns_avatar(p_path) or exists (select 1 from public.app_users u where u.avatar_path = p_path and app.can_see_user(u.id))
$$;
create policy "Upload your own picture" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and app.owns_avatar(name));
create policy "See pictures of people you may see" on storage.objects for select to authenticated using (bucket_id = 'avatars' and app.can_read_avatar(name));
create policy "Delete your own picture" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and app.owns_avatar(name));

-- Uses an uploaded picture, or none when the path is empty.
create function app.save_avatar(p_path text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.app_users := app.me();
begin
  if m.id is null then perform app.refuse(); end if;
  if p_path is not null and (not app.owns_avatar(p_path) or not exists (select 1 from storage.objects o where o.bucket_id = 'avatars' and o.name = p_path)) then perform app.refuse(); end if;
  update public.app_users set avatar_path = p_path where id = m.id;
end $$;
create function public.save_avatar(p_path text) returns void language sql security invoker set search_path = '' as $$ select app.save_avatar(p_path) $$;

revoke execute on function app.owns_avatar(text), app.can_read_avatar(text), app.save_avatar(text), public.save_avatar(text) from public, anon, authenticated;
grant execute on function app.owns_avatar(text), app.can_read_avatar(text), app.save_avatar(text), public.save_avatar(text) to authenticated;

-- The same as before, with each person's picture.
create or replace function public.get_app_data() returns jsonb language sql stable security invoker set search_path = '' as $$
  select s.info || jsonb_build_object(
    'users', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'department', u.department, 'type', u.type, 'supervisorId', u.supervisor_id, 'active', u.active, 'joinedAt', u.created_at, 'avatar', u.avatar_path) order by u.created_at, u.email) from public.app_users u), '[]'),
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
