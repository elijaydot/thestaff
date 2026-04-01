// supabase/functions/send-gratitude-email/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'https://esm.sh/resend@3.2.0'

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// CORS headers for preflight and actual requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function checkEnvVars(vars: string[]) {
  const missingVars = vars.filter(v => !Deno.env.get(v));
  if (missingVars.length > 0) {
    throw new Error(`Missing environment variables: ${missingVars.join(', ')}. Please set them in your Supabase project.`);
  }
}

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 0. Check for required environment variables
    checkEnvVars(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY']);

    // The 'from' email address for Resend.
    // IMPORTANT: This MUST be a verified domain in your Resend account.
    // You can also set this as an environment variable.
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'The Staff App <noreply@thestaffjournal.app>';
    if (fromEmail.includes('noreply@thestaffjournal.app')) {
      console.warn("Using default 'from' email. Make sure to set RESEND_FROM_EMAIL with a verified domain.");
    }

    const { letterId } = await req.json()

    if (!letterId) {
      throw new Error('Missing letterId in request body')
    }
    console.log(`Processing send request for letterId: ${letterId}`);

    // Initialize Supabase admin client with the service role key for elevated access
    const supabaseAdminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // 1. Authenticate the user (for security)
    // This part is optional but highly recommended to prevent abuse.
    // It requires the SUPABASE_ANON_KEY to be set.
    let userId: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader && Deno.env.get('SUPABASE_ANON_KEY')) {
        const supabaseClientForUser = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_ANON_KEY')!,
            { global: { headers: { Authorization: authHeader } } }
        );
        const { data: { user } } = await supabaseClientForUser.auth.getUser();
        if (user) {
            userId = user.id;
            console.log(`Authenticated user: ${userId}`);
        } else {
            console.warn('User authentication failed, but proceeding without it.');
        }
    } else {
        console.warn('No Authorization header or SUPABASE_ANON_KEY, skipping user auth check.');
    }


    // 2. Fetch the letter details, joining with profiles to get user email if available
    console.log(`Fetching letter details for ID: ${letterId}`);
    const { data: letter, error: letterError } = await supabaseAdminClient
      .from('gratitude_letters')
      .select(`
        id,
        content,
        recipient_name,
        recipient_email,
        sender_name,
        recipient_user_id,
        user_id
      `)
      .eq('id', letterId)
      .single()

    if (letterError || !letter) {
      throw new Error(`Failed to fetch letter: ${letterError?.message || 'Not found'}`)
    }

    // 3. (Optional but Recommended) Verify ownership if user is authenticated
    if (userId && letter.user_id !== userId) {
        console.error(`Authorization error: User ${userId} tried to send letter ${letterId} owned by ${letter.user_id}`);
        return new Response(JSON.stringify({ error: 'You are not authorized to send this letter.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 403, // Forbidden
        });
    }

    // 4. Determine the recipient's email address
    const recipientEmail = letter.recipient_email
    if (!recipientEmail) {
      throw new Error(`Recipient email not found for letter ID: ${letterId}`)
    }
    console.log(`Found recipient email: ${recipientEmail}`);

    const senderName = letter.sender_name || 'A friend';
    const recipientName = letter.recipient_name || 'Friend';

    // 5. Send the email using Resend
    console.log(`Sending email via Resend from ${fromEmail} to ${recipientEmail}`);
    const resend = new Resend(Deno.env.get('RESEND_API_KEY')!)

    const safeSenderName = escapeHtml(senderName);
    const safeRecipientName = escapeHtml(recipientName);
    const safeContent = escapeHtml(letter.content);

    const { data: sendData, error: sendError } = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject: `A letter of gratitude from ${safeSenderName}`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #1a1a1a;">A Letter of Gratitude</h2>
          <p>Hi ${safeRecipientName},</p>
          <p>${safeSenderName} wanted to share a note of thankfulness with you:</p>
          <blockquote style="border-left: 4px solid #e0e0e0; padding-left: 1rem; margin: 1rem 0; white-space: pre-wrap; font-style: italic;">${safeContent}</blockquote>
          <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
          <p style="font-size: 0.9em; color: #777;">Sent from <a href="https://thestaff.app" style="color: #555;">The Staff</a>, a gratitude journaling app.</p>
        </div>
      `,
    })

    if (sendError) {
      console.error('Resend error:', sendError);
      throw new Error(`Failed to send email: ${sendError.message}`);
    }
    console.log('Email sent successfully via Resend:', sendData?.id);

    // 6. Mark the letter as sent in the database
    console.log(`Updating letter ${letterId} to is_sent=true`);
    const { error: updateError } = await supabaseAdminClient
      .from('gratitude_letters')
      .update({ is_sent: true, sent_at: new Date().toISOString() })
      .eq('id', letterId)

    if (updateError) {
      // The email was sent, but we failed to update the DB. This is a state we should log.
      console.error(`CRITICAL: Email sent for letter ${letterId} but failed to update its status in DB: ${updateError.message}`);
      // We might still want to return success to the client, as the email did go out.
    }

    return new Response(JSON.stringify({ success: true, message: 'Email sent successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Error in send-gratitude-email function:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500, // Use 500 for internal server errors
    })
  }
})
