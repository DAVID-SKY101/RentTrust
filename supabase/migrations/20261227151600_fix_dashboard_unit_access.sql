GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.units, public.buildings
TO authenticated;

GRANT SELECT
ON TABLE public.properties
TO authenticated;

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'units'
      AND policyname = 'units_owner_select'
  ) THEN
    CREATE POLICY units_owner_select
      ON public.units
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = units.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'units'
      AND policyname = 'units_owner_insert'
  ) THEN
    CREATE POLICY units_owner_insert
      ON public.units
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = units.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'units'
      AND policyname = 'units_owner_update'
  ) THEN
    CREATE POLICY units_owner_update
      ON public.units
      FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = units.property_id
            AND property.owner_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = units.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'units'
      AND policyname = 'units_owner_delete'
  ) THEN
    CREATE POLICY units_owner_delete
      ON public.units
      FOR DELETE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = units.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'buildings'
      AND policyname = 'buildings_owner_select'
  ) THEN
    CREATE POLICY buildings_owner_select
      ON public.buildings
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = buildings.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'buildings'
      AND policyname = 'buildings_owner_insert'
  ) THEN
    CREATE POLICY buildings_owner_insert
      ON public.buildings
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = buildings.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'buildings'
      AND policyname = 'buildings_owner_update'
  ) THEN
    CREATE POLICY buildings_owner_update
      ON public.buildings
      FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = buildings.property_id
            AND property.owner_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = buildings.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'buildings'
      AND policyname = 'buildings_owner_delete'
  ) THEN
    CREATE POLICY buildings_owner_delete
      ON public.buildings
      FOR DELETE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.properties property
          WHERE property.id = buildings.property_id
            AND property.owner_id = auth.uid()
        )
      );
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
