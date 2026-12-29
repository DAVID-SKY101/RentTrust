BEGIN;

-- Browser profile access used by auth, tenant, lease and payment forms.
GRANT USAGE ON SCHEMA public TO authenticated;
REVOKE ALL ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name) ON public.profiles TO authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Check ownership through a fixed-search-path definer function to avoid an
-- RLS cycle if lease policies also read profile rows.
CREATE OR REPLACE FUNCTION public.renttrust_can_manage_profile(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.leases AS lease
    LEFT JOIN public.properties AS property ON property.id = lease.property_id
    WHERE lease.tenant_id = p_user_id
      AND (
        lease.created_by = auth.uid()
        OR property.owner_id = auth.uid()
      )
  );
$$;
REVOKE ALL ON FUNCTION public.renttrust_can_manage_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.renttrust_can_manage_profile(uuid) TO authenticated;

-- Remove older profile policies so broad property access cannot reveal other
-- tenants' profile details. Inserts remain owned by the auth-user trigger.
DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.profiles', policy_record.policyname);
  END LOOP;
END;
$$;

CREATE POLICY profiles_select_self_or_managed_tenant
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.renttrust_can_manage_profile(id)
  );

CREATE POLICY profiles_update_self_or_managed_tenant
  ON public.profiles FOR UPDATE TO authenticated
  USING (
    id = auth.uid()
    OR public.renttrust_can_manage_profile(id)
  )
  WITH CHECK (
    id = auth.uid()
    OR public.renttrust_can_manage_profile(id)
  );

NOTIFY pgrst, 'reload schema';
COMMIT;
