DROP POLICY IF EXISTS "anyone reads payout settings" ON public.payout_settings;

REVOKE SELECT ON public.payout_settings FROM anon;

CREATE POLICY "admins read payout settings"
ON public.payout_settings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.current_earning_percent()
RETURNS TABLE(earning_percent numeric, updated_at timestamptz)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT ps.earning_percent, ps.updated_at
  FROM public.payout_settings ps
  WHERE ps.id = true
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.current_earning_percent() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_earning_percent() TO authenticated;