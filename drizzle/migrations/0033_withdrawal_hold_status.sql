ALTER TABLE public.withdrawals
  ADD COLUMN IF NOT EXISTS hold_until timestamptz;

DROP FUNCTION IF EXISTS public.admin_set_withdrawal(uuid, text, text);

CREATE OR REPLACE FUNCTION public.admin_set_withdrawal(
  _id uuid,
  _status text,
  _note text,
  _hold_until timestamptz DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare w public.withdrawals;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  if _status not in ('approved','paid','rejected','held') then raise exception 'Invalid status'; end if;
  if _status = 'held' and _hold_until is null then raise exception 'Hold until date is required'; end if;
  select * into w from public.withdrawals where id = _id for update;
  if w.id is null then raise exception 'Not found'; end if;
  if w.status in ('paid','rejected') then raise exception 'Already closed'; end if;
  update public.withdrawals
  set status = _status,
      admin_note = nullif(btrim(coalesce(_note, '')), ''),
      hold_until = case when _status = 'held' then _hold_until else null end,
      processed_at = now()
  where id = _id;
  if _status = 'rejected' then
    update public.profiles set balance = balance + w.amount where id = w.user_id;
  elsif _status = 'paid' then
    update public.profiles set paid_total = paid_total + w.amount where id = w.user_id;
  end if;
end $function$;

GRANT EXECUTE ON FUNCTION public.admin_set_withdrawal(uuid, text, text, timestamptz) TO authenticated;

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
    'users_today', (select count(*) from public.profiles where created_at > now() - interval '1 day'),
    'files', (select count(*) from public.files),
    'files_today', (select count(*) from public.files where created_at > now() - interval '1 day'),
    'views', (select coalesce(sum(views),0) from public.files),
    'balance_total', (select coalesce(sum(balance),0) from public.profiles),
    'paid_total', (select coalesce(sum(paid_total),0) from public.profiles),
    'pending_count', (select count(*) from public.withdrawals where status in ('pending','approved','held')),
    'pending_amount', (select coalesce(sum(amount),0) from public.withdrawals where status in ('pending','approved','held'))
  );
end $function$;