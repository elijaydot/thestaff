import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { GratitudeChallenge } from '@/data/challenges';
import { Users, Globe, Lock } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  challenge: GratitudeChallenge;
  onCreate: (data: { challengeId: string; name: string; description?: string; isPublic?: boolean }) => Promise<any>;
}

export function CreateRoomDialog({ open, onOpenChange, challenge, onCreate }: Props) {
  const [name, setName] = useState(`${challenge.title} Group`);
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    const result = await onCreate({
      challengeId: challenge.id,
      name: name.trim(),
      description: description.trim() || undefined,
      isPublic,
    });
    setCreating(false);
    if (result) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-accent" />
            Start Group Challenge
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/10 border border-accent/20">
            <span className="text-2xl">{challenge.icon}</span>
            <div>
              <p className="font-medium text-sm">{challenge.title}</p>
              <p className="text-xs text-muted-foreground">{challenge.duration}-day challenge</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="room-name">Group Name</Label>
            <Input
              id="room-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., My Church Group"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="room-desc">Description (optional)</Label>
            <Textarea
              id="room-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this group about?"
              rows={2}
              maxLength={300}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div className="flex items-center gap-2">
              {isPublic ? <Globe className="w-4 h-4 text-accent" /> : <Lock className="w-4 h-4 text-muted-foreground" />}
              <div>
                <p className="text-sm font-medium">{isPublic ? 'Public' : 'Private'}</p>
                <p className="text-xs text-muted-foreground">
                  {isPublic ? 'Anyone can discover and join' : 'Invite only — share the code'}
                </p>
              </div>
            </div>
            <Switch checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleCreate} disabled={creating || !name.trim()}>
            {creating ? 'Creating...' : 'Create & Start'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
