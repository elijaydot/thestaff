import { useCallback, useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { useParams, useSearchParams } from "react-router-dom";
import { Users, Plus, Copy, LogOut, Trash2, UserPlus, ChevronRight, Crown, Trophy, Settings, MoreVertical, ShieldCheck, QrCode, CheckCircle2, XCircle } from "lucide-react";
import { useGroups, Group, GroupMember, GroupJoinRequest } from "@/hooks/useGroups";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { GroupLeaderboard } from "@/components/family/GroupLeaderboard";
import { useAuth } from "@/contexts/AuthContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { QRCodeCanvas } from "qrcode.react";
import { saveBlobFile } from "@/lib/fileSave";

const publicInviteBaseUrl = (import.meta.env.VITE_PUBLIC_APP_URL || "https://online.thestaffjournal.app").replace(/\/+$/, "");

function hasColumns<T extends object>(obj: T | null | undefined, columns: string[]) {
  if (!obj) return false;
  return columns.every((c) => Object.prototype.hasOwnProperty.call(obj, c));
}

export default function FamilyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { token: joinTokenFromPath } = useParams();
  const { user } = useAuth();
  const {
    groups,
    loading,
    createGroup,
    updateGroup,
    joinGroup,
    leaveGroup,
    deleteGroup,
    getGroupMembers,
    removeMember,
    updateMemberRole,
    requestToJoinByToken,
    getGroupPreviewByInviteToken,
    fetchPendingJoinRequests,
    reviewJoinRequest,
  } = useGroups();
  const { toast } = useToast();
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [pendingRequests, setPendingRequests] = useState<GroupJoinRequest[]>([]);
  
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [editGroupName, setEditGroupName] = useState("");
  const [editGroupDescription, setEditGroupDescription] = useState("");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [groupFocus, setGroupFocus] = useState("");
  const [canApproveRequests, setCanApproveRequests] = useState(false);
  const [processedJoinToken, setProcessedJoinToken] = useState<string | null>(null);
  const [showInviteUnavailableNote, setShowInviteUnavailableNote] = useState(false);
  const [joinTokenCandidate, setJoinTokenCandidate] = useState<string | null>(null);
  const [joinPreviewLoading, setJoinPreviewLoading] = useState(false);
  const [joiningByLink, setJoiningByLink] = useState(false);
  const [showJoinInviteDialog, setShowJoinInviteDialog] = useState(false);
  const [joinPreview, setJoinPreview] = useState<{
    id: string;
    name: string;
    description: string | null;
    ownerName: string | null;
  } | null>(null);

  const clearJoinIntent = useCallback((clearUrl = true) => {
    if (clearUrl) {
      const next = new URLSearchParams(searchParams);
      next.delete('join');
      setSearchParams(next, { replace: true });
    }

    setJoinTokenCandidate(null);
    setJoinPreview(null);
    setJoinPreviewLoading(false);
    setJoiningByLink(false);
    setShowJoinInviteDialog(false);
    setProcessedJoinToken(null);
  }, [searchParams, setSearchParams]);

  const processDeepLinkJoin = useCallback(async (token: string) => {
    const result = await requestToJoinByToken(token);
    if (result.ok) {
      const next = new URLSearchParams(searchParams);
      next.delete('join');
      setSearchParams(next, { replace: true });
    }

    return result;
  }, [requestToJoinByToken, searchParams, setSearchParams]);

  const stageJoinToken = useCallback(async (token: string) => {
    const normalized = token.trim();
    if (!normalized) return;

    setJoinTokenCandidate(normalized);
    setShowJoinInviteDialog(true);
    setJoinPreviewLoading(true);
    const preview = await getGroupPreviewByInviteToken(normalized);
    setJoinPreview(preview);
    setJoinPreviewLoading(false);
  }, [getGroupPreviewByInviteToken]);

  useEffect(() => {
    if (joinTokenFromPath) {
      if (processedJoinToken === joinTokenFromPath) return;
      setProcessedJoinToken(joinTokenFromPath);
      stageJoinToken(joinTokenFromPath);
      return;
    }

    const token = searchParams.get('join');
    if (token) {
      if (processedJoinToken === token) return;
      setProcessedJoinToken(token);
      stageJoinToken(token);
    }
  }, [joinTokenFromPath, processedJoinToken, searchParams, stageJoinToken]);

  const submitJoinFromLink = useCallback(async () => {
    if (!joinTokenCandidate || joiningByLink) return;

    setJoiningByLink(true);
    const result = await processDeepLinkJoin(joinTokenCandidate);
    setJoiningByLink(false);

    if (result.ok) {
      clearJoinIntent(false);
      return;
    }
  }, [clearJoinIntent, joinTokenCandidate, joiningByLink, processDeepLinkJoin]);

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
    const currentMembership = memberList.find((m) => m.user_id === user?.id);
    const canApprove = Boolean(
      currentMembership && (currentMembership.role === 'owner' || currentMembership.role === 'moderator' || currentMembership.can_approve_members)
    );
    setCanApproveRequests(canApprove);
    if (canApprove) {
      const requests = await fetchPendingJoinRequests(group.id);
      setPendingRequests(requests);
    } else {
      setPendingRequests([]);
    }
    setShowMembersDialog(true);
  };

  const openEditGroup = (group: Group) => {
    setSelectedGroup(group);
    setEditGroupName(group.name || '');
    setEditGroupDescription(group.description || '');
    setApprovalRequired(Boolean(group.settings?.approvalRequired));
    setGroupFocus((group.settings?.focus as string) || '');
    setShowEditDialog(true);
  };

  const handleSaveGroup = async () => {
    if (!selectedGroup || !editGroupName.trim()) return;
    const success = await updateGroup(selectedGroup.id, {
      name: editGroupName.trim(),
      description: editGroupDescription.trim(),
      settings: {
        ...(selectedGroup.settings || {}),
        approvalRequired,
        focus: groupFocus.trim() || null,
      },
    });
    if (success) {
      setShowEditDialog(false);
    }
  };

  const ownerId = useMemo(() => selectedGroup?.owner_id, [selectedGroup]);

  const handleRemoveMember = async (member: GroupMember) => {
    if (!selectedGroup) return;
    const success = await removeMember(selectedGroup.id, member.user_id);
    if (!success) return;
    const refreshed = await getGroupMembers(selectedGroup.id);
    setMembers(refreshed);
  };

  const handlePromoteMember = async (member: GroupMember) => {
    if (!selectedGroup) return;
    const success = await updateMemberRole(selectedGroup.id, member.user_id, 'moderator');
    if (!success) return;
    const refreshed = await getGroupMembers(selectedGroup.id);
    setMembers(refreshed);
  };

  const handleDemoteMember = async (member: GroupMember) => {
    if (!selectedGroup) return;
    const success = await updateMemberRole(selectedGroup.id, member.user_id, 'member');
    if (!success) return;
    const refreshed = await getGroupMembers(selectedGroup.id);
    setMembers(refreshed);
  };

  const reviewRequest = async (request: GroupJoinRequest, action: 'APPROVE' | 'DECLINE') => {
    const ok = await reviewJoinRequest(request.id, action);
    if (!ok || !selectedGroup) return;
    const requests = await fetchPendingJoinRequests(selectedGroup.id);
    setPendingRequests(requests);
    const refreshed = await getGroupMembers(selectedGroup.id);
    setMembers(refreshed);
  };

  const getInviteLink = (group: Group) => {
    if (group.group_invite_token) {
      return `${publicInviteBaseUrl}/join/${group.group_invite_token}`;
    }
    return group.group_metadata?.invite_link || "";
  };

  useEffect(() => {
    if (groups.length === 0) return;
    const sample = groups[0] as any;
    const hasInviteColumns = hasColumns(sample, ['group_invite_token', 'group_metadata']);
    setShowInviteUnavailableNote(!hasInviteColumns || groups.every((g) => !getInviteLink(g)));
  }, [groups]);

  const copyInviteLink = async (group: Group) => {
    const link = getInviteLink(group);
    if (!link) return;
    await navigator.clipboard.writeText(link);
    toast({ title: 'Copied!', description: 'Invite link copied.' });
  };

  const downloadQr = async (group: Group) => {
    const invite = getInviteLink(group);
    if (!invite) return;

    const canvas = document.getElementById(`group-qr-${group.id}`) as HTMLCanvasElement | null;
    if (!canvas) {
      toast({
        title: "QR unavailable",
        description: "Could not generate QR image right now. Please try again.",
        variant: "destructive",
      });
      return;
    }

    const fileName = `${group.name.replace(/\s+/g, '-').toLowerCase()}-invite-qr.png`;
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/png");
    });

    if (!blob) {
      toast({
        title: "QR unavailable",
        description: "Could not create QR image data.",
        variant: "destructive",
      });
      return;
    }

    try {
      await saveBlobFile(blob, fileName, {
        title: "Family Invite QR",
        dialogTitle: "Save or share invite QR",
        mimeType: "image/png",
      });
      toast({
        title: "QR ready",
        description: "Invite QR prepared for download or sharing.",
      });
    } catch (error: any) {
      toast({
        title: "Download failed",
        description: error?.message || "Could not save the QR image.",
        variant: "destructive",
      });
    }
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
        <Dialog
          open={showJoinInviteDialog && Boolean(joinTokenCandidate)}
          onOpenChange={(open) => {
            if (joiningByLink) return;
            if (!open) {
              clearJoinIntent();
              return;
            }
            setShowJoinInviteDialog(true);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Join Family Group</DialogTitle>
              <DialogDescription>
                Review the group details, then choose to request access or cancel.
              </DialogDescription>
            </DialogHeader>

            {joinPreviewLoading ? (
              <p className="text-sm text-muted-foreground">Loading group details...</p>
            ) : joinPreview ? (
              <div className="space-y-1.5">
                <p className="text-sm"><span className="text-muted-foreground">Group:</span> <span className="font-medium">{joinPreview.name}</span></p>
                <p className="text-sm"><span className="text-muted-foreground">Created by:</span> <span className="font-medium">{joinPreview.ownerName || 'Group owner'}</span></p>
                {joinPreview.description && (
                  <p className="text-sm"><span className="text-muted-foreground">Description:</span> {joinPreview.description}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Group details unavailable. You can still continue with your join request.</p>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => clearJoinIntent()} disabled={joiningByLink}>
                Cancel
              </Button>
              <Button onClick={submitJoinFromLink} disabled={joiningByLink}>
                {joiningByLink ? 'Sending request...' : 'Request to Join Group'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
          <>
            {showInviteUnavailableNote && (
              <div className="rounded-lg border border-amber-300/40 bg-amber-50/70 text-amber-900 px-3 py-2 text-xs">
                Invite QR and deep-link fields are unavailable for this environment. Apply the latest Family/Groups migration to enable QR invites.
              </div>
            )}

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
                        {typeof group.memberCount === 'number'
                          ? `${group.memberCount} member${group.memberCount !== 1 ? 's' : ''}`
                          : 'Member count unavailable in this environment'}
                      </p>
                      {group.memberList && group.memberList.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {group.memberList.slice(0, 5).map((member) => (
                            <span
                              key={member.id}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-muted/50 text-muted-foreground"
                            >
                              {member.display_name}
                            </span>
                          ))}
                          {group.memberList.length > 5 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/50 text-muted-foreground">
                              +{group.memberList.length - 5} more
                            </span>
                          )}
                        </div>
                      )}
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

                    {group.isOwner && (
                      <div className="mt-4 pt-4 border-t border-border/30 space-y-3">
                        <div className="flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-accent" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Invite</p>
                        </div>
                        <div className="flex gap-3 items-start">
                          {getInviteLink(group) && (
                            <div className="rounded-md border border-border/40 p-1 bg-white">
                              <QRCodeCanvas
                                id={`group-qr-${group.id}`}
                                value={getInviteLink(group)}
                                size={80}
                                includeMargin
                              />
                            </div>
                          )}
                          <div className="flex-1 space-y-2">
                            <div className="text-xs text-muted-foreground break-all rounded-md bg-muted/30 px-2 py-1.5">
                              {getInviteLink(group)}
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => copyInviteLink(group)}>Copy Link</Button>
                              <Button variant="outline" size="sm" onClick={() => downloadQr(group)}>Download QR</Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  
                  {/* Actions */}
                  <div className="mt-4 pt-4 border-t border-border/30 flex gap-2">
                    {group.isOwner ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => openEditGroup(group)}
                        >
                          <Settings className="w-3 h-3" />
                          Edit Group
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="gap-1"
                          onClick={() => deleteGroup(group.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete Group
                        </Button>
                      </>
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
          </>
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
            {members.length === 0 && (
              <div className="p-3 rounded-lg bg-muted/20 border border-border/40">
                <p className="text-sm text-muted-foreground">No visible members yet in this environment.</p>
                <p className="text-xs text-muted-foreground mt-1">
                  If you expected members here, apply the latest Family/Groups migration and confirm group member RLS policies.
                </p>
              </div>
            )}

            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
              >
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                      {member.role === 'owner' ? (
                        <Crown className="w-4 h-4 text-accent" />
                      ) : member.role === 'moderator' ? (
                        <ShieldCheck className="w-4 h-4 text-accent" />
                      ) : (
                        <Users className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{member.display_name}</p>
                        {member.role === 'owner' && <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/10 text-accent">Admin</span>}
                        {member.role === 'moderator' && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600">Moderator</span>}
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Joined {format(parseISO(member.joined_at), 'MMM d, yyyy')}
                  </p>
                  {selectedGroup?.isOwner && member.user_id !== ownerId && (
                  <div className="ml-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {member.role !== 'moderator' ? (
                          <DropdownMenuItem onClick={() => handlePromoteMember(member)}>
                            Promote to Moderator
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => handleDemoteMember(member)}>
                            Demote to Member
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleRemoveMember(member)} className="text-destructive">
                          Remove Member
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            ))}

            {canApproveRequests && (
              <div className="pt-3 mt-2 border-t border-border/40">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">Pending Requests</p>
                {pendingRequests.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No pending requests.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingRequests.map((request) => (
                      <div key={request.id} className="rounded-md border border-border/40 p-2.5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">{request.requester_name || 'Unknown User'}</p>
                            <p className="text-[11px] text-muted-foreground">{format(new Date(request.created_at), 'MMM d, yyyy h:mm a')}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" className="h-7" onClick={() => reviewRequest(request, 'APPROVE')}>
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" className="h-7" onClick={() => reviewRequest(request, 'DECLINE')}>
                              <XCircle className="w-3.5 h-3.5 mr-1" /> Decline
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Group Dialog (Owner only) */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Group</DialogTitle>
            <DialogDescription>
              Update your group name and settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="editGroupName">Group Name</Label>
              <Input
                id="editGroupName"
                value={editGroupName}
                onChange={(e) => setEditGroupName(e.target.value)}
                placeholder="Group Name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editGroupDescription">Group Description</Label>
              <Input
                id="editGroupDescription"
                value={editGroupDescription}
                onChange={(e) => setEditGroupDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
            <div className="space-y-3 rounded-lg border border-border/40 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="approvalRequired">Join approval required</Label>
                  <p className="text-xs text-muted-foreground">Owners approve new member requests.</p>
                </div>
                <Switch
                  id="approvalRequired"
                  checked={approvalRequired}
                  onCheckedChange={setApprovalRequired}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="groupFocus">Group Focus</Label>
                <Input
                  id="groupFocus"
                  value={groupFocus}
                  onChange={(e) => setGroupFocus(e.target.value)}
                  placeholder="e.g., Family prayer and gratitude"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveGroup} disabled={!editGroupName.trim()}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
