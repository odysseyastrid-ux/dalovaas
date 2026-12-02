-- Options for the Standard Cleaning (owner's request, Dec 2, 2026): visitors can already read the
-- active add-ons ("anyone can read active addons", migration 0003). This only makes sure they can
-- never write them. quote-pay recomputes option prices from this table with the service role.
revoke insert, update, delete on service_addons from anon;
