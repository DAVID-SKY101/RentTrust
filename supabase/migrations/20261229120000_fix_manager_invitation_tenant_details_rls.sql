BEGIN;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON TABLE public.properties, public.leases TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.manager_invitations TO authenticated;
GRANT SELECT, INSERT, UPDATE
  ON TABLE public.tenant_details TO authenticated;

ALTER TABLE public.manager_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_details ENABLE ROW LEVEL SECURITY;

-- Remove older permissive policies so the policies below are the complete
-- access rules for these two tables.
DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('manager_invitations', 'tenant_details')
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  END LOOP;
END;
$$;

CREATE POLICY manager_invitations_owner_select
  ON public.manager_invitations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_insert
  ON public.manager_invitations FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_update
  ON public.manager_invitations FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_delete
  ON public.manager_invitations FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_details_owner_select
  ON public.tenant_details FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.leases lease
      JOIN public.properties property ON property.id = lease.property_id
      WHERE lease.tenant_id = tenant_details.user_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_details_owner_insert
  ON public.tenant_details FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.leases lease
      JOIN public.properties property ON property.id = lease.property_id
      WHERE lease.tenant_id = tenant_details.user_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_details_owner_update
  ON public.tenant_details FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.leases lease
      JOIN public.properties property ON property.id = lease.property_id
      WHERE lease.tenant_id = tenant_details.user_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.leases lease
      JOIN public.properties property ON property.id = lease.property_id
      WHERE lease.tenant_id = tenant_details.user_id
        AND property.owner_id = auth.uid()
    )
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
