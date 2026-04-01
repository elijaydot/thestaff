import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'https://esm.sh/resend@3.2.0'

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'The Staff Journal <noreply@thestaffjournal.app>';

    if (!resendApiKey) {
      return new Response(JSON.stringify({ error: 'Email service not configured' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    // Authenticate the caller
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const supabaseClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { roomId, eventType, actorName, challengeTitle, completedDay } = await req.json();
    if (!roomId || !eventType) {
      return new Response(JSON.stringify({ error: 'Missing roomId or eventType' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Get room info
    const { data: room } = await supabaseAdmin
      .from('challenge_rooms')
      .select('name')
      .eq('id', roomId)
      .single();

    if (!room) {
      return new Response(JSON.stringify({ error: 'Room not found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    // Get all room members except the actor
    const { data: members } = await supabaseAdmin
      .from('challenge_room_members')
      .select('user_id')
      .eq('room_id', roomId)
      .neq('user_id', user.id);

    if (!members || members.length === 0) {
      return new Response(JSON.stringify({ success: true, emailsSent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // Get email addresses from auth.users via admin
    const memberIds = members.map((m: any) => m.user_id);
    const { data: { users: authUsers } } = await supabaseAdmin.auth.admin.listUsers({
      perPage: 1000,
    });

    const emailMap = new Map<string, string>();
    (authUsers || []).forEach((u: any) => {
      if (u.email && memberIds.includes(u.id)) {
        emailMap.set(u.id, u.email);
      }
    });

    const emails = Array.from(emailMap.values()).filter(Boolean);
    if (emails.length === 0) {
      return new Response(JSON.stringify({ success: true, emailsSent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const safeName = escapeHtml(actorName || 'Someone');
    const safeRoom = escapeHtml(room.name);
    const safeChallenge = escapeHtml(challengeTitle || '');

    let subject: string;
    let bodyText: string;

    if (eventType === 'member_joined') {
      subject = `${safeName} joined "${safeRoom}" — The Staff`;
      bodyText = `${safeName} just joined your group challenge "${safeRoom}"${safeChallenge ? ` (${safeChallenge})` : ''}. Head over to The Staff to see the updated leaderboard!`;
    } else if (eventType === 'day_completed') {
      subject = `${safeName} completed day ${completedDay || ''} — The Staff`;
      bodyText = `${safeName} just completed ${completedDay ? `day ${completedDay}` : 'a day'} in your group challenge "${safeRoom}"${safeChallenge ? ` (${safeChallenge})` : ''}. Keep up the momentum!`;
    } else {
      return new Response(JSON.stringify({ error: 'Unknown eventType' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const resend = new Resend(resendApiKey);

    // Send to all members (batch)
    const { error: sendError } = await resend.emails.send({
      from: fromEmail,
      to: emails,
      subject,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#faf7f2;font-family:'Georgia','Times New Roman',serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#faf7f2;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#8B6914 0%,#C4A035 50%,#8B6914 100%);padding:24px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:1px;">THE STAFF</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.85);font-size:11px;letter-spacing:2px;">CHALLENGE UPDATE</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <div style="text-align:center;margin-bottom:24px;">
                <span style="font-size:48px;">${eventType === 'member_joined' ? '🙌' : '🔥'}</span>
              </div>
              <h2 style="margin:0 0 16px;color:#2c1810;font-size:18px;font-weight:600;text-align:center;">${subject.replace(' — The Staff', '')}</h2>
              <p style="margin:0 0 24px;color:#78644f;font-size:14px;line-height:1.7;text-align:center;">${bodyText}</p>
              <div style="text-align:center;">
                <a href="https://thestaff.lovable.app/challenges" style="display:inline-block;background-color:#8B6914;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;">
                  Open The Staff
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px;"><hr style="border:none;border-top:1px solid #e8e0d4;margin:0;"></td>
          </tr>
          <tr>
            <td style="padding:20px 32px;text-align:center;">
              <p style="margin:0;color:#9a8a78;font-size:11px;">You're receiving this because you're part of a group challenge on The Staff Journal.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });

    if (sendError) {
      console.error('Resend error:', sendError);
      // Don't fail the request - email is best-effort
      return new Response(JSON.stringify({ success: true, emailsSent: 0, emailError: (sendError as any).message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    return new Response(JSON.stringify({ success: true, emailsSent: emails.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error in challenge-notification-email:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
