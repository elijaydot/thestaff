import { useState, useRef, useEffect } from "react";
import { Camera, User, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface ProfileSectionProps {
  className?: string;
}

// Default avatar options
const DEFAULT_AVATARS = [
  { id: 'shepherd', emoji: '🧑‍🌾', label: 'Shepherd' },
  { id: 'lamb', emoji: '🐑', label: 'Lamb' },
  { id: 'dove', emoji: '🕊️', label: 'Dove' },
  { id: 'cross', emoji: '✝️', label: 'Cross' },
  { id: 'heart', emoji: '❤️', label: 'Heart' },
  { id: 'pray', emoji: '🙏', label: 'Praying' },
  { id: 'star', emoji: '⭐', label: 'Star' },
  { id: 'sun', emoji: '☀️', label: 'Sun' },
  { id: 'mountain', emoji: '⛰️', label: 'Mountain' },
  { id: 'tree', emoji: '🌳', label: 'Tree' },
  { id: 'flower', emoji: '🌸', label: 'Flower' },
  { id: 'rainbow', emoji: '🌈', label: 'Rainbow' },
];

export function ProfileSection({ className }: ProfileSectionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Load profile on mount
  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user.id)
      .single();
    
    if (data && !error) {
      setDisplayName(data.display_name || "");
      // Check if avatar_url is an emoji identifier
      if (data.avatar_url?.startsWith('emoji:')) {
        setSelectedEmoji(data.avatar_url.replace('emoji:', ''));
        setAvatarUrl(null);
      } else {
        setAvatarUrl(data.avatar_url);
        setSelectedEmoji(null);
      }
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image under 2MB",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      // Compress and convert to base64 for storage in profile
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        
        // Compress image
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement("canvas");
          const maxSize = 200;
          let { width, height } = img;

          // Center crop to square
          const size = Math.min(width, height);
          const offsetX = (width - size) / 2;
          const offsetY = (height - size) / 2;

          canvas.width = maxSize;
          canvas.height = maxSize;
          const ctx = canvas.getContext("2d");
          
          // Draw circular crop
          if (ctx) {
            ctx.beginPath();
            ctx.arc(maxSize / 2, maxSize / 2, maxSize / 2, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, maxSize, maxSize);
          }
          
          const compressed = canvas.toDataURL("image/jpeg", 0.85);
          
          // Update profile with avatar
          const { error } = await supabase
            .from('profiles')
            .update({ avatar_url: compressed })
            .eq('id', user.id);

          if (error) {
            throw error;
          }

          setAvatarUrl(compressed);
          setSelectedEmoji(null);
          setShowAvatarPicker(false);
          toast({
            title: "Avatar updated",
            description: "Your profile picture has been updated",
          });
          setIsUploading(false);
        };
        img.src = base64;
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast({
        title: "Upload failed",
        description: "Could not upload avatar. Please try again.",
        variant: "destructive",
      });
      setIsUploading(false);
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!user) return;
    
    setIsUploading(true);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: `emoji:${emoji}` })
        .eq('id', user.id);

      if (error) throw error;

      setSelectedEmoji(emoji);
      setAvatarUrl(null);
      setShowAvatarPicker(false);
      toast({
        title: "Avatar updated",
        description: "Your avatar has been changed",
      });
    } catch (error) {
      console.error("Error updating avatar:", error);
      toast({
        title: "Update failed",
        description: "Could not update avatar. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsSaving(true);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: "Profile saved",
        description: "Your display name has been updated",
      });
    } catch (error) {
      console.error("Error saving profile:", error);
      toast({
        title: "Save failed",
        description: "Could not save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  const initials = displayName
    ? displayName.slice(0, 2).toUpperCase()
    : user.email?.slice(0, 2).toUpperCase() || "U";

  // Find the selected emoji object
  const emojiAvatar = selectedEmoji ? DEFAULT_AVATARS.find(a => a.emoji === selectedEmoji) : null;

  return (
    <div className={className}>
      <div className="flex flex-col items-center gap-4">
        {/* Avatar */}
        <div className="relative">
          <Avatar className="w-24 h-24 border-2 border-accent/30 shadow-lg">
            {selectedEmoji ? (
              <AvatarFallback className="bg-accent/10 text-4xl">
                {selectedEmoji}
              </AvatarFallback>
            ) : avatarUrl ? (
              <AvatarImage 
                src={avatarUrl} 
                alt="Profile" 
                className="object-cover"
              />
            ) : (
              <AvatarFallback className="bg-accent/20 text-accent text-xl font-display">
                {initials}
              </AvatarFallback>
            )}
          </Avatar>
          
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          
          <button
            onClick={() => setShowAvatarPicker(!showAvatarPicker)}
            disabled={isUploading}
            className="absolute -bottom-1 -right-1 p-2 rounded-full bg-accent text-accent-foreground shadow-md hover:bg-accent/90 transition-colors disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Avatar Picker */}
        {showAvatarPicker && (
          <div className="w-full p-4 rounded-lg border border-border/30 bg-card space-y-4">
            <div>
              <p className="text-sm font-medium mb-3">Choose an avatar</p>
              <div className="grid grid-cols-6 gap-2">
                {DEFAULT_AVATARS.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => handleEmojiSelect(avatar.emoji)}
                    className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all",
                      selectedEmoji === avatar.emoji
                        ? "bg-accent/20 ring-2 ring-accent"
                        : "bg-muted/50 hover:bg-muted"
                    )}
                    title={avatar.label}
                  >
                    {avatar.emoji}
                    {selectedEmoji === avatar.emoji && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-accent-foreground" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-border/50" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border/50" />
            </div>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2"
              onClick={() => inputRef.current?.click()}
              disabled={isUploading}
            >
              <Camera className="w-4 h-4" />
              Upload Photo
            </Button>
          </div>
        )}

        {/* Email */}
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>

      {/* Display Name */}
      <div className="space-y-2 mt-4">
        <Label htmlFor="displayName">Display Name</Label>
        <Input
          id="displayName"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Enter your name"
          className="text-center"
        />
      </div>

      <Button
        onClick={handleSaveProfile}
        disabled={isSaving}
        className="w-full mt-4 gap-2"
      >
        {isSaving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <User className="w-4 h-4" />
            Save Profile
          </>
        )}
      </Button>
    </div>
  );
}
