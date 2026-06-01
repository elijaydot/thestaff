import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Calendar, Tag, Pencil, Trash2, Share2, BookOpen, Check, X, HandHeart, Sparkles, Download, Volume2, ZoomIn } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CategorySelector } from "@/components/CategorySelector";
import { ScriptureInput } from "@/components/ScriptureInput";
import { ShareEntryCard } from "@/components/ShareEntryCard";
import { GratitudeEntry, GratitudeCategory } from "@/types/gratitude";
import { useGratitude } from "@/contexts/GratitudeContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { saveBlobFile } from "@/lib/fileSave";
import { useNativeShare } from "@/hooks/useNativeShare";
import { platform } from "@/lib/platform";

const CATEGORY_COLORS: Record<GratitudeCategory, string> = {
  'Provision': 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
  'Relationships': 'bg-rose-500/20 text-rose-700 dark:text-rose-400',
  'Health': 'bg-green-500/20 text-green-700 dark:text-green-400',
  'Spiritual Growth': 'bg-purple-500/20 text-purple-700 dark:text-purple-400',
  'Answered Prayer': 'bg-blue-500/20 text-blue-700 dark:text-blue-400',
  'Beauty in Creation': 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400',
  'Other': 'bg-gray-500/20 text-gray-700 dark:text-gray-400',
};

interface EntryDetailModalProps {
  entry: GratitudeEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: (entry: GratitudeEntry) => void;
  readOnly?: boolean;
  extraActions?: React.ReactNode;
}

