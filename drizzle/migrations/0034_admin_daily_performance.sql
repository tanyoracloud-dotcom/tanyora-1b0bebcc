CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS json
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'users_today', (select count(*) from public.profiles where created_at::date = current_date),
    'files', (select count(*) from public.files),
    'files_today', (select count(*) from public.files where created_at::date = current_date),
    'views', (select coalesce(sum(views),0) from public.files),
    'views_today', (select coalesce(sum(views),0) from public.view_daily where day = current_date),
    'views_yesterday', (select coalesce(sum(views),0) from public.view_daily where day = current_date - 1),
    'balance_total', (select coalesce(sum(balance),0) from public.profiles),
    'paid_total', (select coalesce(sum(paid_total),0) from public.profiles),
    'pending_count', (select count(*) from public.withdrawals where status in ('pending','approved','held')),
    'pending_amount', (select coalesce(sum(amount),0) from public.withdrawals where status in ('pending','approved','held'))
  );
end $function$;

CREATE OR REPLACE FUNCTION public.admin_daily_performance(_days integer DEFAULT 14)
RETURNS TABLE(day date, views bigint, new_users bigint, new_files bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare d int := greatest(1, least(coalesce(_days, 14), 90));
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  return query
  with days as (
    select gs::date as day
    from generate_series(current_date - (d - 1), current_date, interval '1 day') gs
  ),
  v as (
    select vd.day, coalesce(sum(vd.views), 0)::bigint as views
    from public.view_daily vd
    where vd.day >= current_date - (d - 1)
    group by vd.day
  ),
  u as (
    select p.created_at::date as day, count(*)::bigint as new_users
    from public.profiles p
    where p.created_at::date >= current_date - (d - 1)
    group by 1
  ),
  f as (
    select fl.created_at::date as day, count(*)::bigint as new_files
    from public.files fl
    where fl.created_at::date >= current_date - (d - 1)
    group by 1
  )
  select
    days.day,
    coalesce(v.views, 0) as views,
    coalesce(u.new_users, 0) as new_users,
    coalesce(f.new_files, 0) as new_files
  from days
  left join v on v.day = days.day
  left join u on u.day = days.day
  left join f on f.day = days.day
  order by days.day desc;
end $function$;

GRANT EXECUTE ON FUNCTION public.admin_daily_performance(integer) TO authenticated;