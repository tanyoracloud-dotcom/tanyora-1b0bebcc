CREATE INDEX IF NOT EXISTS files_parent_converted_idx
  ON public.files (owner_id, parent_file_id)
  WHERE parent_file_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS files_expires_at_idx
  ON public.files (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS reports_file_slug_idx
  ON public.reports (file_slug);

CREATE INDEX IF NOT EXISTS reports_status_created_idx
  ON public.reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS contact_messages_status_created_idx
  ON public.contact_messages (status, created_at DESC);

CREATE INDEX IF NOT EXISTS view_events_counted_at_idx
  ON public.view_events (counted_at DESC);

CREATE INDEX IF NOT EXISTS view_events_slug_counted_idx
  ON public.view_events (file_slug, counted_at DESC);

CREATE INDEX IF NOT EXISTS telegram_inbox_pending_idx
  ON public.telegram_inbox (updated_at)
  WHERE state = 'pending';