ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS block_reason text;

CREATE OR REPLACE FUNCTION public.protect_profile_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user in ('authenticated', 'anon') then
    new.balance := old.balance; new.paid_total := old.paid_total;
    new.referral_earnings := old.referral_earnings; new.blocked := old.blocked;
    new.block_reason := old.block_reason;
    new.plan := old.plan; new.plan_switches := old.plan_switches;
    new.referred_by := old.referred_by; new.referral_code := old.referral_code;
    new.premium_tier := old.premium_tier; new.premium_until := old.premium_until;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.admin_set_user_block(_id uuid, _blocked boolean, _reason text DEFAULT NULL)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  update public.profiles
  set blocked = _blocked,
      block_reason = case when _blocked then nullif(btrim(coalesce(_reason, '')), '') else null end
  where id = _id;
end $function$;

REVOKE ALL ON FUNCTION public.admin_set_user_block(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_user_block(uuid, boolean, text) TO authenticated, service_role;