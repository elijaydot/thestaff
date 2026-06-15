import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Crown, Copy, Share2, LogOut, Trash2, Trophy, Globe, Lock } from 'lucide-react';
import { GRATITUDE_CHALLENGES, GratitudeChallenge } from '@/data/challenges';
import { ChallengeRoom, RoomLeaderboardEntry } from '@/hooks/useChallengeRooms';
import { useWebShare } from '@/hooks/useWebShare';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface Props {
  room: ChallengeRoom;
  challenge?: GratitudeChallenge;
  onJoin?: () => void;
  onLeave?: () => void;
  onDelete?: () => void;
  getLeaderboard?: (roomId: string) => Promise<RoomLeaderboardEntry[]>;
}

export function RoomCard({ room, challenge: challengeFromProps, onJoin, onLeave, onDelete, getLeaderboard }: Props) {
  const challenge = challengeFromProps ?? GRATITUDE_CHALLENGES.find(c => c.id === room.challengeId);
  const { share } = useWebShare();
  const { toast } = useToast();
  const [leaderboard, setLeaderboard] = useState<RoomLeaderboardEntry[] | null>(null);
  const [loadingLb, setLoadingLb] = useState(false);
  const [showLb, setShowLb] = useState(false);

  const inviteLink = `${window.location.origin}/challenges?join=${room.inviteCode}`;

  const handleCopyCode = async () => {
    if (room.inviteCode) {
      await navigator.clipboard.writeText(room.inviteCode);
      toast({ title: 'Invite code copied!' });
    }
  };

  const handleShare = async () => {
    await share({
      title: `Join "${room.name}" on The Staff`,
      text: `I'm doing the "${challenge?.title || room.name}" gratitude challenge! Join me with code: ${room.inviteCode}`,
      url: inviteLink,
    });
  };

  const handleToggleLeaderboard = async () => {
    if (showLb) {
      setShowLb(false);
      return;
    }
    if (!getLeaderboard) return;
    setLoadingLb(true);
    const data = await getLeaderboard(room.id);
    setLeaderboard(data);
    setLoadingLb(false);
    setShowLb(true);
  };

  if (!challenge) {
    return (
      <Card>
        <CardContent className="p-4">
          <p className="text-sm font-medium">{room.name}</p>
          <p className="text-xs text-muted-foreground">Challenge metadata is unavailable.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      "transition-all",
      room.isMember && "border-accent/30 ring-1 ring-accent/10"
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl flex-shrink-0">{challenge.icon}</span>
            <div className="min-w-0">
              <CardTitle className="text-base truncate">{room.name}</CardTitle>
              <p className="text-xs text-muted-foreground">{challenge.title} · {challenge.duration} days</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {room.isPublic ? (
              <Badge variant="outline" className="text-[10px] gap-1"><Globe className="w-3 h-3" /> Public</Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] gap-1"><Lock className="w-3 h-3" /> Private</Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {room.description && (
          <p className="text-sm text-muted-foreground">{room.description}</p>
        )}

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {room.memberCount} member{room.memberCount !== 1 ? 's' : ''}
          </span>
          {room.ownerName && (
            <span className="flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-accent" /> {room.ownerName}
            </span>
          )}
        </div>

        {/* Actions for members */}
        {room.isMember && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 gap-1.5 text-xs" onClick={handleCopyCode}>
                <Copy className="w-3.5 h-3.5" /> Copy Code
              </Button>
              <Button variant="outline" size="sm" className="flex-1 gap-1.5 text-xs" onClick={handleShare}>
                <Share2 className="w-3.5 h-3.5" /> Invite
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={handleToggleLeaderboard}>
                <Trophy className="w-3.5 h-3.5" />
              </Button>
            </div>

            {/* Leaderboard */}
            {showLb && leaderboard && (
              <div className="rounded-lg border bg-card/50 p-3 space-y-2">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-accent" /> Leaderboard
                </p>
                {leaderboard.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No progress yet</p>
                ) : leaderboard.map((entry, i) => (
                  <div key={entry.userId} className="flex items-center gap-2 text-xs">
                    <span className="w-5 text-center font-bold text-muted-foreground">
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                    </span>
                    <Avatar className="w-5 h-5">
                      <AvatarFallback className="text-[8px]">
                        {(entry.displayName || '?')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex-1 truncate">{entry.displayName || 'User'}</span>
                    <span className="font-medium">
                      {entry.completedDays}/{challenge.duration}
                      {entry.isCompleted && ' ✅'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Leave / Delete */}
            <div className="flex gap-2">
              {!room.isOwner && onLeave && (
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1" onClick={onLeave}>
                  <LogOut className="w-3 h-3" /> Leave
                </Button>
              )}
              {room.isOwner && onDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-xs text-destructive gap-1">
                      <Trash2 className="w-3 h-3" /> Delete Group
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this group challenge?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove the group for all members. Individual progress is preserved.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={onDelete}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
        )}

        {/* Join button for non-members */}
        {!room.isMember && onJoin && (
          <Button size="sm" className="w-full gap-2" onClick={onJoin}>
            <Users className="w-4 h-4" /> Join Challenge
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
