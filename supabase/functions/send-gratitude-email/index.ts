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
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function checkEnvVars(vars: string[]) {
  const missingVars = vars.filter(v => !Deno.env.get(v));
  if (missingVars.length > 0) {
    throw new Error(`Missing environment variables: ${missingVars.join(', ')}.`);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    checkEnvVars(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY']);

    const fromEmail = 'The Staff Journal <noreply@thestaffjournal.app>';
    console.log('Using sender:', fromEmail);

    const { letterId } = await req.json()
    if (!letterId) throw new Error('Missing letterId in request body')

    const supabaseAdminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Authenticate user
    let userId: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader && Deno.env.get('SUPABASE_ANON_KEY')) {
      const supabaseClientForUser = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const { data: { user } } = await supabaseClientForUser.auth.getUser();
      if (user) userId = user.id;
    }

    const { data: letter, error: letterError } = await supabaseAdminClient
      .from('gratitude_letters')
      .select('*')
      .eq('id', letterId)
      .single()

    if (letterError || !letter) {
      throw new Error(`Failed to fetch letter: ${letterError?.message || 'Not found'}`)
    }

    if (userId && letter.user_id !== userId) {
      return new Response(JSON.stringify({ error: 'You are not authorized to send this letter.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    const recipientEmail = letter.recipient_email

    // If no email but has a recipient_user_id, it's an in-app letter — just mark as sent
    if (!recipientEmail && letter.recipient_user_id) {
      const { error: updateError } = await supabaseAdminClient
        .from('gratitude_letters')
        .update({ is_sent: true, sent_at: new Date().toISOString() })
        .eq('id', letterId)

      if (updateError) {
        console.error(`Failed to mark in-app letter as sent: ${updateError.message}`);
      }

      return new Response(JSON.stringify({ success: true, delivery: 'in-app' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    if (!recipientEmail) {
      throw new Error(`Recipient email not found for letter ID: ${letterId}`)
    }

    const senderName = escapeHtml(letter.sender_name || 'A friend');
    const recipientName = escapeHtml(letter.recipient_name || 'Friend');
    const safeContent = escapeHtml(letter.content);
    const subject = letter.subject || 'A Letter of Gratitude';

    const resend = new Resend(Deno.env.get('RESEND_API_KEY')!)

    const { data: sendData, error: sendError } = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject: `${subject} — from ${senderName}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#faf7f2;font-family:'Georgia','Times New Roman',serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#faf7f2;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #8B6914 0%, #C4A035 50%, #8B6914 100%);padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:1px;">THE STAFF</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.85);font-size:13px;letter-spacing:2px;">GRATITUDE JOURNAL</p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 8px;color:#8B6914;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">A Letter of Gratitude</p>
              <h2 style="margin:0 0 24px;color:#2c1810;font-size:20px;font-weight:400;">Dear ${recipientName},</h2>
              
              <div style="border-left:3px solid #C4A035;padding:16px 20px;margin:0 0 24px;background-color:#faf7f2;border-radius:0 8px 8px 0;">
                <p style="margin:0;color:#2c1810;font-size:16px;line-height:1.75;white-space:pre-wrap;font-style:italic;">${safeContent}</p>
              </div>
              
              <p style="margin:0;color:#78644f;font-size:14px;text-align:right;">
                With gratitude,<br>
                <strong style="color:#2c1810;">${senderName}</strong>
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none;border-top:1px solid #e8e0d4;margin:0;">
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px 32px;text-align:center;">
              <p style="margin:0 0 12px;color:#78644f;font-size:13px;font-style:italic;">
                "In everything give thanks." — 1 Thessalonians 5:18
              </p>
              <p style="margin:0 0 16px;color:#9a8a78;font-size:12px;">
                This letter was sent with love using The Staff Journal
              </p>
              <a href="https://thestaffjournal.app" style="display:inline-block;background-color:#8B6914;color:#ffffff;text-decoration:none;padding:10px 24px;border-radius:8px;font-size:13px;font-weight:600;letter-spacing:0.5px;">
                Start Your Gratitude Journey
              </a>
              <p style="margin:16px 0 0;color:#b8a898;font-size:11px;">
                <a href="https://thestaffjournal.app" style="color:#b8a898;text-decoration:none;">thestaffjournal.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `,
    })

    if (sendError) {
      console.error('Resend error:', sendError);
      const msg = sendError.message || '';
      if (msg.includes('verify a domain') || msg.includes('testing emails')) {
        throw new Error('Email delivery is being set up. Your letter has been saved as a draft and will be ready to send soon.');
      }
      throw new Error(`Failed to send email: ${msg}`);
    }

    // Mark as sent
    const { error: updateError } = await supabaseAdminClient
      .from('gratitude_letters')
      .update({ is_sent: true, sent_at: new Date().toISOString() })
      .eq('id', letterId)

    if (updateError) {
      console.error(`Email sent but failed to update DB: ${updateError.message}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Error in send-gratitude-email:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