export function EntryDetailModal({ entry, open, onOpenChange, onDelete, readOnly, extraActions }: EntryDetailModalProps) {
  const { updateEntry, settings } = useGratitude();
  const { toast } = useToast();
  const { share } = useNativeShare();
  const preferredVersion = settings.scripture.preferredVersion;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [editCategories, setEditCategories] = useState<GratitudeCategory[]>([]);
  const [editScripture, setEditScripture] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [audioActionPending, setAudioActionPending] = useState(false);
  const [imageActionPending, setImageActionPending] = useState(false);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);

  const toBase64 = async (blob: Blob): Promise<string> => {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        if (!base64) {
          reject(new Error('Failed to encode file'));
          return;
        }
        resolve(base64);
      };
      reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
      reader.readAsDataURL(blob);
    });
  };

  // Initialize edit state when switching to edit mode
  const startEditing = () => {
    if (!entry) return;
    setEditContent(entry.content);
    setEditCategories(entry.categories);
    setEditScripture(entry.scripture?.reference || "");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditContent("");
    setEditCategories([]);
    setEditScripture("");
  };

  const saveChanges = async () => {
    if (!entry || !editContent.trim()) return;
    
    setIsSaving(true);
    try {
      await updateEntry(entry.id, {
        content: editContent.trim(),
        categories: editCategories.length > 0 ? editCategories : ['Other'],
        scripture: editScripture.trim() ? { reference: editScripture.trim(), book: '', chapter: 0, verse: 0 } : undefined,
      });
      
      toast({
        title: "Entry updated ✨",
        description: "Your gratitude has been saved.",
      });
      setIsEditing(false);
    } catch {
      toast({
        title: "Couldn't save changes",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    cancelEditing();
    onOpenChange(false);
  };

  const handleDownloadAudio = async () => {
    if (!entry?.audioUrl) return;
    setAudioActionPending(true);
    try {
      const response = await fetch(entry.audioUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch audio');
      }
      const blob = await response.blob();
      const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('mpeg') ? 'mp3' : 'webm';
      await saveBlobFile(blob, `voice-memo-${entry.date}.${ext}`, {
        title: 'Voice Memo',
        dialogTitle: 'Save or share voice memo',
        mimeType: blob.type,
        preferShare: platform.isNative,
      });
      toast({
        title: platform.isNative ? 'Voice memo saved to device documents' : 'Voice memo ready',
      });
    } catch {
      toast({
        title: 'Unable to download audio',
        description: 'Try again in a moment.',
        variant: 'destructive',
      });
    } finally {
      setAudioActionPending(false);
    }
  };

  const handleShareAudio = async () => {
    if (!entry?.audioUrl) return;
    setAudioActionPending(true);
    try {
      if (platform.isNative && platform.isPluginAvailable('Filesystem')) {
        try {
          const response = await fetch(entry.audioUrl);
          if (response.ok) {
            const blob = await response.blob();
            const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('mpeg') ? 'mp3' : 'webm';
            const base64 = await toBase64(blob);
            const { Filesystem, Directory } = await import('@capacitor/filesystem');
            const safeName = `voice-memo-${entry.date}.${ext}`.replace(/[^a-zA-Z0-9._-]/g, '-');
            const writeResult = await Filesystem.writeFile({
              path: `share-temp/${Date.now()}-${safeName}`,
              data: base64,
              directory: Directory.Cache,
              recursive: true,
            });

            const sharedWithFile = await share({
              title: 'Voice Memo',
              text: `Voice memo from ${format(parseISO(entry.date), 'MMMM d, yyyy')}`,
              files: [writeResult.uri],
              dialogTitle: 'Share voice memo',
            });

            if (sharedWithFile) {
              return;
            }
          }
        } catch {
          // Fall through to URL/text share fallback.
        }
      }

      let shared = false;
      try {
        const response = await fetch(entry.audioUrl);
        if (response.ok) {
          const blob = await response.blob();
          const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('mpeg') ? 'mp3' : 'webm';
          const file = new File([blob], `voice-memo-${entry.date}.${ext}`, { type: blob.type || 'audio/webm' });
          shared = await share({
            title: 'Voice Memo',
            text: `Voice memo from ${format(parseISO(entry.date), 'MMMM d, yyyy')}`,
            url: entry.audioUrl,
            webFiles: [file],
            dialogTitle: 'Share voice memo',
          });
        }
      } catch {
        // Fall back to URL-only sharing below.
      }

      if (!shared) {
        await share({
          title: 'Voice Memo',
          text: `Voice memo from ${format(parseISO(entry.date), 'MMMM d, yyyy')}`,
          url: entry.audioUrl,
          dialogTitle: 'Share voice memo',
        });
      }
    } finally {
      setAudioActionPending(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!entry?.photo) return;
    setImageActionPending(true);
    try {
      const response = await fetch(entry.photo);
      if (!response.ok) {
        throw new Error('Failed to fetch image');
      }
      const blob = await response.blob();
      const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
      await saveBlobFile(blob, `entry-image-${entry.date}.${ext}`, {
        title: 'Entry Image',
        dialogTitle: 'Save or share entry image',
        mimeType: blob.type,
        preferShare: platform.isNative,
      });
      toast({
        title: platform.isNative ? 'Image saved to device documents' : 'Image ready',
      });
    } catch {
      toast({
        title: 'Unable to download image',
        description: 'Try again in a moment.',
        variant: 'destructive',
      });
    } finally {
      setImageActionPending(false);
    }
  };

  if (!entry) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        {/* Header with gradient */}
        <div className="bg-gradient-to-br from-accent/10 via-accent/5 to-transparent p-6 pb-4 border-b border-border/30">
          <DialogHeader className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-accent">
                <BookOpen className="w-5 h-5" />
                <span className="text-sm font-medium">Gratitude Entry</span>
              </div>
              {entry.isPrayerRequest && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs">
                  <HandHeart className="w-3 h-3" />
                  Prayer
                </div>
              )}
            </div>
            <DialogTitle className="font-display text-xl">
              {format(parseISO(entry.date), 'EEEE, MMMM d, yyyy')}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4" />
              {format(new Date(entry.timestamp), 'h:mm a')}
            </DialogDescription>
          </DialogHeader>
        </div>
        
        <ScrollArea className="max-h-[50vh] px-6 py-4">
          <div className="space-y-5">
            {/* Content */}
            {isEditing ? (
              <div className="space-y-4">
                <Textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="min-h-[120px] resize-none"
                  placeholder="What are you grateful for?"
                />
                <CategorySelector
                  selected={editCategories}
                  onChange={setEditCategories}
                />
                <ScriptureInput
                  value={editScripture}
                  onChange={setEditScripture}
                  preferredVersion={preferredVersion}
                />
              </div>
            ) : (
              <>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap text-base">
                  {entry.content}
                </p>
                
                {/* Categories */}
                {entry.categories.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-4 h-4 text-muted-foreground" />
                    {entry.categories.map((cat) => (
                      <span
                        key={cat}
                        className={cn("text-xs px-2.5 py-1 rounded-full font-medium", CATEGORY_COLORS[cat])}
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
                
                {/* Scripture */}
                {entry.scripture && (
                  <div className="p-4 rounded-xl bg-accent/10 border border-accent/20">
                    <p className="text-sm font-medium text-accent flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      {entry.scripture.reference}
                    </p>
                  </div>
                )}

                {/* Photo */}
                {entry.photo && (
                  <div className="rounded-xl overflow-hidden border border-border/30 space-y-2 p-2">
                    <button
                      type="button"
                      onClick={() => setImagePreviewOpen(true)}
                      className="w-full rounded-lg overflow-hidden border border-border/40 group"
                    >
                      <img 
                        src={entry.photo} 
                        alt="Entry photo" 
                        className="w-full h-auto max-h-64 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                    </button>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setImagePreviewOpen(true)}
                        className="gap-1.5"
                      >
                        <ZoomIn className="w-4 h-4" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadImage}
                        disabled={imageActionPending}
                        className="gap-1.5"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </Button>
                    </div>
                  </div>
                )}

                {entry.audioUrl && (
                  <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-accent">
                      <Volume2 className="w-4 h-4" />
                      Voice memo
                    </div>
                    <audio controls preload="metadata" className="w-full" src={entry.audioUrl} />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadAudio}
                        disabled={audioActionPending}
                        className="gap-1.5"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleShareAudio}
                        disabled={audioActionPending}
                        className="gap-1.5"
                      >
                        <Share2 className="w-4 h-4" />
                        Share Audio
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>

        {/* Footer actions */}
        <DialogFooter className="px-6 py-4 border-t border-border/30 bg-muted/20">
          {isEditing ? (
            <div className="flex w-full gap-2">
              <Button variant="ghost" onClick={cancelEditing} disabled={isSaving} className="flex-1 gap-2">
                <X className="w-4 h-4" />
                Cancel
              </Button>
              <Button onClick={saveChanges} disabled={!editContent.trim() || isSaving} className="flex-1 gap-2">
                {isSaving ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Save
              </Button>
            </div>
          ) : (
            <div className="flex w-full items-center justify-between gap-2">
              {!readOnly && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                  onClick={() => onDelete?.(entry)}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              )}
              {readOnly && <div />}
              <div className="flex gap-2">
                {extraActions}
                {entry.photo && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadImage}
                    disabled={imageActionPending}
                    className="gap-1"
                  >
                    <Download className="w-4 h-4" />
                    Download Image
                  </Button>
                )}
                {!readOnly && (
                  <Button variant="outline" size="sm" onClick={startEditing} className="gap-1">
                    <Pencil className="w-4 h-4" />
                    Edit
                  </Button>
                )}
                <ShareEntryCard entry={entry} trigger={
                  <Button variant="default" size="sm" className="gap-1">
                    <Share2 className="w-4 h-4" />
                    Share
                  </Button>
                } />
              </div>
            </div>
          )}
        </DialogFooter>
      </DialogContent>

      {entry.photo && (
        <Dialog open={imagePreviewOpen} onOpenChange={setImagePreviewOpen}>
          <DialogContent className="max-w-3xl p-3">
            <div className="rounded-lg overflow-hidden border border-border/40">
              <img src={entry.photo} alt="Entry attachment" className="w-full h-auto max-h-[75vh] object-contain bg-black/5" />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadImage} disabled={imageActionPending} className="gap-1.5">
                <Download className="w-4 h-4" />
                Download Image
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}
