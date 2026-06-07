import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { name, email, message } = await req.json();

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return new Response(JSON.stringify({ error: 'All fields are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email.trim())) {
      return new Response(JSON.stringify({ error: 'Invalid email address.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Save to Supabase ────────────────────────────────────────────────────
    // SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are auto-injected by the runtime
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { error: dbError } = await supabase
      .from('contact_submissions')
      .insert({ name: name.trim(), email: email.trim(), message: message.trim() });

    if (dbError) {
      console.error('DB insert error:', dbError);
      return new Response(JSON.stringify({ error: 'Failed to save submission.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Send emails via Resend ──────────────────────────────────────────────
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!;
    const OWNER_EMAIL   = 'golearnweb@gmail.com';
    // Change to your verified Resend domain once DNS is set up.
    // For testing, use: 'Chase AI <onboarding@resend.dev>'
    const FROM_ADDRESS  = 'Chase AI <onboarding@resend.dev>';

    const trimmedName    = name.trim();
    const trimmedEmail   = email.trim();
    const trimmedMessage = message.trim();

    const confirmationHtml = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#e8e8e8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0"
               style="background:#111111;border:1px solid #222222;border-radius:12px;padding:40px 48px;">
          <tr>
            <td>
              <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.14em;color:#BEFF00;text-transform:uppercase;">Chase AI</p>
              <h1 style="margin:0 0 24px;font-size:26px;font-weight:700;color:#ffffff;line-height:1.25;">
                We got your message, ${trimmedName}.
              </h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#999;">
                Thank you for reaching out. One of our team members will get back to you within
                <strong style="color:#e8e8e8;">24 hours</strong>.
              </p>
              <p style="margin:0 0 32px;font-size:15px;line-height:1.7;color:#999;">
                In the meantime, feel free to reply to this email if you have anything to add.
              </p>
              <hr style="border:none;border-top:1px solid #222;margin:0 0 28px;">
              <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;color:#555;text-transform:uppercase;">Your message</p>
              <blockquote style="margin:0 0 32px;padding:16px 20px;background:#0D0D0D;border-left:3px solid #BEFF00;border-radius:4px;">
                <p style="margin:0;font-size:14px;line-height:1.7;color:#888;">${trimmedMessage.replace(/\n/g, '<br>')}</p>
              </blockquote>
              <p style="margin:0;font-size:13px;color:#444;">— The Chase AI Team</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const notificationHtml = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#111;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0"
               style="background:#fff;border:1px solid #e0e0e0;border-radius:8px;padding:32px 40px;">
          <tr>
            <td>
              <p style="margin:0 0 4px;display:inline-block;font-size:11px;letter-spacing:0.1em;color:#BEFF00;text-transform:uppercase;background:#111;padding:3px 10px;border-radius:4px;">
                New Lead
              </p>
              <h2 style="margin:16px 0 24px;font-size:20px;font-weight:700;color:#111;">
                ${trimmedName} just submitted the contact form
              </h2>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:12px;color:#888;width:70px;vertical-align:top;text-transform:uppercase;letter-spacing:0.06em;">Name</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;color:#111;font-weight:500;">${trimmedName}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:12px;color:#888;vertical-align:top;text-transform:uppercase;letter-spacing:0.06em;">Email</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;">
                    <a href="mailto:${trimmedEmail}" style="color:#0057ff;text-decoration:none;">${trimmedEmail}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;font-size:12px;color:#888;vertical-align:top;text-transform:uppercase;letter-spacing:0.06em;">Message</td>
                  <td style="padding:10px 0;font-size:14px;line-height:1.7;color:#111;">${trimmedMessage.replace(/\n/g, '<br>')}</td>
                </tr>
              </table>
              <p style="margin:28px 0 0;font-size:11px;color:#bbb;">Submitted via Chase AI contact form</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const [confirmRes, notifyRes] = await Promise.all([
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from:    FROM_ADDRESS,
          to:      [trimmedEmail],
          subject: 'We received your message — Chase AI',
          html:    confirmationHtml,
        }),
      }),
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from:    FROM_ADDRESS,
          to:      [OWNER_EMAIL],
          subject: `New lead: ${trimmedName}`,
          html:    notificationHtml,
        }),
      }),
    ]);

    // Log email errors but don't fail the request — the DB insert already succeeded.
    if (!confirmRes.ok) console.error('Resend confirmation error:', await confirmRes.text());
    if (!notifyRes.ok)  console.error('Resend notification error:',  await notifyRes.text());

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('Unhandled error:', err);
    return new Response(JSON.stringify({ error: 'An unexpected error occurred.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
