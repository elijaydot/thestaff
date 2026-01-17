import { useState, useEffect } from "react";
import { Share2, Users, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useGroups, Group } from "@/hooks/useGroups";
import { useShareEntry, SharedEntry } from "@/hooks/useShareEntry";
import { cn } from "@/lib/utils";

interface ShareEntryDialogProps {
  entryId: string;
  trigger?: React.ReactNode;
}

export function ShareEntryDialog({ entryId, trigger }: ShareEntryDialogProps) {
  const { groups, loading: groupsLoading } = useGroups();
  const { shareWithGroup, unshareFromGroup, getSharedGroups, sharing } = useShareEntry();
  
  const [open, setOpen] = useState(false);
  const [sharedGroups, setSharedGroups] = useState<SharedEntry[]>([]);
  const [loadingShared, setLoadingShared] = useState(false);

  // Fetch which groups this entry is already shared with
  useEffect(() => {
    if (open && entryId) {
      setLoadingShared(true);
      getSharedGroups(entryId).then((groups) => {
        setSharedGroups(groups);
        setLoadingShared(false);
      });
    }
  }, [open, entryId, getSharedGroups]);

  const isSharedWith = (groupId: string) => {
    return sharedGroups.some(sg => sg.group_id === groupId);
  };

  const handleToggleShare = async (group: Group) => {
    if (isSharedWith(group.id)) {
      const success = await unshareFromGroup(entryId, group.id);
      if (success) {
        setSharedGroups(prev => prev.filter(sg => sg.group_id !== group.id));
      }
    } else {
      const success = await shareWithGroup(entryId, group.id, group.name);
      if (success) {
        setSharedGroups(prev => [...prev, {
          id: `temp-${Date.now()}`,
          entry_id: entryId,
          group_id: group.id,
          shared_at: new Date().toISOString(),
          group_name: group.name,
        }]);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="gap-1">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share with Family</DialogTitle>
          <DialogDescription>
            Choose which groups to share this gratitude with.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-2 max-h-64 overflow-y-auto py-4">
          {groupsLoading || loadingShared ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading groups...
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No groups yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Create or join a family group first.
              </p>
            </div>
          ) : (
            groups.map((group) => {
              const shared = isSharedWith(group.id);
              
              return (
                <button
                  key={group.id}
                  onClick={() => handleToggleShare(group)}
                  disabled={sharing}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-lg border transition-all",
                    shared
                      ? "border-accent bg-accent/10"
                      : "border-border/30 hover:border-accent/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center",
                      shared ? "bg-accent text-accent-foreground" : "bg-muted"
                    )}>
                      {shared ? <Check className="w-4 h-4" /> : <Users className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    <div className="text-left">
                      <p className="font-medium">{group.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  
                  {shared && (
                    <X className="w-4 h-4 text-muted-foreground hover:text-destructive transition-colors" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
