GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.rent_charges, public.expenses, public.maintenance_requests
TO authenticated;

GRANT SELECT
ON TABLE public.properties, public.units, public.buildings, public.leases,
  public.profiles, public.property_images
TO authenticated;

ALTER TABLE public.rent_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rent_charges_manage ON public.rent_charges;
DROP POLICY IF EXISTS rent_charges_select_access ON public.rent_charges;
DROP POLICY IF EXISTS rent_charges_owner_select ON public.rent_charges;
DROP POLICY IF EXISTS rent_charges_owner_insert ON public.rent_charges;
DROP POLICY IF EXISTS rent_charges_owner_update ON public.rent_charges;
DROP POLICY IF EXISTS rent_charges_owner_delete ON public.rent_charges;

CREATE POLICY rent_charges_owner_select
  ON public.rent_charges
  FOR SELECT
  TO authenticated
  USING (
    tenant_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.leases lease
      WHERE lease.id = rent_charges.lease_id
        AND lease.created_by = auth.uid()
    )
  );

CREATE POLICY rent_charges_owner_insert
  ON public.rent_charges
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.leases lease
      WHERE lease.id = rent_charges.lease_id
        AND lease.created_by = auth.uid()
    )
  );

CREATE POLICY rent_charges_owner_update
  ON public.rent_charges
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.leases lease
      WHERE lease.id = rent_charges.lease_id
        AND lease.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.leases lease
      WHERE lease.id = rent_charges.lease_id
        AND lease.created_by = auth.uid()
    )
  );

CREATE POLICY rent_charges_owner_delete
  ON public.rent_charges
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.leases lease
      WHERE lease.id = rent_charges.lease_id
        AND lease.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS expenses_delete_permission ON public.expenses;
DROP POLICY IF EXISTS expenses_insert_permission ON public.expenses;
DROP POLICY IF EXISTS expenses_select_access ON public.expenses;
DROP POLICY IF EXISTS expenses_update_permission ON public.expenses;
DROP POLICY IF EXISTS expenses_owner_select ON public.expenses;
DROP POLICY IF EXISTS expenses_owner_insert ON public.expenses;
DROP POLICY IF EXISTS expenses_owner_update ON public.expenses;
DROP POLICY IF EXISTS expenses_owner_delete ON public.expenses;

CREATE POLICY expenses_owner_select
  ON public.expenses
  FOR SELECT
  TO authenticated
  USING (
    recorded_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = expenses.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY expenses_owner_insert
  ON public.expenses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    recorded_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = expenses.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY expenses_owner_update
  ON public.expenses
  FOR UPDATE
  TO authenticated
  USING (
    recorded_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = expenses.property_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = expenses.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY expenses_owner_delete
  ON public.expenses
  FOR DELETE
  TO authenticated
  USING (
    recorded_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = expenses.property_id
        AND property.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS maintenance_insert_tenant_or_manager ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_select_access ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_update_permission ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_requests_owner_select ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_requests_owner_insert ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_requests_owner_update ON public.maintenance_requests;
DROP POLICY IF EXISTS maintenance_requests_owner_delete ON public.maintenance_requests;

CREATE POLICY maintenance_requests_owner_select
  ON public.maintenance_requests
  FOR SELECT
  TO authenticated
  USING (
    requested_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = maintenance_requests.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY maintenance_requests_owner_insert
  ON public.maintenance_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND (
      EXISTS (
        SELECT 1
        FROM public.properties property
        WHERE property.id = maintenance_requests.property_id
          AND property.owner_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1
        FROM public.profiles profile
        WHERE profile.id = auth.uid()
          AND profile.role IN ('tenant', 'property_manager')
      )
    )
  );

CREATE POLICY maintenance_requests_owner_update
  ON public.maintenance_requests
  FOR UPDATE
  TO authenticated
  USING (
    requested_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = maintenance_requests.property_id
        AND property.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    requested_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = maintenance_requests.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY maintenance_requests_owner_delete
  ON public.maintenance_requests
  FOR DELETE
  TO authenticated
  USING (
    requested_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = maintenance_requests.property_id
        AND property.owner_id = auth.uid()
    )
  );

NOTIFY pgrst, 'reload schema';
