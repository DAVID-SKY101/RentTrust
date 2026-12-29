BEGIN;

-- Break the RLS cycle:
-- organizations_member_select reads organization_members, while the old
-- organization_members_org_owner_select policy read organizations.
-- Landlords retrieve pending tenant requests through the SECURITY DEFINER
-- list_pending_tenant_requests() RPC, so browser reads of every org member
-- are not required.
DROP POLICY IF EXISTS organization_members_org_owner_select
  ON public.organization_members;

-- Keep active members able to read their own organization's details. The
-- remaining organization_members policy is scoped to user_id = auth.uid()
-- and does not query organizations, so this policy no longer recurses.
DROP POLICY IF EXISTS organizations_member_select ON public.organizations;
CREATE POLICY organizations_member_select
  ON public.organizations FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.organization_members member
    WHERE member.organization_id = organizations.id
      AND member.user_id = auth.uid()
      AND member.status = 'active'
  ));

GRANT SELECT ON public.organizations, public.organization_members TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
