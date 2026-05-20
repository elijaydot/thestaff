import { useState, useRef } from 'react';
import { Mic, Square, Loader2, Play, Pause, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { cn } from '@/lib/utils';

interface AudioMemoRecorderProps {
  onAudioSaved: (url: string) => void;
  existingUrl?: string | null;
  onRemove?: () => void;
}

export function AudioMemoRecorder({ onAudioSaved, existingUrl, onRemove }: AudioMemoRecorderProps) {
  const { isRecording, isUploading, duration, canRecord, startRecording, stopRecording, uploadAudio } = useAudioRecorder();
  const [localBlobUrl, setLocalBlobUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleStop = async () => {
    const blob = await stopRecording();
    if (blob) {
      const blobUrl = URL.createObjectURL(blob);
      setLocalBlobUrl(blobUrl);

      const uploadedUrl = await uploadAudio(blob);
      if (uploadedUrl) {
        onAudioSaved(uploadedUrl);
      }
    }
  };

  const togglePlay = () => {
    const src = existingUrl || localBlobUrl;
    if (!src) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(src);
      audioRef.current.onended = () => setIsPlaying(false);
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleRemove = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setLocalBlobUrl(null);
    setIsPlaying(false);
    onRemove?.();
  };

  const hasAudio = existingUrl || localBlobUrl;

  if (hasAudio && !isRecording) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent/10 border border-accent/20">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={togglePlay}>
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>
        <span className="text-xs text-muted-foreground flex-1">Voice memo attached</span>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={handleRemove}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {isUploading ? (
        <Button variant="outline" size="sm" disabled className="gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Saving...
        </Button>
      ) : isRecording ? (
        <div className="flex items-center gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={handleStop}
            className="gap-2"
          >
            <Square className="w-3.5 h-3.5" />
            Stop
          </Button>
          <span className={cn("text-xs font-mono text-destructive animate-pulse")}>
            ● {formatTime(duration)}
          </span>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={startRecording}
          disabled={!canRecord}
          className="gap-2"
          title={!canRecord ? 'Voice memo recording is not supported on this device/browser.' : undefined}
        >
          <Mic className="w-4 h-4" />
          Voice Memo
        </Button>
      )}
    </div>
  );
}
