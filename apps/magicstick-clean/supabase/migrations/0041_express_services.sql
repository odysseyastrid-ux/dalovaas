-- Clean Express (Dec 2, 2026): same-day urgent cleaning, fixed rates the owner
-- can edit in Settings -> Services. 3-hour minimum, never discounted.
-- express.html reads these two rows (falls back to $55/h and $65/h).
insert into services (id, name, name_fr, description, description_fr, base_price_cents, deposit_cents, duration_minutes, active, sort_order, first_booking_price_cents) values
('express-standard','Clean Express (Standard rate)','Clean Express (tarif Standard)','Same-day urgent cleaning, Standard rate. 3-hour minimum, never discounted.','Ménage urgent le jour même, tarif Standard. Minimum 3 heures, jamais de rabais.',16500,0,180,true,20,0),
('express-deep','Clean Express (Deep rate)','Clean Express (tarif Grand ménage)','Same-day urgent cleaning, Deep rate. 3-hour minimum, never discounted.','Ménage urgent le jour même, tarif Grand ménage. Minimum 3 heures, jamais de rabais.',19500,0,180,true,21,0)
on conflict (id) do nothing;
