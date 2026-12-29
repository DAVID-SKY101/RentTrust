BEGIN;

-- Property image metadata is available only to the owner of its property.
-- This replaces older broad policies so a tenant cannot browse another
-- resident's property media through the metadata table.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.property_images TO authenticated;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'property_images'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.property_images', policy_record.policyname);
  END LOOP;
END;
$$;

CREATE POLICY property_images_owner_select
  ON public.property_images FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.properties property
    WHERE property.id = property_images.property_id
      AND property.owner_id = auth.uid()
  ));

CREATE POLICY property_images_owner_insert
  ON public.property_images FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.properties property
      WHERE property.id = property_images.property_id
        AND property.owner_id = auth.uid()
    )
  );

CREATE POLICY property_images_owner_update
  ON public.property_images FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.properties property
    WHERE property.id = property_images.property_id
      AND property.owner_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1
    FROM public.properties property
    WHERE property.id = property_images.property_id
      AND property.owner_id = auth.uid()
  ));

CREATE POLICY property_images_owner_delete
  ON public.property_images FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.properties property
    WHERE property.id = property_images.property_id
      AND property.owner_id = auth.uid()
  ));

-- The app stores objects under <auth.uid()>/<folder>/..., so ownership of
-- private bucket objects is tied to the authenticated user's first path part.
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('property-images', 'property-images', false),
  ('documents', 'documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS property_images_owner_select ON storage.objects;
DROP POLICY IF EXISTS property_images_owner_insert ON storage.objects;
DROP POLICY IF EXISTS property_images_owner_update ON storage.objects;
DROP POLICY IF EXISTS property_images_owner_delete ON storage.objects;

CREATE POLICY property_images_owner_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'property-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY property_images_owner_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'property-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY property_images_owner_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'property-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY property_images_owner_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS documents_owner_select ON storage.objects;
DROP POLICY IF EXISTS documents_owner_insert ON storage.objects;
DROP POLICY IF EXISTS documents_owner_update ON storage.objects;
DROP POLICY IF EXISTS documents_owner_delete ON storage.objects;

CREATE POLICY documents_owner_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY documents_owner_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY documents_owner_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY documents_owner_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

NOTIFY pgrst, 'reload schema';
COMMIT;
