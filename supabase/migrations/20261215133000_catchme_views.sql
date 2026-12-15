-- PostgreSQL 15+. The shipped app and Realtime keep using the base tables.
-- One dataset, no backfill. Fail closed on a missing table or name collision.
begin;
set local lock_timeout = '3s';
do $migration$
declare
  suffix text;
  base_name text;
  api_name text;
begin
  foreach suffix in array array[
    'profiles','chats','settings','profile_photos','goal_data','alarm_data',
    'push_subscriptions','alarm_push_sent','alarm_cron_heartbeat','reminders',
    'push_sent','ai_usage'
  ] loop
    base_name := 'futureme_' || suffix;
    api_name := 'catchme_' || suffix;
    if not exists (
      select 1 from pg_class where relnamespace = 'public'::regnamespace
        and relname = base_name and relkind = 'r' and relrowsecurity
    ) then
      raise exception 'Missing RLS base table %', base_name;
    end if;
    if to_regclass('public.' || api_name) is not null then
      if obj_description(to_regclass('public.' || api_name), 'pg_class') is distinct from
        'CatchMe compatibility view v1 for ' || base_name then
        raise exception 'Name already in use: %', api_name;
      end if;
      continue;
    end if;
    execute format('create view public.%I with (security_invoker = true) as select * from public.%I',
                   api_name, base_name);
    execute format('comment on view public.%I is %L', api_name, 'CatchMe compatibility view v1 for ' || base_name);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', api_name);
    execute format('grant select,insert,update,delete on public.%I to service_role', api_name);
    if suffix in ('profiles','chats','settings','profile_photos','goal_data','alarm_data','push_subscriptions','reminders') then
      execute format('grant select,insert,update,delete on public.%I to authenticated', api_name);
    elsif suffix = 'alarm_cron_heartbeat' then
      execute format('grant select on public.%I to authenticated', api_name);
    end if;
  end loop;
end
$migration$;
notify pgrst, 'reload schema';
commit;
