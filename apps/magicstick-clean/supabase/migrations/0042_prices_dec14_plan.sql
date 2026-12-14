-- Dec 14, 2026: owner's real rates after her first jobs (regular $48.80/h, deep $58/h,
-- move-in/out $62/h; 3 h minimum; first cleaning 15% off). The site reads these from services.
update services set base_price_cents = case id when 'standard' then 14640 when 'deep' then 17400 when 'move-in-out' then 18600 end
 where id in ('standard','deep','move-in-out');

-- Two small tasks for "Mon plan" (what happened in the last days).
insert into plan_tasks (id, phase, sort, due_on, minutes, repeat_days, title_fr, steps_fr, title_en, steps_en) values
('review-google-ottawa', 1, 20, '2026-12-14', 10, null,
 'Demander l’avis Google à votre cliente d’Ottawa',
 E'Elle a déjà laissé un avis 5 étoiles sur HomeStars\nEnvoyez-lui ce lien direct : https://g.page/r/CXlL7jiMiQp2EBI/review\nDites-lui qu’elle peut copier le même texte\nNe proposez jamais de rabais ou d’argent en échange (règle Google)',
 'Ask your Ottawa client for a Google review',
 E'She already left a 5-star review on HomeStars\nSend her this direct link: https://g.page/r/CXlL7jiMiQp2EBI/review\nTell her she can paste the same text\nNever offer a discount or money in exchange (Google rule)'),
('hst-threshold', 2, 21, '2027-01-04', 15, null,
 'Suivre le seuil de 30 000 $ (TPS/TVH)',
 E'Vous ne facturez pas la TVH tant que vous êtes sous 30 000 $ de revenus sur 4 trimestres\nNotez vos revenus du mois dans un chiffrier\nSi vous approchez 25 000 $, inscrivez-vous à la TPS/TVH avant de dépasser le seuil\nGardez vos reçus : frais HomeStars, essence, produits',
 'Track the $30,000 GST/HST threshold',
 E'You do not charge HST while under $30,000 over 4 quarters\nWrite down this month''s income in a spreadsheet\nIf you near $25,000, register for GST/HST before crossing the threshold\nKeep receipts: HomeStars fees, gas, supplies')
on conflict (id) do nothing;
