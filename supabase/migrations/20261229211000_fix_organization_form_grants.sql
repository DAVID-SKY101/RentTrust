BEGIN;

-- Organisation Settings uses SELECT, INSERT and UPDATE. Earlier RLS setup
-- granted only SELECT, so the organisation form could fail even when its
-- owner policies were correct.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.organizations TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
