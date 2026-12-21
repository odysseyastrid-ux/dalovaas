// quote-pay + stripe-webhook (kind "quote"): the price always comes from the
// database, codes are validated, card payment stays off unless switched on,
// and a paid quote is marked once.
// deno-lint-ignore-file no-explicit-any
import assert from "node:assert/strict";
import { state } from "./fake_supabase.ts";
import { stripeState } from "./fake_stripe.ts";
import { emails, fetchCalls, installFetch, jwt, loadHandler, resetAll } from "./harness.ts";

installFetch();
const pay = await loadHandler("../quote-pay/index.ts");
const hook = await loadHandler("../stripe-webhook/index.ts");
const CODE = "ABCDEFGH23";

function seed(extra: Record<string, unknown> = {}) {
  resetAll();
  stripeState.reset();
  state.table("quote_requests").push({
    id: "q1", name: "Ana Roy", service: "Deep Cleaning", email: "ana@example.com", lang: "fr",
    quoted_amount_cents: 25000, quote_note: "3 chambres", pay_code: CODE, paid_at: null,
    stripe_payment_intent_id: null, ...extra,
  });
}
async function call(body: unknown) {
  const res = await pay(new Request("https://functions.test/quote-pay", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://magicstickclean.ca" },
    body: JSON.stringify(body),
  }));
  return { status: res.status, json: await res.json() as any };
}

Deno.test("get returns the quote details; card is on unless switched off", async () => {
  seed();
  const r = await call({ action: "get", code: "abcd-efgh-23" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { first_name: "Ana", service: "Deep Cleaning", amount_cents: 25000, note: "3 chambres", paid: false, card: true, lang: "fr" });
  Deno.env.set("QUOTE_CARD_PAYMENTS", "off");
  try {
    assert.equal((await call({ action: "get", code: CODE })).json.card, false);
  } finally {
    Deno.env.delete("QUOTE_CARD_PAYMENTS");
  }
});

Deno.test("bad or unknown codes are refused", async () => {
  seed();
  assert.equal((await call({ action: "get", code: "short" })).status, 400);
  assert.equal((await call({ action: "get", code: "ZZZZZZZZZZ" })).status, 404);
  seed({ quoted_amount_cents: null });
  assert.equal((await call({ action: "get", code: CODE })).status, 404);
});

Deno.test("intent is refused while card payment is switched off", async () => {
  seed();
  Deno.env.set("QUOTE_CARD_PAYMENTS", "off");
  try {
    const r = await call({ action: "intent", code: CODE });
    assert.equal(r.status, 409);
    assert.equal(r.json.error, "card_unavailable");
    assert.equal(stripeState.intents.length, 0);
  } finally {
    Deno.env.delete("QUOTE_CARD_PAYMENTS");
  }
});

Deno.test("intent charges exactly the quoted amount and is reused", async () => {
  seed();
  Deno.env.set("QUOTE_CARD_PAYMENTS", "on");
  try {
    const r = await call({ action: "intent", code: CODE, amount_cents: 1 });
    assert.equal(r.status, 200);
    assert.equal(stripeState.intents[0].amount, 25000);
    assert.equal(stripeState.intents[0].currency, "cad");
    assert.equal(stripeState.intents[0].metadata.kind, "quote");
    assert.equal(state.table("quote_requests")[0].stripe_payment_intent_id, "pi_test_1");
    const again = await call({ action: "intent", code: CODE });
    assert.equal(again.json.client_secret, r.json.client_secret);
    assert.equal(stripeState.intents.length, 1);
  } finally {
    Deno.env.delete("QUOTE_CARD_PAYMENTS");
  }
});

Deno.test("a paid quote cannot be paid twice", async () => {
  seed({ paid_at: "2026-11-04T10:00:00Z" });
  Deno.env.set("QUOTE_CARD_PAYMENTS", "on");
  try {
    assert.equal((await call({ action: "intent", code: CODE })).status, 409);
    assert.equal((await call({ action: "get", code: CODE })).json.paid, true);
  } finally {
    Deno.env.delete("QUOTE_CARD_PAYMENTS");
  }
});

async function deliver(intent: any) {
  const res = await hook(new Request("https://functions.test/stripe-webhook", {
    method: "POST", headers: { "Stripe-Signature": "valid" },
    body: JSON.stringify({ type: "payment_intent.succeeded", data: { object: intent } }),
  }));
  return res.status;
}

Deno.test("webhook marks the quote paid once, tells the owner and hands the receipt to the automations", async () => {
  seed();
  const intent = { id: "pi_q", amount: 25000, amount_received: 25000, metadata: { kind: "quote", quote_id: "q1" } };
  const before = fetchCalls.length;
  assert.equal(await deliver(intent), 200);
  const q = state.table("quote_requests")[0];
  assert.ok(q.paid_at);
  assert.equal(q.payment_method, "card");
  assert.equal(emails.length, 1);
  assert.match(emails[0].subject, /Paiement reçu/);
  assert.ok(fetchCalls.slice(before).some((c) => c.url.endsWith("/functions/v1/automations")));
  const first = q.paid_at;
  assert.equal(await deliver(intent), 200);
  assert.equal(state.table("quote_requests")[0].paid_at, first);
  assert.equal(emails.length, 1);
});

Deno.test("webhook does not mark an underpaid quote", async () => {
  seed();
  assert.equal(await deliver({ id: "pi_q", amount: 100, amount_received: 100, metadata: { kind: "quote", quote_id: "q1" } }), 200);
  assert.equal(state.table("quote_requests")[0].paid_at, null);
  assert.match(emails[0].subject, /à vérifier/);
});

function futureDate(days = 3) { return new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10); }
const booking = (extra: Record<string, unknown> = {}) => ({
  action: "book_standard", name: "Léa Roy", phone: "(343) 555-1234", email: "lea@example.com", address: "12 rue Laurier",
  zone: "Rockland-Orléans", preferred_date: futureDate(), preferred_time: "Morning (8am–11am)", hours: 4, lang: "fr", ...extra,
});

