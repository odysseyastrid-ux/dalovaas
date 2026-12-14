// Receives the owner's forwarded client emails (Dec 14, 2026).
//
// How it works: Resend gives the account a receiving address (<id>.resend.app,
// no DNS needed). The owner forwards a HomeStars / Facebook / client email to
// leads@<id>.resend.app. Resend then calls this function (webhook email.received,
// signed with Svix). We fetch the body, make a best-guess reading of it
// (parse.ts) and keep it in `inbound_emails`. Nothing becomes a client by
// itself: the dashboard shows the draft and the owner clicks "Create the client".
// Only emails sent from the owner's own addresses are kept (OWNER_FORWARD_FROM,
// comma separated, default: the owner's email) or from the site's own domain
// (only the owner's Resend account can send as @magicstickclean.ca), so strangers cannot fill the box.
//
// Secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (auto), RESEND_API_KEY,
//          RESEND_WEBHOOK_SECRET ("whsec_..." shown when the webhook is created in Resend),
//          OWNER_EMAIL, OWNER_FORWARD_FROM (optional).
import { createClient } from "npm:@supabase/supabase-js@2";
import { Webhook } from "npm:standardwebhooks@1.0.0";
import { guessClient, htmlToText } from "./parse.ts";

// deno-lint-ignore no-explicit-any
const supabase: any = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SECRET = (Deno.env.get("RESEND_WEBHOOK_SECRET") ?? "").replace(/^whsec_/, "");
const OWNER_EMAIL = Deno.env.get("OWNER_EMAIL") ?? "magicstickclean@gmail.com";
const ALLOWED_SENDERS = (Deno.env.get("OWNER_FORWARD_FROM") ?? OWNER_EMAIL).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!SECRET || !RESEND_API_KEY) return json({ error: "not_configured" }, 503);

  const payload = await req.text();
  // Resend signs with Svix (svix-* headers); the Standard Webhooks library reads the same format with webhook-* names.
  const h = req.headers;
  const headers = {
    "webhook-id": h.get("svix-id") ?? "",
    "webhook-timestamp": h.get("svix-timestamp") ?? "",
    "webhook-signature": h.get("svix-signature") ?? "",
  };
  // deno-lint-ignore no-explicit-any
  let event: any;
  try {
    event = new Webhook(SECRET).verify(payload, headers);
  } catch {
    return json({ error: "invalid_signature" }, 401);
  }
  if (event?.type !== "email.received") return json({ ok: true, ignored: true });

  const id = String(event.data?.email_id ?? "");
  const from = String(event.data?.from ?? "").toLowerCase();
  if (!id) return json({ error: "bad_event" }, 400);
  if (!ALLOWED_SENDERS.includes(from) && !from.endsWith("@magicstickclean.ca")) { console.error("inbound email from a sender that is not allowed"); return json({ ok: true, ignored: true }); }

  let res: Response;
  try {
    res = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${RESEND_API_KEY}` } });
  } catch (err) {
    console.error("fetch received email failed:", (err as Error).name);
    return json({ error: "upstream" }, 502);
  }
  if (!res.ok) { console.error("fetch received email status", res.status); return json({ error: "upstream" }, 502); }
  const mail = await res.json();
  const subject = String(mail.subject ?? event.data?.subject ?? "").slice(0, 300);
  const text = String(mail.text ?? "").trim() || htmlToText(String(mail.html ?? ""));
  const guess = guessClient(subject, text, from);

  const { error } = await supabase.from("inbound_emails").upsert({
    resend_email_id: id, from_email: from, subject, body_text: text.slice(0, 20000), guess,
  }, { onConflict: "resend_email_id", ignoreDuplicates: true });
  if (error) { console.error("save inbound email failed:", error.message); return json({ error: "server_error" }, 500); }
  return json({ ok: true });
});
