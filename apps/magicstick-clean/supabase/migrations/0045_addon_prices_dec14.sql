-- Dec 14, 2026: extras priced against published competitor ranges (Ottawa / Canada, 2026):
-- oven $25-50 (HomeStars $40-50), fridge $25-45, baseboards whole home $30-70, interior windows $5-10 each,
-- cabinets (emptied) $40-90, ceiling fans $10-20 each, laundry $20-30/load, pet-hair pass $20-40.
-- Basement and floor scratch/scuff have no published competitor price: priced from ~1 h at the owner's rate.
update service_addons set price_cents = case id when 'inside-oven' then 4500 when 'inside-fridge' then 4500 when 'baseboards' then 4500 when 'inside-cabinets' then 6000 when 'pet-premium' then 2500 end
 where id in ('inside-oven','inside-fridge','baseboards','inside-cabinets','pet-premium');
insert into service_addons (id, name, name_fr, price_cents, unit, active, sort_order) values
('ceilings-fans','Ceiling fans & light fixtures','Ventilateurs de plafond et luminaires',1500,'room',true,90),
('basement','Basement','Sous-sol',6000,'flat',true,91),
('floor-scuff','Floor scratch & scuff detailing','Éraflures et marques sur les planchers',4500,'flat',true,92)
on conflict (id) do nothing;
