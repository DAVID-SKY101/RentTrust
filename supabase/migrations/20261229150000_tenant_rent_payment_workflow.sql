BEGIN;

-- A landlord's organization code is the tenant invitation code. Tenants keep
-- their own Supabase login password; the code only requests landlord approval.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.organization_members TO authenticated;
GRANT SELECT ON public.organizations, public.properties, public.units, public.leases,
  public.rent_charges, public.payments, public.payment_allocations TO authenticated;
GRANT SELECT, INSERT ON public.notifications TO authenticated;

DROP POLICY IF EXISTS organization_members_org_owner_select ON public.organization_members;
CREATE POLICY organization_members_org_owner_select
  ON public.organization_members FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.organizations organization
    WHERE organization.id = organization_members.organization_id
      AND organization.owner_id = auth.uid()
  ));

CREATE OR REPLACE FUNCTION public.join_organization_by_code(p_code text, p_role text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_organization_id uuid;
  v_member_id uuid;
  v_existing_role text;
  v_existing_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in before joining an organization.';
  END IF;
  IF p_role NOT IN ('tenant', 'property_manager') THEN
    RAISE EXCEPTION 'Only tenants and property managers can join by code.';
  END IF;

  SELECT organization.id INTO v_organization_id
  FROM public.organizations organization
  WHERE lower(organization.code) = lower(trim(p_code));
  IF v_organization_id IS NULL THEN
    RAISE EXCEPTION 'No landlord invitation code matched.';
  END IF;

  SELECT member.id, member.role, member.status
    INTO v_member_id, v_existing_role, v_existing_status
  FROM public.organization_members member
  WHERE member.organization_id = v_organization_id
    AND member.user_id = auth.uid();

  IF v_member_id IS NULL THEN
    INSERT INTO public.organization_members (organization_id, user_id, role, status)
    VALUES (
      v_organization_id,
      auth.uid(),
      p_role,
      CASE WHEN p_role = 'tenant' THEN 'pending' ELSE 'active' END
    )
    ON CONFLICT (organization_id, user_id) DO NOTHING
    RETURNING id INTO v_member_id;

    IF v_member_id IS NOT NULL AND p_role = 'tenant' THEN
      INSERT INTO public.notifications (user_id, title, message, category, status)
      SELECT organization.owner_id,
        'Tenant approval requested',
        'A tenant signed up with your landlord invitation code. Review the request in Tenant approvals.',
        'tenant', 'unread'
      FROM public.organizations organization
      WHERE organization.id = v_organization_id;
    END IF;
  ELSIF v_existing_role <> p_role THEN
    RAISE EXCEPTION 'This account already has a different role in that organization.';
  END IF;

  RETURN v_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_organization_by_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_organization_by_code(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_pending_tenant_requests()
RETURNS TABLE (
  member_id uuid,
  user_id uuid,
  organization_id uuid,
  organization_name text,
  full_name text,
  email text,
  requested_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT member.id, member.user_id, member.organization_id,
    organization.name, profile.full_name, account.email, member.created_at
  FROM public.organization_members member
  JOIN public.organizations organization ON organization.id = member.organization_id
  JOIN public.profiles profile ON profile.id = member.user_id
  JOIN auth.users account ON account.id = member.user_id
  WHERE organization.owner_id = auth.uid()
    AND member.role = 'tenant'
    AND member.status = 'pending'
  ORDER BY member.created_at;
$$;
REVOKE ALL ON FUNCTION public.list_pending_tenant_requests() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_pending_tenant_requests() TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_tenant_membership(p_member_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  UPDATE public.organization_members member
  SET status = 'rejected'
  FROM public.organizations organization
  WHERE member.id = p_member_id
    AND member.organization_id = organization.id
    AND member.role = 'tenant'
    AND member.status = 'pending'
    AND organization.owner_id = auth.uid()
  RETURNING member.user_id INTO v_user_id;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Tenant request not found or it is no longer pending.';
  END IF;

  INSERT INTO public.notifications (user_id, title, message, category, status)
  VALUES (v_user_id, 'Tenant request not approved',
    'The landlord did not approve this tenant request. Contact the landlord for details.',
    'tenant', 'unread');
END;
$$;
REVOKE ALL ON FUNCTION public.reject_tenant_membership(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reject_tenant_membership(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_tenant_membership(
  p_member_id uuid,
  p_property_id uuid,
  p_unit_id uuid,
  p_start_date date DEFAULT CURRENT_DATE,
  p_term_months integer DEFAULT 12
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_member public.organization_members%ROWTYPE;
  v_property public.properties%ROWTYPE;
  v_unit public.units%ROWTYPE;
  v_lease_id uuid;
  v_period_end date;
  v_frequency text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF p_term_months < 1 OR p_term_months > 60 THEN
    RAISE EXCEPTION 'Lease term must be between 1 and 60 months.';
  END IF;

  SELECT * INTO v_member
  FROM public.organization_members
  WHERE id = p_member_id AND role = 'tenant' AND status = 'pending'
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This tenant request is no longer pending.'; END IF;

  SELECT * INTO v_property
  FROM public.properties
  WHERE id = p_property_id AND owner_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Select a property you own.'; END IF;

  SELECT * INTO v_unit
  FROM public.units
  WHERE id = p_unit_id AND property_id = p_property_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Select a unit in the chosen property.'; END IF;
  IF coalesce(v_unit.rent_amount, 0) <= 0 THEN
    RAISE EXCEPTION 'Set a rent amount on this unit before approving the tenant.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.leases lease
    WHERE lease.unit_id = p_unit_id AND lease.status = 'active'
      AND lease.start_date <= p_start_date AND lease.end_date >= p_start_date
  ) THEN
    RAISE EXCEPTION 'This unit already has an active lease on the selected start date.';
  END IF;

  v_frequency := coalesce(nullif(lower(v_unit.rent_frequency), ''), 'monthly');
  v_period_end := CASE WHEN v_frequency = 'yearly'
    THEN (p_start_date + interval '1 year' - interval '1 day')::date
    ELSE (p_start_date + interval '1 month' - interval '1 day')::date
  END;

  INSERT INTO public.leases (
    property_id, unit_id, tenant_id, start_date, end_date,
    rent_amount, rent_frequency, security_deposit, terms, status, created_by
  ) VALUES (
    p_property_id, p_unit_id, v_member.user_id, p_start_date,
    (p_start_date + make_interval(months => p_term_months))::date,
    v_unit.rent_amount, v_frequency, 0, NULL, 'active', auth.uid()
  ) RETURNING id INTO v_lease_id;

  INSERT INTO public.rent_charges (
    lease_id, tenant_id, amount, amount_paid, due_date,
    period_start, period_end, status
  ) VALUES (
    v_lease_id, v_member.user_id, v_unit.rent_amount, 0, p_start_date,
    p_start_date, v_period_end, 'pending'
  );

  UPDATE public.organization_members SET status = 'active' WHERE id = v_member.id;
  UPDATE public.units SET status = 'occupied' WHERE id = p_unit_id;

  INSERT INTO public.notifications (user_id, title, message, category, status)
  VALUES (
    v_member.user_id,
    'Your tenancy was approved',
    format('Your landlord approved your tenancy at %s. Rent is %s per %s.',
      v_property.name, v_unit.rent_amount, v_frequency),
    'lease', 'unread'
  );

  RETURN v_lease_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_tenant_membership(uuid, uuid, uuid, date, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_tenant_membership(uuid, uuid, uuid, date, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.generate_rent_charges(
  p_lease_id uuid,
  p_period_start date,
  p_period_end date,
  p_due_date date
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lease public.leases%ROWTYPE;
  v_charge_id uuid;
BEGIN
  SELECT lease.* INTO v_lease
  FROM public.leases lease
  JOIN public.properties property ON property.id = lease.property_id
  WHERE lease.id = p_lease_id
    AND property.owner_id = auth.uid()
    AND lease.status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Active lease not found for a property you own.'; END IF;
  IF p_period_start IS NULL OR p_period_end < p_period_start OR p_due_date IS NULL THEN
    RAISE EXCEPTION 'Enter a valid rent period and due date.';
  END IF;

  SELECT charge.id INTO v_charge_id
  FROM public.rent_charges charge
  WHERE charge.lease_id = p_lease_id
    AND charge.period_start = p_period_start
    AND charge.period_end = p_period_end;
  IF v_charge_id IS NOT NULL THEN RETURN v_charge_id; END IF;

  INSERT INTO public.rent_charges (
    lease_id, tenant_id, amount, amount_paid, due_date,
    period_start, period_end, status
  ) VALUES (
    v_lease.id, v_lease.tenant_id, v_lease.rent_amount, 0, p_due_date,
    p_period_start, p_period_end, 'pending'
  ) RETURNING id INTO v_charge_id;
  RETURN v_charge_id;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_rent_charges(uuid, date, date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_rent_charges(uuid, date, date, date) TO authenticated;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS rent_charge_id uuid REFERENCES public.rent_charges(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_note text;

INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS payment_proofs_tenant_insert ON storage.objects;
DROP POLICY IF EXISTS payment_proofs_authorized_select ON storage.objects;

CREATE POLICY payment_proofs_tenant_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'payment-proofs'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (storage.foldername(name))[2] = 'payment-proofs'
  );

CREATE POLICY payment_proofs_authorized_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1
        FROM public.payments payment
        JOIN public.leases lease ON lease.id = payment.lease_id
        JOIN public.properties property ON property.id = lease.property_id
        WHERE payment.proof_storage_path = storage.objects.name
          AND property.owner_id = auth.uid()
      )
    )
  );

CREATE OR REPLACE FUNCTION public.submit_rent_payment(
  p_rent_charge_id uuid,
  p_amount numeric,
  p_method text,
  p_paid_at timestamptz DEFAULT now(),
  p_reference text DEFAULT NULL,
  p_proof_storage_path text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_charge public.rent_charges%ROWTYPE;
  v_lease public.leases%ROWTYPE;
  v_owner_id uuid;
  v_pending numeric;
  v_payment_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Enter a payment amount above zero.'; END IF;
  IF lower(p_method) NOT IN ('cash', 'bank_transfer', 'card', 'pos', 'other') THEN
    RAISE EXCEPTION 'Choose a supported payment method.';
  END IF;
  IF p_proof_storage_path IS NOT NULL AND (
    split_part(p_proof_storage_path, '/', 1) <> auth.uid()::text
    OR split_part(p_proof_storage_path, '/', 2) <> 'payment-proofs'
  ) THEN
    RAISE EXCEPTION 'The receipt must be uploaded to your private payment folder.';
  END IF;

  SELECT charge.* INTO v_charge
  FROM public.rent_charges charge
  WHERE charge.id = p_rent_charge_id AND charge.tenant_id = auth.uid()
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Rent charge not found for this tenant.'; END IF;
  IF v_charge.status = 'paid' THEN RAISE EXCEPTION 'This rent charge is already paid.'; END IF;

  SELECT lease.* INTO v_lease
  FROM public.leases lease
  WHERE lease.id = v_charge.lease_id AND lease.tenant_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'No active tenancy was found for this rent charge.'; END IF;

  SELECT property.owner_id INTO v_owner_id
  FROM public.properties property WHERE property.id = v_lease.property_id;

  SELECT coalesce(sum(payment.amount), 0) INTO v_pending
  FROM public.payments payment
  WHERE payment.rent_charge_id = v_charge.id AND payment.status = 'pending';
  IF p_amount > v_charge.amount - coalesce(v_charge.amount_paid, 0) - v_pending THEN
    RAISE EXCEPTION 'This amount is greater than the unpaid rent balance.';
  END IF;

  INSERT INTO public.payments (
    lease_id, tenant_id, rent_charge_id, amount, currency, payment_method,
    payment_reference, paid_at, proof_storage_path, notes, status
  ) VALUES (
    v_lease.id, auth.uid(), v_charge.id, p_amount, 'NGN', lower(p_method),
    nullif(trim(p_reference), ''), coalesce(p_paid_at, now()),
    p_proof_storage_path, nullif(trim(p_notes), ''), 'pending'
  ) RETURNING id INTO v_payment_id;

  INSERT INTO public.payment_allocations (payment_id, rent_charge_id, amount)
  VALUES (v_payment_id, v_charge.id, p_amount);

  INSERT INTO public.notifications (user_id, title, message, category, status)
  VALUES (
    v_owner_id,
    'Tenant reported a rent payment',
    format('A tenant reported %s NGN by %s. Review the payment and any attached proof.',
      p_amount, lower(p_method)),
    'payment', 'unread'
  );

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_rent_payment(uuid, numeric, text, timestamptz, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_rent_payment(uuid, numeric, text, timestamptz, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_rent_payment(
  p_payment_id uuid,
  p_approve boolean,
  p_review_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_charge public.rent_charges%ROWTYPE;
  v_owner_id uuid;
  v_new_paid numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  SELECT payment.* INTO v_payment
  FROM public.payments payment
  WHERE payment.id = p_payment_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found.'; END IF;
  IF v_payment.status <> 'pending' THEN RAISE EXCEPTION 'This payment has already been reviewed.'; END IF;

  SELECT property.owner_id INTO v_owner_id
  FROM public.leases lease
  JOIN public.properties property ON property.id = lease.property_id
  WHERE lease.id = v_payment.lease_id;
  IF v_owner_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Only the property owner can review this payment.';
  END IF;

  IF p_approve THEN
    SELECT charge.* INTO v_charge
    FROM public.rent_charges charge
    WHERE charge.id = v_payment.rent_charge_id
      AND charge.lease_id = v_payment.lease_id
      AND charge.tenant_id = v_payment.tenant_id
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'The payment is not linked to a valid rent charge.'; END IF;
    v_new_paid := coalesce(v_charge.amount_paid, 0) + v_payment.amount;
    IF v_new_paid > v_charge.amount THEN RAISE EXCEPTION 'Confirmed payments would exceed this rent charge.'; END IF;

    UPDATE public.rent_charges
    SET amount_paid = v_new_paid,
        status = CASE WHEN v_new_paid >= amount THEN 'paid' ELSE 'partially_paid' END
    WHERE id = v_charge.id;

    UPDATE public.payments
    SET status = 'confirmed', reviewed_by = auth.uid(), reviewed_at = now(),
        review_note = nullif(trim(p_review_note), '')
    WHERE id = v_payment.id;

    INSERT INTO public.notifications (user_id, title, message, category, status)
    VALUES (v_payment.tenant_id, 'Rent payment confirmed',
      format('Your landlord confirmed your payment of %s NGN.', v_payment.amount),
      'payment', 'unread');
  ELSE
    DELETE FROM public.payment_allocations WHERE payment_id = v_payment.id;
    UPDATE public.payments
    SET status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
        review_note = nullif(trim(p_review_note), '')
    WHERE id = v_payment.id;
    INSERT INTO public.notifications (user_id, title, message, category, status)
    VALUES (v_payment.tenant_id, 'Rent payment needs attention',
      coalesce(nullif(trim(p_review_note), ''), 'Your landlord could not confirm this payment. Please contact them.'),
      'payment', 'unread');
  END IF;

  RETURN v_payment.id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_rent_payment(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_rent_payment(uuid, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.renttrust_notify_lease_rent_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.rent_amount IS DISTINCT FROM OLD.rent_amount
     OR NEW.rent_frequency IS DISTINCT FROM OLD.rent_frequency THEN
    UPDATE public.rent_charges charge
    SET amount = NEW.rent_amount
    WHERE charge.lease_id = NEW.id
      AND charge.amount_paid = 0
      AND charge.status IN ('pending', 'overdue')
      AND NOT EXISTS (
        SELECT 1 FROM public.payments payment
        WHERE payment.rent_charge_id = charge.id AND payment.status = 'pending'
      );

    INSERT INTO public.notifications (user_id, title, message, category, status)
    VALUES (
      NEW.tenant_id,
      'Your rent has been updated',
      format('Your landlord updated the rent to %s NGN per %s.', NEW.rent_amount, NEW.rent_frequency),
      'rent', 'unread'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leases_notify_rent_change ON public.leases;
CREATE TRIGGER leases_notify_rent_change
AFTER UPDATE OF rent_amount, rent_frequency ON public.leases
FOR EACH ROW EXECUTE FUNCTION public.renttrust_notify_lease_rent_change();

CREATE OR REPLACE FUNCTION public.renttrust_sync_unit_rent_to_leases()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.rent_amount IS DISTINCT FROM OLD.rent_amount
     OR NEW.rent_frequency IS DISTINCT FROM OLD.rent_frequency THEN
    UPDATE public.leases
    SET rent_amount = NEW.rent_amount,
        rent_frequency = NEW.rent_frequency
    WHERE unit_id = NEW.id AND status = 'active';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS units_sync_rent_to_leases ON public.units;
CREATE TRIGGER units_sync_rent_to_leases
AFTER UPDATE OF rent_amount, rent_frequency ON public.units
FOR EACH ROW EXECUTE FUNCTION public.renttrust_sync_unit_rent_to_leases();

CREATE OR REPLACE FUNCTION public.renttrust_notify_rent_charge()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, title, message, category, status)
    VALUES (
      NEW.tenant_id,
      'Rent charge available',
      format('Rent of %s NGN is due on %s.', NEW.amount, NEW.due_date),
      'rent', 'unread'
    );
  ELSIF NEW.due_date IS DISTINCT FROM OLD.due_date
     OR (
       NEW.amount IS DISTINCT FROM OLD.amount
       AND NOT EXISTS (
         SELECT 1 FROM public.leases lease
         WHERE lease.id = NEW.lease_id
           AND lease.rent_amount IS NOT DISTINCT FROM NEW.amount
       )
     ) THEN
    INSERT INTO public.notifications (user_id, title, message, category, status)
    VALUES (
      NEW.tenant_id,
      'Your rent charge was updated',
      format('Your rent is now %s NGN and is due on %s.', NEW.amount, NEW.due_date),
      'rent', 'unread'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS rent_charges_notify_tenant ON public.rent_charges;
CREATE TRIGGER rent_charges_notify_tenant
AFTER INSERT OR UPDATE OF amount, due_date ON public.rent_charges
FOR EACH ROW EXECUTE FUNCTION public.renttrust_notify_rent_charge();

NOTIFY pgrst, 'reload schema';
COMMIT;
