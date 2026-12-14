// Reading of forwarded client emails: suggestions only, the owner confirms in the dashboard.
import assert from "node:assert/strict";
import { guessClient, htmlToText } from "../inbound-client/parse.ts";

Deno.test("HomeStars-style lead: name, phone, address, origin and amount are found", () => {
  const text = `---------- Forwarded message ---------
From: HomeStars <leads@homestars.com>
Subject: New lead: General house cleaning in Ottawa

Name: Ellen N.
Phone: (613) 447-1464
Email: ellen.n@example.com
Address: 1375 Prince of Wales Drive, Ottawa, ON K2C 3K5
Move-in cleaning, about $176.80 agreed.
Questions? Call 343-843-7761 or write magicstickclean@gmail.com`;
  const g = guessClient("Fwd: New lead from HomeStars", text, "magicstickclean@gmail.com");
  assert.equal(g.name, "Ellen N.");
  assert.equal(g.phone, "613-447-1464");
  assert.equal(g.email, "ellen.n@example.com");
  assert.ok(g.address.includes("Prince of Wales"));
  assert.equal(g.origin, "HomeStars");
  assert.equal(g.service, "Move-In / Move-Out Cleaning");
  assert.equal(g.amount, 176.8);
});

Deno.test("the owner's own phone and emails are never taken for the client's", () => {
  const g = guessClient("Quote", "Call me at 343-843-7761 or magicstickclean@gmail.com", "magicstickclean@gmail.com");
  assert.equal(g.phone, "");
  assert.equal(g.email, "");
});

Deno.test("html is turned into readable text", () => {
  assert.equal(htmlToText("<p>Hi <b>Sam</b></p><p>Phone: 613 555 0100</p>"), "Hi Sam\nPhone: 613 555 0100");
});
