BEGIN;

-- Older projects may already have public.notifications, causing the original
-- CREATE TABLE IF NOT EXISTS migration to skip its status column. The app and
-- tenant workflow use this field for unread/read state and notification RPCs.
DO $$
DECLARE
  notification_table record;
BEGIN
  -- The current frontend uses `notifications`; some older database versions
  -- may also have a singular `notification` table used by legacy triggers.
  FOR notification_table IN
    SELECT table_rel.relname
    FROM pg_class AS table_rel
    JOIN pg_namespace AS table_schema ON table_schema.oid = table_rel.relnamespace
    WHERE table_schema.nspname = 'public'
      AND table_rel.relname IN ('notifications', 'notification')
      AND table_rel.relkind IN ('r', 'p')
  LOOP
    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT %L',
      notification_table.relname,
      'unread'
    );
  END LOOP;
END;
$$;

NOTIFY pgrst, 'reload schema';
COMMIT;
