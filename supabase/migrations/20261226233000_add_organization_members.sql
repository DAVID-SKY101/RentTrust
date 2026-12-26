CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('tenant', 'property_manager')),
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'organization_members'
      AND policyname = 'organization_members_owner_select'
  ) THEN
    CREATE POLICY organization_members_owner_select
      ON public.organization_members FOR SELECT
      USING (user_id = auth.uid());
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'organizations'
      AND policyname = 'organizations_member_select'
  ) THEN
    CREATE POLICY organizations_member_select
      ON public.organizations FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.organization_members member
          WHERE member.organization_id = organizations.id
            AND member.user_id = auth.uid()
            AND member.status = 'active'
        )
      );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_organization_by_code(p_code text, p_role text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organization_id uuid;
BEGIN
  IF p_role NOT IN ('tenant', 'property_manager') THEN
    RAISE EXCEPTION 'Only tenants and property managers can join an organization by code.';
  END IF;

  SELECT id INTO organization_id
  FROM public.organizations
  WHERE code = p_code;

  IF organization_id IS NULL THEN
    RAISE EXCEPTION 'No organization was found for that code.';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, role, status)
  VALUES (organization_id, auth.uid(), p_role, 'active')
  ON CONFLICT (organization_id, user_id)
  DO UPDATE SET role = EXCLUDED.role, status = 'active';

  RETURN organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_organization_by_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_organization_by_code(text, text) TO authenticated;
