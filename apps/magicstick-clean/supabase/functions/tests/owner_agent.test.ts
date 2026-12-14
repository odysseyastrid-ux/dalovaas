import { assertEquals } from "jsr:@std/assert@1";
import { cleanActions, splitReply } from "../owner-agent/logic.ts";

const ids = { quotes: new Set(["q1"]), prospects: new Set(["p1"]), growth: new Set(["fb-post"]) };

Deno.test("owner-agent: answer and actions block are split", () => {
  const r = splitReply('Voici.\n```actions\n[{"type":"open_section","section":"orders","label":"Ouvrir"}]\n```');
  assertEquals(r.reply, "Voici.");
  assertEquals((r.actions as unknown[]).length, 1);
  assertEquals(splitReply("Rien d'autre.").actions, []);
  assertEquals(splitReply("x ```actions not json``` y").actions, []);
});

Deno.test("owner-agent: only known actions with real ids survive", () => {
  const out = cleanActions([
    { type: "send_price", quote_id: "q1", amount: 180, label: "Prix" },
    { type: "send_price", quote_id: "unknown", amount: 180 },
    { type: "delete_everything" },
    { type: "prospect", prospect_id: "p1", status: "contacted", days: 5, label: "Contacté" },
    { type: "automation", kind: "unpaid", enabled: false, label: "Pause" },
    { type: "automation", kind: "not_a_kind", enabled: false },
    { type: "message", channel: "sms", text: "Bonjour", quote_id: "q1" },
    { type: "schedule", quote_id: "q1", date: "2026-11-27", window: "Morning (8am–11am)" },
  ], ids);
  assertEquals(out.map((a) => a.type), ["send_price", "prospect", "automation", "message", "schedule"]);
  assertEquals(out[0].sensitive, true);
  assertEquals(out[2].enabled, false);
});

Deno.test("splitReply: a messy block (two backticks, 'json', a heading) is hidden from the owner", () => {
  const messy = 'Proposed price: $195.00.\n\nNo discount applies.\n\n---\n\n**Proposed action** – open the price window pre-filled.\n\n`` json\n[\n{"type":"send_price","quote_id":"q1","amount":195,"note":"Clean Express","label":"Send $195"}\n]\n``';
  const r = splitReply(messy);
  assertEquals(Array.isArray(r.actions) && (r.actions as unknown[]).length, 1);
  assertEquals(/json|\[\s*\{|Proposed action|---/i.test(r.reply), false);
  assertEquals(r.reply.includes("No discount applies."), true);
});

Deno.test("splitReply: a bare JSON array at the end is also an action block", () => {
  const r = splitReply('Voici.\n\n[{"type":"open_section","section":"orders","label":"Ouvrir"}]');
  assertEquals((r.actions as unknown[]).length, 1);
  assertEquals(r.reply, "Voici.");
});
