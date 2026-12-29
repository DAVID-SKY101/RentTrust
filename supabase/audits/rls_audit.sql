-- Read-only audit for the active Supabase project. Run this in the Supabase
-- SQL editor after applying the RLS migrations. It does not modify data.

-- 1. Every public table, whether RLS is enabled, and how many policies exist.
SELECT
  table_rel.relname AS table_name,
  table_rel.relrowsecurity AS rls_enabled,
  table_rel.relforcerowsecurity AS force_rls,
  count(policy.policyname) AS policy_count
FROM pg_class AS table_rel
JOIN pg_namespace AS table_schema ON table_schema.oid = table_rel.relnamespace
LEFT JOIN pg_policies AS policy
  ON policy.schemaname = table_schema.nspname
 AND policy.tablename = table_rel.relname
WHERE table_schema.nspname = 'public'
  AND table_rel.relkind IN ('r', 'p')
GROUP BY table_rel.relname, table_rel.relrowsecurity, table_rel.relforcerowsecurity
ORDER BY table_rel.relname;

-- 2. Exact policies that govern browser access to public tables and Storage.
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
   OR (schemaname = 'storage' AND tablename = 'objects')
ORDER BY schemaname, tablename, policyname;

-- 3. Table privileges granted to authenticated (RLS still limits the rows).
SELECT table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee = 'authenticated'
ORDER BY table_name, privilege_type;

-- 4. Storage buckets and public/private setting.
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY id;
