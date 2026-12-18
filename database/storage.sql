-- ============================================================================
-- AgriConnect — Supabase Storage Bucket & Policies
-- Run AFTER database/schema.sql (uses public.is_farm_active() & public.is_admin()).
-- ============================================================================

-- 1. Create or update the 'product-images' bucket
--    - Public read enabled for marketplace product cards
--    - File size limit: 5 MB (5,242,880 bytes)
--    - Allowed MIME types: JPEG, PNG, WebP
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Object RLS Policies
--    Folder convention: product-images/<auth.uid()>/<filename>.<ext>

-- Public read access for all product images
DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

-- Authenticated active (non-suspended) farmers can upload ONLY inside their own user-specific folder
DROP POLICY IF EXISTS "product_images_farmer_insert_own_folder" ON storage.objects;
CREATE POLICY "product_images_farmer_insert_own_folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND name !~ '\.\.'
    AND array_length(storage.foldername(name), 1) = 1
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
    AND (
      public.is_farm_active()
      OR public.is_admin()
    )
  );

-- Authenticated active (non-suspended) farmers can update ONLY files inside their own folder
DROP POLICY IF EXISTS "product_images_farmer_update_own_folder" ON storage.objects;
CREATE POLICY "product_images_farmer_update_own_folder"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (
        array_length(storage.foldername(name), 1) = 1
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND public.is_farm_active()
      )
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND name !~ '\.\.'
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
    AND (
      (
        array_length(storage.foldername(name), 1) = 1
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND public.is_farm_active()
      )
      OR public.is_admin()
    )
  );

-- Authenticated active (non-suspended) farmers can delete ONLY files inside their own folder (admins can delete any)
DROP POLICY IF EXISTS "product_images_farmer_delete_own_folder" ON storage.objects;
CREATE POLICY "product_images_farmer_delete_own_folder"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (
      (
        array_length(storage.foldername(name), 1) = 1
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND public.is_farm_active()
      )
      OR public.is_admin()
    )
  );
