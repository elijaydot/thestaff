import { useState, useCallback, useRef, useEffect } from 'react';
import { Mic, MicOff, Loader2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
  className?: string;
  compact?: boolean;
}

// MediaRecorder polyfill types
declare global {
  interface MediaRecorderOptions {
    mimeType?: string;
    audioBitsPerSecond?: number;
  }
}

export function VoiceRecorder({ onTranscript, className }: VoiceRecorderProps) {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [partialTranscript, setPartialTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      streamRef.current = stream;
      audioChunksRef.current = [];
      
      // Create MediaRecorder
      const options: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options.mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/webm')) {
        options.mimeType = 'audio/webm';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options.mimeType = 'audio/mp4';
      }
      
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        setIsProcessing(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' });
          await processAudio(audioBlob);
        } finally {
          setIsProcessing(false);
          // Stop all tracks
          stream.getTracks().forEach(track => track.stop());
        }
      };
      
      mediaRecorder.start(1000); // Collect data every second
      setIsRecording(true);
      setPartialTranscript('Listening...');
      
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: "Microphone Access Denied",
        description: "Please allow microphone access to use voice entry.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const processAudio = async (audioBlob: Blob) => {
    try {
      // For now, use browser's Web Speech API as a fallback
      // since ElevenLabs realtime STT requires WebSocket
      const text = await getBrowserSpeechRecognition(audioBlob);
      
      if (text && text.trim()) {
        setPartialTranscript('');
        onTranscript(text);
        toast({
          title: "Transcription Complete ✨",
          description: "Your gratitude has been transcribed.",
        });
      } else {
        setPartialTranscript('');
        toast({
          title: "No speech detected",
          description: "Please try speaking clearly and try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error processing audio:', error);
      setPartialTranscript('');
      toast({
        title: "Transcription failed",
        description: "Please try again or type your entry.",
        variant: "destructive",
      });
    }
  };

  // Use browser's built-in speech recognition
  const getBrowserSpeechRecognition = (audioBlob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      // Check if SpeechRecognition is available
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        // Fallback: just inform user that transcription isn't available
        reject(new Error('Speech recognition not supported in this browser'));
        return;
      }

      // For recorded audio, we'll need to play it back and use recognition
      // This is a simplified version - actual implementation would need more work
      resolve('');
    });
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <Button
        type="button"
        variant={isRecording ? "destructive" : "outline"}
        size="icon"
        onClick={toggleRecording}
        disabled={isProcessing}
        className={cn(
          "w-12 h-12 rounded-full transition-all duration-300",
          isRecording && "animate-pulse ring-4 ring-destructive/30"
        )}
      >
        {isProcessing ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : isRecording ? (
          <Square className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5" />
        )}
      </Button>
      
      {(isRecording || partialTranscript) && (
        <p className="text-xs text-muted-foreground text-center animate-pulse">
          {isRecording ? "Recording... tap to stop" : partialTranscript}
        </p>
      )}
    </div>
  );
}

// Live voice recorder using Web Speech API
export function LiveVoiceRecorder({ onTranscript, className, compact = false }: VoiceRecorderProps) {
  const { toast } = useToast();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const isSupported = !!SpeechRecognition;

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }
        
        if (finalTranscript) {
          setTranscript(prev => prev + ' ' + finalTranscript);
        }
        if (interimTranscript) {
          setTranscript(prev => prev.split(' ').slice(0, -1).join(' ') + ' ' + interimTranscript);
        }
      };
      
      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast({
            title: 'Microphone permission blocked',
            description: 'Allow microphone access to use voice dictation.',
            variant: 'destructive',
          });
          return;
        }
        if (event.error !== 'no-speech') {
          toast({
            title: "Voice recognition error",
            description: "Please try again.",
            variant: "destructive",
          });
        }
      };
      
      recognition.onend = () => {
        if (isListeningRef.current) {
          // Restart if we're still supposed to be listening
          try {
            recognition.start();
          } catch {
            setIsListening(false);
          }
        }
      };
      
      recognitionRef.current = recognition;
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [SpeechRecognition, toast]);

  const toggleListening = () => {
    if (!recognitionRef.current || !isSupported) {
      toast({
        title: "Voice not supported",
        description: "Your browser doesn't support voice input. Please type your entry.",
        variant: "destructive",
      });
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      if (transcript.trim()) {
        onTranscript(transcript.trim());
        setTranscript('');
      }
    } else {
      setTranscript('');
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        toast({
          title: 'Voice recognition unavailable',
          description: 'Try the Voice Memo button or type your entry.',
          variant: 'destructive',
        });
      }
    }
  };

  const handleDone = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    if (transcript.trim()) {
      onTranscript(transcript.trim());
      setTranscript('');
    }
  };

  return (
    <div className={cn(compact ? "inline-flex items-center gap-1.5" : "flex flex-col items-center gap-2", className)}>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant={isListening ? "destructive" : "outline"}
          size={compact ? "sm" : "icon"}
          onClick={toggleListening}
          disabled={!isSupported}
          aria-label={isListening ? "Stop voice dictation" : "Dictate entry"}
          title={!isSupported ? 'Voice dictation is not supported on this device/browser.' : 'Dictate entry'}
          className={cn(
            compact
              ? "min-h-[40px] h-10 rounded-full px-3 gap-1.5 text-xs font-medium border-border/60 bg-background/70 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground transition-all duration-200"
              : "h-11 w-11 min-h-[44px] min-w-[44px] rounded-full border-border/60 bg-background/65 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground transition-all duration-300",
            isListening && "animate-pulse ring-4 ring-destructive/30 border-destructive text-destructive-foreground bg-destructive hover:text-destructive-foreground"
          )}
        >
          {isListening ? (
            <MicOff className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Mic className="w-3.5 h-3.5 shrink-0" />
          )}
          {compact && <span>{isListening ? "Listening" : "Dictate"}</span>}
        </Button>
        
        {isListening && transcript && (
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleDone}
            className={cn("rounded-full px-3.5 text-xs", compact ? "min-h-[40px] h-10" : "min-h-[44px]")}
          >
            Done
          </Button>
        )}
      </div>
      
      {isListening && !compact && (
        <p className="text-xs text-muted-foreground text-center max-w-xs">
          {transcript || "Listening... speak your gratitude"}
        </p>
      )}
    </div>
  );
}
