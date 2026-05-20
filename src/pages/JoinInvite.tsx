import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type GroupPreview = {
  id: string;
  name: string;
  description: string | null;
  ownerName: string | null;
};

type RpcJoinResult = {
  ok: boolean;
  code: string;
  message: string;
  group_id?: string;
  request_id?: string;
};

export default function JoinInvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [preview, setPreview] = useState<GroupPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);

  const safeToken = (token || "").trim();
  const returnToJoinPath = `/join/${encodeURIComponent(safeToken)}`;

  useEffect(() => {
    if (!safeToken) return;

    let cancelled = false;
    const fetchPreview = async () => {
      setPreviewLoading(true);
      const { data: group, error } = await supabase
        .from('groups')
        .select('id, name, description, owner_id')
        .eq('group_invite_token', safeToken)
        .single();

      if (cancelled) return;

      if (error || !group) {
        setPreview(null);
        setPreviewLoading(false);
        return;
      }

      let ownerName: string | null = null;
      const { data: ownerProfile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', (group as any).owner_id)
        .maybeSingle();

      if (!cancelled) {
        ownerName = ownerProfile?.display_name || null;
        setPreview({
          id: (group as any).id,
          name: (group as any).name,
          description: (group as any).description || null,
          ownerName,
        });
        setPreviewLoading(false);
      }
    };

    fetchPreview();
    return () => {
      cancelled = true;
    };
  }, [safeToken]);

  const handleRequestJoin = async () => {
    if (!user || !safeToken || requestLoading) return;

    setRequestLoading(true);
    const { data, error } = await (supabase.rpc as any)('submit_group_join_request', {
      p_group_invite_token: safeToken,
      p_requested_via: 'LINK',
      p_note: null,
    });

    const goToFamily = () => navigate('/family', { replace: true });

    if (error) {
      const message = (error.message || '').toLowerCase();
      const isDuplicatePending =
        message.includes('group_join_requests_unique_pending') ||
        (message.includes('duplicate key value violates unique constraint') && message.includes('group_join_requests'));

      if (isDuplicatePending) {
        toast({
          title: 'Request already pending',
          description: 'Your request is already pending approval.',
        });
        goToFamily();
        setRequestLoading(false);
        return;
      }

      toast({
        title: 'Could not send request',
        description: error.message,
        variant: 'destructive',
      });
      setRequestLoading(false);
      return;
    }

    const result = data as RpcJoinResult;
    const code = (result?.code || '').toUpperCase();
    const resultMessage = result?.message || '';
    const alreadyPending =
      (code.includes('ALREADY') && code.includes('PENDING')) ||
      code === 'REQUEST_PENDING' ||
      resultMessage.toLowerCase().includes('already pending approval');

    if (alreadyPending) {
      toast({
        title: 'Request already pending',
        description: resultMessage || 'Your request is already pending approval.',
      });
      goToFamily();
      setRequestLoading(false);
      return;
    }

    if (!result?.ok) {
      toast({
        title: code === 'BANNED_USER' ? 'Join blocked' : 'Join request failed',
        description: resultMessage || 'Unable to submit join request.',
        variant: 'destructive',
      });
      setRequestLoading(false);
      return;
    }

    toast({
      title: 'Request sent',
      description: resultMessage || 'Your request is pending approval.',
    });
    goToFamily();
    setRequestLoading(false);
  };

  if (!safeToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-xl border border-border/50 bg-card/90 p-6 text-center space-y-4">
          <h1 className="text-xl font-display font-semibold">Invalid Invite Link</h1>
          <p className="text-sm text-muted-foreground">This family invite link is missing a token.</p>
          <Button onClick={() => navigate("/auth", { replace: true })}>Go to Sign In</Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-xl border border-border/50 bg-card/90 p-6 text-center space-y-4">
          <h1 className="text-xl font-display font-semibold">Loading...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-xl border border-border/50 bg-card/90 p-6 text-center space-y-4">
        <h1 className="text-xl font-display font-semibold">Join Family Group</h1>
        {previewLoading ? (
          <p className="text-sm text-muted-foreground">Loading group details...</p>
        ) : preview ? (
          <div className="text-left rounded-lg border border-border/40 bg-muted/20 p-3 space-y-1.5">
            <p className="text-sm"><span className="text-muted-foreground">Group:</span> <span className="font-medium">{preview.name}</span></p>
            <p className="text-sm"><span className="text-muted-foreground">Created by:</span> <span className="font-medium">{preview.ownerName || 'Group owner'}</span></p>
            {preview.description && (
              <p className="text-sm"><span className="text-muted-foreground">Description:</span> {preview.description}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">We could not load group details for this invite link.</p>
        )}

        {!user ? (
          <div className="flex flex-col gap-2">
            <Button onClick={() => navigate(`/auth?next=${encodeURIComponent(returnToJoinPath)}`, { replace: true })}>
              Sign In to Continue
            </Button>
            <Button variant="outline" onClick={() => navigate('/auth', { replace: true })}>
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Button onClick={handleRequestJoin} disabled={requestLoading}>
              {requestLoading ? 'Sending request...' : 'Request to Join Group'}
            </Button>
            <Button variant="outline" onClick={() => navigate('/family', { replace: true })} disabled={requestLoading}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}