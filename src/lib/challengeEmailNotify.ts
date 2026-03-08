import { supabase } from '@/integrations/supabase/client';

/**
 * Fire-and-forget email notification for challenge group events.
 * Errors are logged but never block the UI.
 */
export async function sendChallengeEmailNotification(params: {
  roomId: string;
  eventType: 'member_joined' | 'day_completed';
  actorName?: string;
  challengeTitle?: string;
  completedDay?: number;
}) {
  try {
    await supabase.functions.invoke('challenge-notification-email', {
      body: {
        roomId: params.roomId,
        eventType: params.eventType,
        actorName: params.actorName,
        challengeTitle: params.challengeTitle,
        completedDay: params.completedDay,
      },
    });
  } catch (err) {
    console.error('Challenge email notification failed (non-blocking):', err);
  }
}
