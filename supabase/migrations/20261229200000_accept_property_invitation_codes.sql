BEGIN;

-- Tenants may use either the landlord's organisation code or a property's
-- RentTrust code. A property code resolves to its owner's organisation.
CREATE OR REPLACE FUNCTION public.join_organization_by_code(p_code text, p_role text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_organization_id uuid;
  v_property_owner_id uuid;
  v_member_id uuid;
  v_existing_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in before joining an organization.';
  END IF;
  IF p_role NOT IN ('tenant', 'property_manager') THEN
    RAISE EXCEPTION 'Only tenants and property managers can join by code.';
  END IF;
  IF nullif(trim(p_code), '') IS NULL THEN
    RAISE EXCEPTION 'Enter the landlord invitation code.';
  END IF;

  -- Prefer a landlord-level organisation code when a code matches both.
  SELECT organization.id INTO v_organization_id
  FROM public.organizations AS organization
  WHERE lower(trim(organization.code)) = lower(trim(p_code))
  LIMIT 1;

  -- Also accept a property code, then resolve the owning landlord's org.
  IF v_organization_id IS NULL THEN
    SELECT property.owner_id INTO v_property_owner_id
    FROM public.properties AS property
    WHERE lower(trim(property.code)) = lower(trim(p_code))
    LIMIT 1;

    IF v_property_owner_id IS NOT NULL THEN
      SELECT organization.id INTO v_organization_id
      FROM public.organizations AS organization
      WHERE organization.owner_id = v_property_owner_id
      ORDER BY organization.created_at
      LIMIT 1;
      IF v_organization_id IS NULL THEN
        RAISE EXCEPTION 'That property code is valid, but its landlord has not created an organisation in Settings yet.';
      END IF;
    END IF;
  END IF;

  IF v_organization_id IS NULL THEN
    RAISE EXCEPTION 'No landlord invitation or property code matched.';
  END IF;

  SELECT member.id, member.role
    INTO v_member_id, v_existing_role
  FROM public.organization_members AS member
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
        'A tenant signed up with your landlord or property invitation code. Review the request in Tenant approvals.',
        'tenant', 'unread'
      FROM public.organizations AS organization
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

NOTIFY pgrst, 'reload schema';
COMMIT;
