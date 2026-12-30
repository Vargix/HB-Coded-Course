-- Clean start: removes every request and all made-up people. Real accounts stay. This cannot be undone.
delete from public.requests;
update public.app_users set acting_as = null, supervisor_id = null where not is_sample;
delete from public.app_users where is_sample;
alter sequence app.request_serial restart;

-- New values must be saved before the next file can use them.
alter type public.request_status add value 'rejected';
alter type public.activity_action add value 'handed_back';
