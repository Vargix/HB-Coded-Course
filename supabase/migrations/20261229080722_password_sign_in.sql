-- Sign-in is by email and password. No emails are sent.
-- Accounts are created in the Supabase dashboard (Authentication, Users, Add user, Create new user).
-- Someone who registers through the public address is sent a confirmation email, so
-- confirmation_sent_at is set. Those accounts are refused, because the listed person did not choose the password.
create or replace function app.account() returns public.app_users language sql stable security definer set search_path = '' as $$
  select u.* from auth.users a join public.app_users u on u.email = lower(a.email)
  where a.id = (select auth.uid()) and a.email_confirmed_at is not null and a.confirmation_sent_at is null and u.active and not u.is_sample
$$;
