DROP POLICY IF EXISTS "Public read portfolio files" ON storage.objects;
CREATE POLICY "Admins read portfolio files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'portfolio' AND public.has_role((select auth.uid()), 'admin'::public.app_role));