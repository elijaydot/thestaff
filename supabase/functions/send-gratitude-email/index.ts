// supabase/functions/send-gratitude-email/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'https://esm.sh/resend@3.2.0'

// CORS headers for preflight and actual requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { letterId } = await req.json()

    if (!letterId) {
      throw new Error('Missing letterId in request body')
    }

    // Initialize Supabase client with the service role key for elevated access
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // 1. Fetch the letter details, joining with profiles to get user email if available
    const { data: letter, error: letterError } = await supabaseClient
      .from('gratitude_letters')
      .select(`
        id,
        content,
        recipient_name,
        recipient_email,
        sender_name,
        recipient_user_id,
        profiles ( email )
      `)
      .eq('id', letterId)
      .single()

    if (letterError || !letter) {
      throw new Error(`Failed to fetch letter: ${letterError?.message || 'Not found'}`)
    }

    // 2. Determine the recipient's email address
    const recipientEmail = letter.recipient_email || letter.profiles?.email
    if (!recipientEmail) {
      throw new Error(`Recipient email not found for letter ID: ${letterId}`)
    }

    const senderName = letter.sender_name || 'A friend';
    const recipientName = letter.recipient_name || 'Friend';

    // 3. Send the email using Resend
    const resend = new Resend(Deno.env.get('RESEND_API_KEY'))

    await resend.emails.send({
      from: 'The Staff App <onboarding@resend.dev>', // IMPORTANT: Replace with your verified domain from Resend
      to: [recipientEmail],
      subject: `A letter of gratitude from ${senderName}`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #1a1a1a;">A Letter of Gratitude</h2>
          <p>Hi ${recipientName},</p>
          <p>${senderName} wanted to share a note of thankfulness with you:</p>
          <blockquote style="border-left: 4px solid #e0e0e0; padding-left: 1rem; margin: 1rem 0; white-space: pre-wrap; font-style: italic;">${letter.content}</blockquote>
          <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
          <p style="font-size: 0.9em; color: #777;">Sent from <a href="https://thestaff.app" style="color: #555;">The Staff</a>, a gratitude journaling app.</p>
        </div>
      `,
    })

    // 4. Mark the letter as sent in the database
    await supabaseClient
      .from('gratitude_letters')
      .update({ is_sent: true, sent_at: new Date().toISOString() })
      .eq('id', letterId)

    return new Response(JSON.stringify({ success: true, message: 'Email sent successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
