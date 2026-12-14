-- Dec 14, 2026: emails the owner forwards to her Resend receiving address
-- (<id>.resend.app, no DNS needed) arrive through the `inbound-client` function.
-- Each one is kept here with a best-guess reading (name, phone, email, address, origin),
-- and the owner confirms in the dashboard: nothing becomes a client by itself.
create table if not exists inbound_emails (
  id uuid primary key default gen_random_uuid(),
  resend_email_id text not null unique,
  from_email text,
  subject text check (subject is null or char_length(subject) <= 300),
  body_text text check (body_text is null or char_length(body_text) <= 20000),
  guess jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'imported', 'dismissed')),
  created_at timestamptz not null default now()
);
alter table inbound_emails enable row level security;
create policy "admins manage inbound emails" on inbound_emails for all to authenticated
  using (exists (select 1 from admin_users where id = auth.uid()))
  with check (exists (select 1 from admin_users where id = auth.uid()));
grant select, update, delete on inbound_emails to authenticated;
