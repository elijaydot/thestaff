import { useState, useRef } from 'react';
import { Mic, Square, Loader2, Play, Pause, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { cn } from '@/lib/utils';

interface AudioMemoRecorderProps {
  onAudioSaved: (url: string) => void;
  existingUrl?: string | null;
  onRemove?: () => void;
  compact?: boolean;
}

export function AudioMemoRecorder({
  onAudioSaved,
  existingUrl,
  onRemove,
  compact = false,
}: AudioMemoRecorderProps) {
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
      <div
        className={cn(
          "flex items-center gap-1 border border-brand-gold/40 bg-brand-gold/12",
          compact ? "min-h-[40px] h-10 rounded-full pl-1.5 pr-1" : "px-3 py-2 rounded-lg"
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(compact ? "h-8 w-8 rounded-full" : "h-8 w-8")}
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause voice memo" : "Play voice memo"}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 text-brand-gold" /> : <Play className="w-3.5 h-3.5 text-brand-gold" />}
        </Button>
        <span className={cn("text-xs font-medium text-foreground/85", compact ? "pr-0.5" : "flex-1")}>
          {compact ? "Voice" : "Voice memo attached"}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("text-destructive hover:text-destructive", compact ? "h-8 w-8 rounded-full" : "h-8 w-8")}
          onClick={handleRemove}
          aria-label="Remove voice memo"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      {isUploading ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          className={cn("gap-1.5", compact && "min-h-[40px] h-10 rounded-full px-3 text-xs font-medium")}
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Saving...
        </Button>
      ) : isRecording ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleStop}
            className={cn("gap-1.5", compact && "min-h-[40px] h-10 rounded-full px-3 text-xs font-medium")}
          >
            <Square className="w-3 h-3" />
            Stop
          </Button>
          <span className="text-xs font-mono text-destructive animate-pulse">
            ● {formatTime(duration)}
          </span>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={startRecording}
          disabled={!canRecord}
          className={cn(
            compact
              ? "min-h-[40px] h-10 rounded-full px-3 gap-1.5 text-xs font-medium border-border/60 bg-background/70 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground"
              : "gap-2"
          )}
          title={!canRecord ? 'Voice memo recording is not supported on this device/browser.' : undefined}
        >
          <Mic className="w-3.5 h-3.5 shrink-0" />
          {compact ? "Voice" : "Voice Memo"}
        </Button>
      )}
    </div>
  );
}
