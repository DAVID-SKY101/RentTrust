CREATE OR REPLACE FUNCTION public.renttrust_random_code()
RETURNS text
LANGUAGE sql
VOLATILE
AS $$
  SELECT 'RentTrust-' || lpad(floor(random() * 1000000)::int::text, 6, '0');
$$;

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  email text,
  phone text,
  address text,
  code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS code text;

UPDATE public.properties
SET code = NULL
WHERE code IS NOT NULL
  AND code !~ '^RentTrust-[0-9]{6}$';

UPDATE public.organizations
SET code = NULL
WHERE code IS NOT NULL
  AND code !~ '^RentTrust-[0-9]{6}$';

WITH duplicates AS (
  SELECT id, row_number() OVER (PARTITION BY code ORDER BY id) AS duplicate_number
  FROM public.properties
  WHERE code IS NOT NULL
)
UPDATE public.properties p
SET code = NULL
FROM duplicates d
WHERE p.id = d.id AND d.duplicate_number > 1;

WITH duplicates AS (
  SELECT id, row_number() OVER (PARTITION BY code ORDER BY id) AS duplicate_number
  FROM public.organizations
  WHERE code IS NOT NULL
)
UPDATE public.organizations o
SET code = NULL
FROM duplicates d
WHERE o.id = d.id AND d.duplicate_number > 1;

DO $$
DECLARE
  record_id uuid;
  candidate text;
BEGIN
  FOR record_id IN SELECT id FROM public.properties WHERE code IS NULL LOOP
    LOOP
      candidate := public.renttrust_random_code();
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.properties WHERE code = candidate);
    END LOOP;
    UPDATE public.properties SET code = candidate WHERE id = record_id;
  END LOOP;

  FOR record_id IN SELECT id FROM public.organizations WHERE code IS NULL LOOP
    LOOP
      candidate := public.renttrust_random_code();
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.organizations WHERE code = candidate);
    END LOOP;
    UPDATE public.organizations SET code = candidate WHERE id = record_id;
  END LOOP;
END;
$$;

ALTER TABLE public.properties
  ALTER COLUMN code SET NOT NULL;

ALTER TABLE public.organizations
  ALTER COLUMN code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS properties_code_key ON public.properties(code);
CREATE UNIQUE INDEX IF NOT EXISTS organizations_code_key ON public.organizations(code);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'properties_code_format'
      AND conrelid = 'public.properties'::regclass
  ) THEN
    ALTER TABLE public.properties
      ADD CONSTRAINT properties_code_format
      CHECK (code ~ '^RentTrust-[0-9]{6}$');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_code_format'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_code_format
      CHECK (code ~ '^RentTrust-[0-9]{6}$');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_property_renttrust_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  candidate text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.code IS DISTINCT FROM OLD.code THEN
    RAISE EXCEPTION 'A property code cannot be changed.';
  END IF;

  IF TG_OP = 'INSERT' THEN
    LOOP
      candidate := public.renttrust_random_code();
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.properties WHERE code = candidate
      );
    END LOOP;
    NEW.code := candidate;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_organization_renttrust_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  candidate text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.code IS DISTINCT FROM OLD.code THEN
    RAISE EXCEPTION 'An organization code cannot be changed.';
  END IF;

  IF TG_OP = 'INSERT' THEN
    LOOP
      candidate := public.renttrust_random_code();
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.organizations WHERE code = candidate
      );
    END LOOP;
    NEW.code := candidate;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS properties_set_renttrust_code ON public.properties;
CREATE TRIGGER properties_set_renttrust_code
BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW
EXECUTE FUNCTION public.set_property_renttrust_code();

DROP TRIGGER IF EXISTS organizations_set_renttrust_code ON public.organizations;
CREATE TRIGGER organizations_set_renttrust_code
BEFORE INSERT OR UPDATE ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.set_organization_renttrust_code();

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'organizations'
      AND policyname = 'organizations_owner_select'
  ) THEN
    CREATE POLICY organizations_owner_select
      ON public.organizations FOR SELECT
      USING (owner_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'organizations'
      AND policyname = 'organizations_owner_insert'
  ) THEN
    CREATE POLICY organizations_owner_insert
      ON public.organizations FOR INSERT
      WITH CHECK (owner_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'organizations'
      AND policyname = 'organizations_owner_update'
  ) THEN
    CREATE POLICY organizations_owner_update
      ON public.organizations FOR UPDATE
      USING (owner_id = auth.uid())
      WITH CHECK (owner_id = auth.uid());
  END IF;
END;
$$;