Deno.test("book_standard prices on the server (rate floor $39.50/h) and returns a pay code", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 9000, duration_minutes: 180, active: true });
  const r = await call(booking({ amount_cents: 1 }));
  assert.equal(r.status, 200);
  assert.match(r.json.code, /^[A-HJ-NP-Z2-9]{10}$/);
  const row = state.table("quote_requests").find((q) => q.pay_code === r.json.code)!;
  assert.equal(row.quoted_amount_cents, 13430); // 4 h x $39.50 = $158, -15% first cleaning; never the browser's number
  assert.equal(r.json.first_discount, true);
  assert.equal(row.source, "booking");
  assert.equal(row.service, "Standard Cleaning");
  assert.ok(emails.some((e) => e.to === "owner@example.com" && /Réservation en ligne/.test(e.subject)));
  assert.ok(emails.some((e) => e.to === "lea@example.com" && e.text.includes(`pay.html?code=${r.json.code}`)));
});

Deno.test("book_standard uses a higher service rate when the owner sets one", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 13500, duration_minutes: 180, active: true });
  const r = await call(booking({ hours: 3.5 }));
  assert.equal(state.table("quote_requests").find((q) => q.pay_code === r.json.code)!.quoted_amount_cents, 13388); // 3.5 h x $45 = $157.50, -15%
});

Deno.test("book_standard rejects bad input and saves nothing for bots", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 9000, duration_minutes: 180, active: true });
  for (const [patch, err] of [
    [{ hours: 2 }, "invalid_hours"], [{ hours: 3.3 }, "invalid_hours"], [{ hours: 9 }, "invalid_hours"],
    [{ preferred_date: "2020-01-01" }, "invalid_date"], [{ preferred_time: "Night" }, "invalid_time"],
    [{ zone: "Toronto" }, "invalid_zone"], [{ phone: "", email: "" }, "invalid_contact"], [{ address: "" }, "invalid_address"],
  ] as const) {
    const r = await call(booking(patch));
    assert.equal(r.status, 400, JSON.stringify(patch));
    assert.equal(r.json.error, err);
  }
  const before = state.table("quote_requests").length;
  const bot = await call(booking({ website: "spam.example" }));
  assert.equal(bot.status, 200);
  assert.equal(state.table("quote_requests").length, before);
});

Deno.test("send_link needs an admin and emails the client their link", async () => {
  seed();
  const send = async (token?: string) => {
    const res = await pay(new Request("https://functions.test/quote-pay", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://magicstickclean.ca", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ action: "send_link", quote_id: "q1" }),
    }));
    return { status: res.status, json: await res.json() as any };
  };
  assert.equal((await send()).status, 401);
  const client = jwt("aal2", "u-client");
  state.users[client] = "u-client";
  assert.equal((await send(client)).status, 403);
  state.table("admin_users").push({ id: "u-admin" });
  // The owner's password alone (aal1) is not enough: two-step sign-in required.
  const passwordOnly = jwt("aal1", "u-admin");
  state.users[passwordOnly] = "u-admin";
  assert.equal((await send(passwordOnly)).status, 401);
  const admin = jwt("aal2", "u-admin");
  state.users[admin] = "u-admin";
  const r = await send(admin);
  assert.equal(r.status, 200);
  const mail = emails.find((e) => e.to === "ana@example.com")!;
  assert.match(mail.subject, /Votre prix/);
  assert.ok(mail.text.includes(`pay.html?code=${CODE}`));
  assert.ok(mail.text.includes("250,00"));
});

