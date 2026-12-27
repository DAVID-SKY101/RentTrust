GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.manager_invitations, public.tenant_invitations,
  public.notifications, public.documents, public.reports,
  public.payments, public.payment_allocations
TO authenticated;

GRANT SELECT
ON TABLE public.properties, public.profiles, public.leases
TO authenticated;

ALTER TABLE public.manager_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'manager_invitations',
        'tenant_invitations',
        'notifications',
        'documents',
        'reports',
        'payments',
        'payment_allocations'
      )
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON public.%I',
      policy_record.policyname,
      policy_record.tablename
    );
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS manager_invitations_owner_select ON public.manager_invitations;
DROP POLICY IF EXISTS manager_invitations_owner_insert ON public.manager_invitations;
DROP POLICY IF EXISTS manager_invitations_owner_update ON public.manager_invitations;
DROP POLICY IF EXISTS manager_invitations_owner_delete ON public.manager_invitations;

CREATE POLICY manager_invitations_owner_select
  ON public.manager_invitations FOR SELECT TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_insert
  ON public.manager_invitations FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_update
  ON public.manager_invitations FOR UPDATE TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY manager_invitations_owner_delete
  ON public.manager_invitations FOR DELETE TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = manager_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS tenant_invitations_owner_select ON public.tenant_invitations;
DROP POLICY IF EXISTS tenant_invitations_owner_insert ON public.tenant_invitations;
DROP POLICY IF EXISTS tenant_invitations_owner_update ON public.tenant_invitations;
DROP POLICY IF EXISTS tenant_invitations_owner_delete ON public.tenant_invitations;

CREATE POLICY tenant_invitations_owner_select
  ON public.tenant_invitations FOR SELECT TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = tenant_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_invitations_owner_insert
  ON public.tenant_invitations FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = tenant_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_invitations_owner_update
  ON public.tenant_invitations FOR UPDATE TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = tenant_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = tenant_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY tenant_invitations_owner_delete
  ON public.tenant_invitations FOR DELETE TO authenticated
  USING (
    invited_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.properties property
      WHERE property.id = tenant_invitations.property_id
        AND property.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS notifications_owner_select ON public.notifications;
DROP POLICY IF EXISTS notifications_owner_insert ON public.notifications;
DROP POLICY IF EXISTS notifications_owner_update ON public.notifications;
DROP POLICY IF EXISTS notifications_owner_delete ON public.notifications;

CREATE POLICY notifications_owner_select
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY notifications_owner_insert
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY notifications_owner_update
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY notifications_owner_delete
  ON public.notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS documents_owner_select ON public.documents;
DROP POLICY IF EXISTS documents_owner_insert ON public.documents;
DROP POLICY IF EXISTS documents_owner_update ON public.documents;
DROP POLICY IF EXISTS documents_owner_delete ON public.documents;

CREATE POLICY documents_owner_select
  ON public.documents FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY documents_owner_insert
  ON public.documents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY documents_owner_update
  ON public.documents FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY documents_owner_delete
  ON public.documents FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS reports_owner_select ON public.reports;
DROP POLICY IF EXISTS reports_owner_insert ON public.reports;
DROP POLICY IF EXISTS reports_owner_update ON public.reports;
DROP POLICY IF EXISTS reports_owner_delete ON public.reports;

CREATE POLICY reports_owner_select
  ON public.reports FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY reports_owner_insert
  ON public.reports FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY reports_owner_update
  ON public.reports FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY reports_owner_delete
  ON public.reports FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS payments_owner_select ON public.payments;
DROP POLICY IF EXISTS payments_owner_insert ON public.payments;
DROP POLICY IF EXISTS payments_owner_update ON public.payments;
DROP POLICY IF EXISTS payments_owner_delete ON public.payments;

CREATE POLICY payments_owner_select
  ON public.payments FOR SELECT TO authenticated
  USING (
    tenant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.leases lease
      WHERE lease.id = payments.lease_id
        AND lease.created_by = auth.uid()
    )
  );

CREATE POLICY payments_owner_insert
  ON public.payments FOR INSERT TO authenticated
  WITH CHECK (
    tenant_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.leases lease
      WHERE lease.id = payments.lease_id
        AND lease.tenant_id = auth.uid()
    )
  );

CREATE POLICY payments_owner_update
  ON public.payments FOR UPDATE TO authenticated
  USING (
    tenant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.leases lease
      WHERE lease.id = payments.lease_id
        AND lease.created_by = auth.uid()
    )
  )
  WITH CHECK (
    tenant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.leases lease
      WHERE lease.id = payments.lease_id
        AND lease.created_by = auth.uid()
    )
  );

CREATE POLICY payments_owner_delete
  ON public.payments FOR DELETE TO authenticated
  USING (
    tenant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.leases lease
      WHERE lease.id = payments.lease_id
        AND lease.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS payment_allocations_owner_select ON public.payment_allocations;
DROP POLICY IF EXISTS payment_allocations_owner_insert ON public.payment_allocations;
DROP POLICY IF EXISTS payment_allocations_owner_update ON public.payment_allocations;
DROP POLICY IF EXISTS payment_allocations_owner_delete ON public.payment_allocations;

CREATE POLICY payment_allocations_owner_select
  ON public.payment_allocations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.payments payment
      WHERE payment.id = payment_allocations.payment_id
        AND (
          payment.tenant_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.leases lease
            WHERE lease.id = payment.lease_id
              AND lease.created_by = auth.uid()
          )
        )
    )
  );

CREATE POLICY payment_allocations_owner_insert
  ON public.payment_allocations FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.payments payment
      WHERE payment.id = payment_allocations.payment_id
        AND EXISTS (
          SELECT 1 FROM public.leases lease
          WHERE lease.id = payment.lease_id
            AND lease.created_by = auth.uid()
        )
    )
  );

CREATE POLICY payment_allocations_owner_update
  ON public.payment_allocations FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.payments payment
      WHERE payment.id = payment_allocations.payment_id
        AND EXISTS (
          SELECT 1 FROM public.leases lease
          WHERE lease.id = payment.lease_id
            AND lease.created_by = auth.uid()
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.payments payment
      WHERE payment.id = payment_allocations.payment_id
        AND EXISTS (
          SELECT 1 FROM public.leases lease
          WHERE lease.id = payment.lease_id
            AND lease.created_by = auth.uid()
        )
    )
  );

CREATE POLICY payment_allocations_owner_delete
  ON public.payment_allocations FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.payments payment
      WHERE payment.id = payment_allocations.payment_id
        AND EXISTS (
          SELECT 1 FROM public.leases lease
          WHERE lease.id = payment.lease_id
            AND lease.created_by = auth.uid()
        )
    )
  );

CREATE OR REPLACE FUNCTION public.renttrust_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
BEGIN
  requested_role := lower(coalesce(
    NEW.raw_user_meta_data->>'role',
    'tenant'
  ));

  IF requested_role NOT IN ('tenant', 'landlord') THEN
    requested_role := 'tenant';
  END IF;

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data->>'full_name', ''),
    requested_role
  )
  ON CONFLICT (id)
  DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS renttrust_on_auth_user_created ON auth.users;
CREATE TRIGGER renttrust_on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.renttrust_handle_new_user();

NOTIFY pgrst, 'reload schema';
