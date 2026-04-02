
-- Add storage UPDATE policy for audio-recordings bucket
CREATE POLICY "Users can update own audio recordings"
ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'audio-recordings' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'audio-recordings' AND (auth.uid())::text = (storage.foldername(name))[1]);
