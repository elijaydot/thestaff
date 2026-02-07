
-- Add audio_url column to gratitude_entries for voice memos
ALTER TABLE public.gratitude_entries ADD COLUMN IF NOT EXISTS audio_url text;

-- Create gratitude_letters table
CREATE TABLE public.gratitude_letters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  recipient_name TEXT NOT NULL,
  content TEXT NOT NULL,
  is_sent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.gratitude_letters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own letters"
  ON public.gratitude_letters FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own letters"
  ON public.gratitude_letters FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own letters"
  ON public.gratitude_letters FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own letters"
  ON public.gratitude_letters FOR DELETE
  USING (auth.uid() = user_id);

-- Create user_challenges table for tracking challenge progress
CREATE TABLE public.user_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  challenge_id TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_days INTEGER NOT NULL DEFAULT 0,
  last_completed_date TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own challenges"
  ON public.user_challenges FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can start challenges"
  ON public.user_challenges FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own challenges"
  ON public.user_challenges FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own challenges"
  ON public.user_challenges FOR DELETE
  USING (auth.uid() = user_id);

-- Create storage bucket for audio recordings
INSERT INTO storage.buckets (id, name, public, file_size_limit) 
VALUES ('audio-recordings', 'audio-recordings', false, 10485760)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for audio recordings
CREATE POLICY "Users can upload their own audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'audio-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'audio-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own audio"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'audio-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Add updated_at trigger for letters
CREATE TRIGGER update_gratitude_letters_updated_at
  BEFORE UPDATE ON public.gratitude_letters
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
