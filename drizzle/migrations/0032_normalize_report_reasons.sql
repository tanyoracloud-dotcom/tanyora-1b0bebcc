CREATE OR REPLACE FUNCTION public.normalize_report_reason()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE r text := lower(btrim(coalesce(NEW.reason, '')));
BEGIN
  NEW.reason := CASE r
    WHEN 'copyright' THEN 'copyright'
    WHEN 'copyright infringement' THEN 'copyright'
    WHEN 'sexual' THEN 'sexual'
    WHEN 'sexual or adult content' THEN 'sexual'
    WHEN 'child_safety' THEN 'child_safety'
    WHEN 'child safety' THEN 'child_safety'
    WHEN 'child sexual abuse material' THEN 'child_safety'
    WHEN 'violence' THEN 'violence'
    WHEN 'violence or harmful content' THEN 'violence'
    WHEN 'spam' THEN 'spam'
    WHEN 'spam or scam' THEN 'spam'
    WHEN 'illegal' THEN 'illegal'
    WHEN 'other illegal content' THEN 'illegal'
    WHEN 'malware' THEN 'illegal'
    WHEN 'malware or virus' THEN 'illegal'
    WHEN 'other' THEN 'other'
    WHEN 'something else' THEN 'other'
    ELSE NEW.reason
  END;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS reports_normalize_reason ON public.reports;
CREATE TRIGGER reports_normalize_reason
  BEFORE INSERT OR UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_report_reason();