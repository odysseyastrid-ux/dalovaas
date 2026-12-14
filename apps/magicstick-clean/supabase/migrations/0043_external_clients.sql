-- Dec 14, 2026: clients who come from OUTSIDE the site (HomeStars, Facebook, phone, word of mouth).
-- They are quote_requests rows with source = 'external', so every automatic email already
-- works for them (confirmation, day-before reminder, thank-you + Google review, unpaid reminder).
-- Two new emails: payment request after the job, and a "do it again?" follow-up.
alter table quote_requests drop constraint if exists quote_requests_source_check;
alter table quote_requests add constraint quote_requests_source_check
  check (source = any (array['quote', 'booking', 'partner', 'external']));
alter table quote_requests
  add column if not exists origin text check (origin is null or char_length(origin) <= 60),
  add column if not exists lead_cost_cents integer check (lead_cost_cents is null or lead_cost_cents >= 0),
  add column if not exists payment_request_at timestamptz,
  add column if not exists rebook_sent_at timestamptz;

-- Pause/intro settings for the two new emails.
alter table automation_settings drop constraint if exists automation_settings_kind_check;
alter table automation_settings add constraint automation_settings_kind_check check (kind = any (array['receipts','job_sheets','reminders','thanks','unpaid','confirmations','deposit_receipts','deposit_reminders','owner_deposit_alerts','invoices','balance_reminders','prospects','pay_request','rebook']));
