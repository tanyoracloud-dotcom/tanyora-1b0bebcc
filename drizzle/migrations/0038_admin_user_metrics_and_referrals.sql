CREATE OR REPLACE FUNCTION public.admin_user_metrics(_user_ids uuid[])
RETURNS TABLE(
  user_id uuid,
  total_views bigint,
  file_count bigint,
  referral_count bigint,
  referrer_id uuid,
  referrer_name text,
  referrer_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  WITH target AS (
    SELECT unnest(coalesce(_user_ids, ARRAY[]::uuid[])) AS id
  ),
  file_stats AS (
    SELECT f.owner_id, coalesce(sum(f.views), 0)::bigint AS total_views, count(*)::bigint AS file_count
    FROM public.files f
    JOIN target t ON t.id = f.owner_id
    GROUP BY f.owner_id
  ),
  ref_stats AS (
    SELECT r.referred_by, count(*)::bigint AS referral_count
    FROM public.profiles r
    JOIN target t ON t.id = r.referred_by
    GROUP BY r.referred_by
  )
  SELECT
    p.id AS user_id,
    coalesce(fs.total_views, 0)::bigint AS total_views,
    coalesce(fs.file_count, 0)::bigint AS file_count,
    coalesce(rs.referral_count, 0)::bigint AS referral_count,
    p.referred_by AS referrer_id,
    ref.display_name AS referrer_name,
    ref.email AS referrer_email
  FROM target t
  JOIN public.profiles p ON p.id = t.id
  LEFT JOIN file_stats fs ON fs.owner_id = p.id
  LEFT JOIN ref_stats rs ON rs.referred_by = p.id
  LEFT JOIN public.profiles ref ON ref.id = p.referred_by;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_user_metrics(uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_metrics(uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_user_referrals(_user_id uuid)
RETURNS TABLE(
  referred_id uuid,
  display_name text,
  email text,
  joined_at timestamptz,
  total_views bigint,
  commission_earned numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT
    p.id AS referred_id,
    p.display_name,
    p.email,
    p.created_at AS joined_at,
    coalesce((SELECT sum(f.views)::bigint FROM public.files f WHERE f.owner_id = p.id), 0)::bigint AS total_views,
    coalesce((SELECT sum(rd.commission + rd.signup_bonus) FROM public.referral_daily rd WHERE rd.referrer_id = _user_id AND rd.referred_id = p.id), 0)::numeric AS commission_earned
  FROM public.profiles p
  WHERE p.referred_by = _user_id
  ORDER BY p.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_user_referrals(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_referrals(uuid) TO authenticated;