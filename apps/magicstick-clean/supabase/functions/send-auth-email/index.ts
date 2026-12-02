// Supabase Auth "Send Email" hook — takes over sending every auth email
// (login code, signup confirmation, password reset) so it can be branded
// as Magicstick Clean instead of the generic Supabase template. Editing the
// dashboard's own templates requires a Pro plan once custom SMTP isn't
// configured; this hook sidesteps that entirely and reuses the Resend
// account already set up for quote-request notifications.
//
// Configure in the Supabase dashboard: Authentication -> Hooks -> "Send
// Email hook" -> HTTPS -> paste this function's URL -> Generate Secret.
//
// Required secrets (supabase secrets set ...):
//   SUPABASE_URL             (auto-provided on Supabase)
//   RESEND_API_KEY           (resend.com API key, already used elsewhere)
//   SEND_EMAIL_HOOK_SECRET   the "v1,whsec_..." value shown when you create
//                            the hook in the dashboard
//   OWNER_NOTIFY_FROM        a verified Resend sender (optional, defaults to
//                            onboarding@resend.dev)

import { Webhook } from "npm:standardwebhooks@1.0.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = Deno.env.get("OWNER_NOTIFY_FROM") ?? "onboarding@resend.dev";
const HOOK_SECRET = (Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "").replace("v1,whsec_", "");

const SITE = "https://magicstickclean.ca";

// Same look as the other Magicstick emails (automations, gift cards): violet gradient bar,
// the new check-mark logo, serif headings and a pill button. Inline styles only (email clients).
function shell(title: string, bodyHtml: string, preheader: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f3f1fb;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f1fb"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 12px 40px rgba(76,29,149,.12)">
  <tr><td style="height:8px;background:#6b3fe6;background-image:linear-gradient(90deg,#2e8be6,#8b4de6)"></td></tr>
  <tr><td align="center" style="padding:30px 32px 6px"><img src="${SITE}/assets/images/logo-email.png" width="56" height="56" alt="Magicstick Clean" style="display:block;border:0"></td></tr>
  <tr><td align="center" style="padding:8px 32px 4px;font:700 20px/1 Georgia,'Times New Roman',serif;color:#111827">Magicstick Clean</td></tr>
  <tr><td style="padding:22px 36px 30px;text-align:center;font-family:Arial,Helvetica,sans-serif;color:#374151">${bodyHtml}</td></tr>
  <tr><td style="padding:18px 32px;background:#faf9fe;border-top:1px solid #ede9fe;text-align:center;font:13px/1.6 Arial,Helvetica,sans-serif;color:#6b7280">
    Magicstick Clean &middot; Clarence-Rockland &middot; Ottawa &middot; Gatineau<br>
    <a href="tel:+13438437761" style="color:#5b21b6;text-decoration:none">(343) 843-7761</a> &middot; <a href="mailto:magicstickclean@gmail.com" style="color:#5b21b6;text-decoration:none">magicstickclean@gmail.com</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t: string) => `<h1 style="font:700 26px/1.25 Georgia,'Times New Roman',serif;color:#111827;margin:0 0 12px">${t}</h1>`;
const p = (t: string) => `<p style="font-size:15px;line-height:1.6;color:#4b5563;margin:0 0 20px">${t}</p>`;
const fr = (t: string) => `<p style="font-size:13px;line-height:1.6;color:#6b7280;margin:18px 0 0">${t}</p>`;
const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#111827;background-image:linear-gradient(135deg,#7c3aed 0%,#4f46e5 55%,#2563eb 100%);color:#ffffff;font:700 16px/1 Arial,Helvetica,sans-serif;text-decoration:none;padding:16px 34px;border-radius:999px">${label}</a>`;

function buildEmail(actionType: string, token: string, confirmationUrl: string) {
  if (actionType === "recovery") {
    return {
      subject: "Reset your Magicstick Clean password",
      html: shell("Reset your password", h1("Reset your password") + p("Click below to choose a new password. If you didn't ask for this, you can safely ignore this email.") +
        button(confirmationUrl, "Set a new password") + fr("Français : cliquez sur le bouton pour choisir un nouveau mot de passe. Si vous n'avez rien demandé, ignorez ce courriel."),
        "Choose a new password for your Magicstick Clean account"),
    };
  }
  if (actionType === "signup" || actionType === "invite" || actionType === "email_change") {
    return {
      subject: "Confirm your Magicstick Clean account",
      html: shell("Confirm your email", h1("Confirm your email") + p("Welcome! Click below to confirm your Magicstick Clean account.") +
        button(confirmationUrl, "Confirm my account") + fr("Français : bienvenue ! Cliquez sur le bouton pour confirmer votre compte Magicstick Clean."),
        "Confirm your Magicstick Clean account"),
    };
  }
  // "magiclink": the email_action_type Supabase uses for signInWithOtp,
  // which is what the site's "Log in with a code" flow triggers.
  return {
    subject: "Your Magicstick Clean login code",
    html: shell("Your login code", h1("Your login code") + p("Enter this code to log in to your Magicstick Clean account:") +
      `<div style="background:#f3efff;border:1px solid #ddd2ff;border-radius:16px;padding:20px;margin:0 0 20px"><span style="font:700 34px/1 'Courier New',Courier,monospace;letter-spacing:8px;color:#5b21b6">${token}</span></div>` +
      `<p style="font-size:13px;color:#6b7280;margin:0">This code expires shortly. If you didn't request it, you can safely ignore this email.</p>` +
      fr("Français : entrez ce code pour vous connecter. Il expire rapidement."),
      `Your login code: ${token}`),
  };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("not allowed", { status: 400 });
  }

  const payload = await req.text();
  const headers = Object.fromEntries(req.headers);

  // Signature verification failures are the only case that should surface as
  // a 401 ("Hook requires authorization token" on the client) — every other
  // failure (missing secret, Resend error, etc.) must return 500, or Supabase
  // Auth reports the same misleading 401 message no matter the real cause.
  let verified: { user: { email: string }; email_data: { token: string; token_hash: string; redirect_to: string; email_action_type: string } };
  try {
    const wh = new Webhook(HOOK_SECRET);
    verified = wh.verify(payload, headers) as typeof verified;
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: { http_code: 401, message: String((err as Error).message ?? err) } }),
      { status: 401, headers: { "Content-Type": "application/json" } },
    );
  }

  try {
    const { user, email_data } = verified;

    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured on the server.");
    }

    const confirmationUrl = `${SUPABASE_URL}/auth/v1/verify?token=${email_data.token_hash}&type=${email_data.email_action_type}&redirect_to=${email_data.redirect_to}`;
    const { subject, html } = buildEmail(email_data.email_action_type, email_data.token, confirmationUrl);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: `Magicstick Clean <${FROM_EMAIL}>`, to: [user.email], subject, html }),
    });

    if (!res.ok) {
      // Status and error name only: Resend's body can echo the recipient's
      // address, and this message is logged and returned to Supabase Auth.
      const body = await res.json().catch(() => ({})) as { name?: string };
      throw new Error(`Resend error: ${res.status} ${body?.name ?? "unknown"}`);
    }
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: { http_code: 500, message: String((err as Error).message ?? err) } }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  return new Response(JSON.stringify({}), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
