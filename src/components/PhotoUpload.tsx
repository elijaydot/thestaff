import { useState, useRef } from "react";
import { Camera, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNativeCamera } from "@/hooks/useNativeCamera";

interface PhotoUploadProps {
  value?: string;
  onChange: (photo: string | undefined) => void;
  className?: string;
  compact?: boolean;
  hidePreview?: boolean;
}

export function PhotoUpload({
  value,
  onChange,
  className,
  compact = false,
  hidePreview = false,
}: PhotoUploadProps) {
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { takePhoto, isNativeCamera } = useNativeCamera();

  const handleNativePhoto = async () => {
    setIsLoading(true);
    try {
      const dataUrl = await takePhoto();
      if (dataUrl) {
        onChange(dataUrl);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Image must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Convert to base64
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        
        // Compress if needed (resize to max 800px)
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxSize = 800;
          let { width, height } = img;

          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = (height / width) * maxSize;
              width = maxSize;
            } else {
              width = (width / height) * maxSize;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressed = canvas.toDataURL("image/jpeg", 0.8);
          onChange(compressed);
          setIsLoading(false);
        };
        img.src = base64;
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error processing image:", error);
      setIsLoading(false);
    }
  };

  const handleRemove = () => {
    onChange(undefined);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className={cn(compact ? "inline-flex items-center" : "space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value && !hidePreview ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt="Attached photo"
            className="w-24 h-24 object-cover rounded-xl border border-border/60 shadow-sm"
          />
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Remove attached photo"
            className="absolute -top-2 -right-2 h-7 w-7 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            if (isNativeCamera) {
              handleNativePhoto();
            } else {
              inputRef.current?.click();
            }
          }}
          disabled={isLoading}
          className={cn(
            compact
              ? cn(
                  "min-h-[40px] h-10 rounded-full px-3 gap-1.5 text-xs font-medium border transition-all",
                  value
                    ? "border-brand-gold/45 bg-brand-gold/12 text-foreground hover:bg-brand-gold/20 font-semibold"
                    : "border-border/60 bg-background/70 text-muted-foreground hover:border-brand-gold/40 hover:text-foreground"
                )
              : "gap-2"
          )}
        >
          {isLoading ? (
            <>
              <span className="animate-spin">⏳</span>
              {compact ? "..." : "Processing..."}
            </>
          ) : (
            <>
              <Camera className={cn("w-3.5 h-3.5 shrink-0", compact && value && "text-brand-gold")} />
              <span>{compact ? "Photo" : "Add Photo"}</span>
              {compact && value && (
                <span className="h-1.5 w-1.5 rounded-full bg-brand-gold shrink-0" aria-label="Photo attached" />
              )}
            </>
          )}
        </Button>
      )}
    </div>
  );
}