Deno.test("book_standard: no first-cleaning discount for a client who already paid", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 9000, duration_minutes: 180, active: true });
  state.table("quote_requests").push({ id: "old", phone: "(343) 555-1234", paid_at: "2026-10-01T10:00:00Z" });
  const r = await call(booking());
  assert.equal(r.json.first_discount, false);
  assert.equal(state.table("quote_requests").find((q) => q.pay_code === r.json.code)!.quoted_amount_cents, 15800);
});

Deno.test("book_standard records the chosen frequency (unknown values fall back to one-time)", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 9000, duration_minutes: 180, active: true });
  const r = await call(booking({ frequency: "Biweekly" }));
  assert.equal(state.table("quote_requests").find((q) => q.pay_code === r.json.code)!.frequency, "Biweekly");
  const bad = await call(booking({ frequency: "Daily", email: "other@example.com", phone: "" }));
  assert.equal(state.table("quote_requests").find((q) => q.pay_code === bad.json.code)!.frequency, "One-time");
});

Deno.test("partnerDue: deposit first, then the invoiced balance", async () => {
  const { partnerDue } = await import("../quote-pay/index.ts");
  const q: Record<string, unknown> = { name: "Alex", service: "Standard Cleaning", partner_id: "p1", quoted_amount_cents: 18000, deposit_cents: 9000 };
  assert.deepEqual([partnerDue(q).part, partnerDue(q).amount_cents, partnerDue(q).card], ["deposit", 9000, false]);
  q.deposit_paid_at = "2026-11-24T10:00:00Z";
  assert.equal(partnerDue(q).part, "estimate");
  Object.assign(q, { completed_at: "2026-11-27T15:00:00Z", final_amount_cents: 15000 });
  assert.deepEqual([partnerDue(q).part, partnerDue(q).amount_cents], ["balance", 6000]);
  q.paid_at = "2026-11-28T10:00:00Z";
  assert.equal(partnerDue(q).paid, true);
});

Deno.test("book_standard adds options priced from the table (not discounted, quantity capped, unknown ids ignored)", async () => {
  seed();
  state.table("services").push({ id: "standard", base_price_cents: 9000, duration_minutes: 180, active: true });
  state.table("service_addons").push(
    { id: "inside-oven", name: "Inside the Oven", name_fr: "Intérieur du four", price_cents: 3500, active: true },
    { id: "interior-windows", name: "Interior Windows", name_fr: "Fenêtres intérieures", price_cents: 700, active: true },
    { id: "off", name: "Off", price_cents: 99999, active: false },
  );
  const r = await call(booking({ addons: [{ id: "inside-oven", qty: 1 }, { id: "interior-windows", qty: 99 }, { id: "nope", qty: 1 }, { id: "off", qty: 1 }, { id: "inside-oven", qty: 0 }] }));
  assert.equal(r.status, 200);
  const row = state.table("quote_requests").find((q) => q.pay_code === r.json.code)!;
  // 13430 (4 h, -15%) + oven 3500 + windows 700 x 20 (capped); the repeated oven is ignored
  assert.equal(row.quoted_amount_cents, 13430 + 3500 + 14000);
  assert.match(row.quote_note, /Options/);
});

Deno.test("book_standard can book a deep cleaning (rate from the table, up to 10 h) and refuses unknown services", async () => {
  seed();
  state.table("services").push({ id: "deep", base_price_cents: 17400, duration_minutes: 180, active: true });
  const r = await call(booking({ service: "deep", hours: 9 }));
  assert.equal(r.status, 200);
  const row = state.table("quote_requests").find((q) => q.pay_code === r.json.code)!;
  assert.equal(row.service, "Deep Cleaning");
  assert.equal(row.quoted_amount_cents, 44370); // 9 h x $58 = $522, -15% first cleaning
  assert.equal((await call(booking({ service: "deep", hours: 11 }))).json.error, "invalid_hours");
  assert.equal((await call(booking({ service: "express-standard" }))).json.error, "invalid_service");
  assert.equal((await call(booking({ service: "standard", hours: 9 }))).json.error, "invalid_hours");
});
