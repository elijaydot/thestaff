import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Users, Plus, Copy, LogOut, Trash2, UserPlus, ChevronRight, Crown, Trophy } from "lucide-react";
import { useGroups, Group, GroupMember } from "@/hooks/useGroups";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { GroupLeaderboard } from "@/components/family/GroupLeaderboard";

export default function FamilyPage() {
  const { groups, loading, createGroup, joinGroup, leaveGroup, deleteGroup, getGroupMembers } = useGroups();
  const { toast } = useToast();
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    
    const result = await createGroup(newGroupName.trim(), newGroupDescription.trim() || undefined);
    if (result) {
      setShowCreateDialog(false);
      setNewGroupName("");
      setNewGroupDescription("");
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) return;
    
    const success = await joinGroup(inviteCode.trim());
    if (success) {
      setShowJoinDialog(false);
      setInviteCode("");
    }
  };

  const handleViewMembers = async (group: Group) => {
    setSelectedGroup(group);
    const memberList = await getGroupMembers(group.id);
    setMembers(memberList);
    setShowMembersDialog(true);
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: "Invite code copied to clipboard.",
    });
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-gradient-to-b from-accent/5 to-transparent px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <Users className="w-8 h-8 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            <span className="gold-text">Family</span> & Groups
          </h1>
          <p className="text-muted-foreground">
            Share your gratitude journey with loved ones
          </p>
        </div>
      </header>
      
      <div className="max-w-4xl mx-auto px-4 pb-8 space-y-6">
        {/* Action Buttons */}
        <div className="flex gap-3">
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="flex-1 gap-2">
                <Plus className="w-4 h-4" />
                Create Group
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create a Family Group</DialogTitle>
                <DialogDescription>
                  Create a group to share gratitudes with your family or friends.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="groupName">Group Name</Label>
                  <Input
                    id="groupName"
                    placeholder="e.g., The Smith Family"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="groupDescription">Description (optional)</Label>
                  <Input
                    id="groupDescription"
                    placeholder="A brief description..."
                    value={newGroupDescription}
                    onChange={(e) => setNewGroupDescription(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateGroup} disabled={!newGroupName.trim()}>
                  Create Group
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex-1 gap-2">
                <UserPlus className="w-4 h-4" />
                Join Group
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Join a Group</DialogTitle>
                <DialogDescription>
                  Enter the invite code shared by the group owner.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="inviteCode">Invite Code</Label>
                  <Input
                    id="inviteCode"
                    placeholder="e.g., abc12345"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowJoinDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleJoinGroup} disabled={!inviteCode.trim()}>
                  Join Group
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        
        {/* Groups List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-pulse text-accent">Loading groups...</div>
          </div>
        ) : groups.length === 0 ? (
          <div className="text-center py-16 parchment-bg rounded-xl border border-border/30">
            <Users className="w-12 h-12 text-accent/50 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg mb-2">
              No groups yet
            </p>
            <p className="text-sm text-muted-foreground">
              Create a group or join one with an invite code
            </p>
          </div>
        ) : (
          <Tabs defaultValue="groups" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="groups" className="gap-2">
                <Users className="w-4 h-4" />
                Groups
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="gap-2">
                <Trophy className="w-4 h-4" />
                Leaderboard
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="groups" className="mt-4 space-y-3">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="parchment-bg rounded-xl border border-border/30 p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-semibold text-lg">{group.name}</h3>
                        {group.isOwner && (
                          <Crown className="w-4 h-4 text-accent" />
                        )}
                      </div>
                      {group.description && (
                        <p className="text-sm text-muted-foreground mt-1">{group.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewMembers(group)}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {/* Invite Code (Owner only) */}
                  {group.isOwner && (
                    <div className="mt-4 pt-4 border-t border-border/30">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-muted/30 rounded-lg px-3 py-2 font-mono text-sm">
                          {group.invite_code}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyInviteCode(group.invite_code)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Share this code with family to let them join
                      </p>
                    </div>
                  )}
                  
                  {/* Actions */}
                  <div className="mt-4 pt-4 border-t border-border/30 flex gap-2">
                    {group.isOwner ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="gap-1"
                        onClick={() => deleteGroup(group.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete Group
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => leaveGroup(group.id)}
                      >
                        <LogOut className="w-3 h-3" />
                        Leave Group
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </TabsContent>
            
            <TabsContent value="leaderboard" className="mt-4 space-y-4">
              {groups.map((group) => (
                <GroupLeaderboard 
                  key={group.id}
                  groupId={group.id}
                  groupName={group.name}
                />
              ))}
            </TabsContent>
          </Tabs>
        )}
        
        {/* Scripture */}
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground italic">
            "How good and pleasant it is when God's people live together in unity!"
            <br />
            — Psalm 133:1
          </p>
        </div>
      </div>
      
      {/* Members Dialog */}
      <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedGroup?.name} Members</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                    {member.role === 'owner' ? (
                      <Crown className="w-4 h-4 text-accent" />
                    ) : (
                      <Users className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{member.display_name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Joined {format(parseISO(member.joined_at), 'MMM d, yyyy')}
                </p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
