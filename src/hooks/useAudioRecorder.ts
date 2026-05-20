import { useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function useAudioRecorder() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const canRecord = typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined';

  const startRecording = useCallback(async () => {
    if (!canRecord) {
      toast({
        title: 'Voice memo is not available',
        description: 'This browser or webview does not support audio recording.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      streamRef.current = stream;
      chunksRef.current = [];
      setDuration(0);

      const options: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options.mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options.mimeType = 'audio/mp4';
      }

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(1000);
      setIsRecording(true);

      // Timer
      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    } catch (error) {
      const errorName = (error as DOMException | undefined)?.name;
      const description = errorName === 'NotAllowedError'
        ? 'Microphone permission is blocked. Allow microphone access and try again.'
        : errorName === 'NotFoundError'
          ? 'No microphone was found on this device.'
          : 'Unable to start recording on this device.';

      toast({
        title: 'Microphone unavailable',
        description,
        variant: 'destructive',
      });
    }
  }, [canRecord, toast]);

  const stopRecording = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (timerRef.current) clearInterval(timerRef.current);

      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        resolve(null);
        return;
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        resolve(blob);
      };

      recorder.stop();
    });
  }, []);

  const uploadAudio = useCallback(async (blob: Blob): Promise<string | null> => {
    if (!user) return null;
    setIsUploading(true);

    try {
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const fileName = `${user.id}/${Date.now()}.${ext}`;

      const { error } = await supabase.storage
        .from('audio-recordings')
        .upload(fileName, blob, { contentType: blob.type });

      if (error) throw error;

      // Get signed URL (valid for 1 year)
      const { data: urlData } = await supabase.storage
        .from('audio-recordings')
        .createSignedUrl(fileName, 31536000);

      const url = urlData?.signedUrl || null;
      setAudioUrl(url);
      return url;
    } catch (err) {
      console.error('Audio upload error:', err);
      toast({ title: "Failed to upload audio", variant: "destructive" });
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [user, toast]);

  const clearAudio = useCallback(() => {
    setAudioUrl(null);
    setDuration(0);
  }, []);

  return {
    isRecording,
    isUploading,
    audioUrl,
    duration,
    canRecord,
    startRecording,
    stopRecording,
    uploadAudio,
    clearAudio,
  };
}
