# Progress map (Magicstick Clean, apps/magicstick-clean) — see CLAUDE.md for full context

## [2026-12-01] Home hero from Lemtanz screenshot
- Did: replaced hero lede/contact line on index.html with new lede, 3 checks, badges (Google 5.0, Canadian), "Prefer to talk? Call or text" (keys home.hero.*, CSS at end of css/styles.css).
- Decisions: dropped "evening and weekend options" (unverified); "Rated 5.0 on Google" (1 real review, never "reviews" plural).
- Next: OPEN — rebuild location pages in Molly Maid style (owner answers: price hidden but copy the form; owner HAS liability insurance → may say "insured"; story block "created by Louis and Dama, since 2005" + logo-only team graphic, no faces; redo Ottawa/Gatineau/Clarence-Rockland + new Orléans page). quote.html already has bedrooms/bathrooms/home type/pets; missing only an "extras" group + summary. Confirm the "since 2005" claim is true before publishing.

## [2026-12-01] Location pages, Molly Maid style
- Did: rebuilt location-{clarence-rockland,ottawa,gatineau}.html + new location-orleans.html (hub card in locations.html, sitemap). Generator logic is one-off; keys are loc.* in js/i18n.js; CSS "Location pages" at end of css/styles.css.
- Decisions: owner confirmed "created by Louis and Dama, since 2005" and has liability insurance (cards say "Insured", never "bonded"). Logo-only team graphic, no faces. Price stays hidden.
- Next: quote.html "extras" group + summary card (Urban Mop-style form, price hidden) — not done.

## [2026-12-01] Site-wide motion
- Did: js/page-motion.js (scroll fade-up with stagger) + CSS "Site-wide motion" at end of css/styles.css (floating bubbles on dark bands, card lift). Added to 20 pages after site-enhancements.js; skipped index (own animations), quote/pay/book/account/admin.
- Decisions: owner chose "animations of my site" and calm form/payment pages. Disabled with reduced motion; content stays visible without JS.

## [2026-12-01] Quote form: extras + live summary (Urban Mop-style, price hidden)
- Did: quote.html extras chips + #quoteSummary; js/quote.js adds "[Extras: …]" line to the message (no backend change) and a live summary IIFE at the end; CSS at end of css/styles.css; keys form.extra*/form.summary*.
- Not verified: end-to-end submit (human-check blocks headless test); summary rendering verified.

## [2026-12-02] Price list page (UrbanMop-style)
- Did: prices.html + js/prices.js (rate read live from services id=standard, discounts 12.5/10/5%), footer link on 15 pages, sitemap, keys prices.*.
- Decisions: owner explicitly overrode "no prices on the site". UrbanMop's booking form was down (maintenance) so only their public price list was copied: $47 weekly / $50 biweekly / $52 monthly / $55 one-time, 3 h minimum.
- Open: weekly/biweekly/monthly rates fall below the owner's $39.50/h floor (base is 39.50). Fix = raise Standard rate in the dashboard.

## [2026-12-02] Dashboard full width on PC
- Did: removed the 1440px caps (admin.html line ~54 inline style, .dash-shell in css/admin-dashboard.css); KPI grid auto-fit on wide screens (admin-widgets.css).

## [2026-12-02] Pricing policy by booking type (prices.html)
- Did: table of rates per booking type (live from services table via js/prices.js data-svc), recurring/one-time/cancellation (48 h, 50% fee)/guarantee (24 h re-clean, 72 h damage)/good-to-know, adapted from UrbanMop terms. Keys pp.*.
- Note: cancellation fee, 24/72 h windows copied from UrbanMop at the owner's request; owner has not set her own numbers.

## [2026-12-02] Discount rule: no stacking
- Rule: first standard clean = 20% off the one-time rate (existing, quote-pay/book); from visit 2 the recurring rate (12.5/10/5%) applies; never both. Written on prices.html (pp.firstTitle/Text/Ex, live example from the services rate).

## [2026-12-02] First-clean discount 20% -> 15%
- Did: site texts (i18n, promo bar, popup, prices page), js/book.js (x0.85), admin calculator default 15, quote-pay FIRST_CLEAN_DISCOUNT 0.15 (DEPLOYED v7), tests updated (126 pass), CLAUDE/GUIDE/STRATEGIE docs, DB rows (ai_knowledge owner/client, 2 plan_tasks) updated.
- NOT deployed yet: edge functions submit-form (lead email still says 20% until redeployed) and owner-agent (Bulle prompt still says 20%). Code already changed in repo; deploy with mcp__Supabase__deploy_edge_function (full files: index.ts + guard.ts / index.ts + logic.ts).

## [2026-12-02] Standard-cleaning options + email redesign
- Options (service_addons: oven, fridge, cabinets, baseboards, windows/window, walls/room, laundry/load, pet) on book.html (checkboxes + qty, total live) and prices.html; quote-pay v8 prices them server-side (not discounted, each once, qty<=20). Test added (127 pass). Migration 0040 = revoke anon writes only.
- Emails: assets/images/logo-email.png regenerated from favicon.svg (violet check); send-auth-email v12 redesigned (violet bar, bilingual FR line, logo from magicstickclean.ca).
- Sender avatar in inboxes cannot be set in code (needs BIMI + paid VMC, or a Google Workspace account photo) — told the owner.
- Still pending: redeploy submit-form (lead email says 20%) and owner-agent (prompt says 20%) — code already says 15%.

## 2 déc 2026 — rabais 15 % partout
- submit-form (v14) et owner-agent (v2) publiés : les courriels de prospects et Bulle disent 15 %. Plus rien en attente.
- Accueil et devis allégés : ticks violets style Nike, scrim plus foncé, retrait du badge Canada et de « Prefer to talk » ; quote.html sans avis ni cartes latérales (3 pastilles), résumé lisible en thème clair/sombre.
- Barre violette : défilement animé « 15 % off » + « Fièrement canadien » (marquee, pause au survol, sans animation si mouvement réduit).
- Devis : rabais affichés par fréquence (15 % 1er ménage, 12,5/10/5 %), pastilles extras lisibles en thème sombre, vérification « je ne suis pas un robot » refaite style Turnstile (case carrée, « Success! »).
- Clean Express : page express.html (55 $/h Standard, 65 $/h Grand ménage ; autres services à 55 ou 65), formulaire via submit-quote (message « CLEAN EXPRESS »), bouton ⚡ dans le menu de toutes les pages, sitemap. Prix par service dans data-rate de express.html.
- Express ajouté en base (0041 : services express-standard 55 $/h, express-deep 65 $/h, modifiables dans Réglages → Services ; express.js les lit). Lisibilité : carte prix sombre et textes du haut de la page devis renforcés.
- Bouton Clean Express : grand pill animé (dégradé orange→rose→violet, pulsation, reflet, éclair) juste avant « Get a quote » dans le menu du haut (28 pages) ; ligne de menu mobile en bannière.

## 14 déc 2026 — adaptation après la conversation Gemini (premiers vrais clients, HomeStars)
- Prix en base (0042) : Standard 48,80 $/h, Grand ménage 58 $/h, Déménagement 62 $/h (3 h min., 15 % 1er ménage). Les rabais récurrents restent au-dessus du plancher 39,50 $.
- Aucune TVH facturée (petit fournisseur) : textes « taxes en sus » remplacés par « aucune TVH, prix final » (prices, pp.intro, book, express).
- Barre violette : ligne de Noël (1–24 déc.). Mon plan : 2 tâches (avis Google cliente Ottawa, seuil 30 000 $ TPS/TVH).
- Clients hors site (migration 0043) : source `external` + `origin` + `lead_cost_cents`, carte « Nouveau client venu de l’extérieur » dans Commandes (admin.html/admin.js), mêmes courriels auto que les autres commandes. 2 nouveaux courriels (automations v6) : `pay_request` (1 h après « terminé » si impayé) et `rebook` (3 semaines après un ménage payé, ponctuel). Bulle (owner-agent v3) connaît tes situations réelles (retard, impayé, plainte, avis, pas de TVH).
- RESTE : transfert automatique des courriels (HomeStars → site) = adresse de réception Resend + DNS (MX) à faire par la propriétaire ; fonction `inbound-client` à écrire ensuite.
- Réception des courriels transférés (14 déc.) : fonction `inbound-client` (publiée, v1), migration 0044 `inbound_emails` (SQL À APPLIQUER : le serveur Supabase a expiré, voir le fichier), carte « Courriels transférés à vérifier » dans Commandes. Config restante côté propriétaire : adresse de réception Resend (<id>.resend.app, sans DNS), webhook email.received → /functions/v1/inbound-client, secrets RESEND_WEBHOOK_SECRET (+ OWNER_FORWARD_FROM si elle transfère depuis une autre adresse que OWNER_EMAIL).
- 14 déc. (2e conversation Gemini) : grand ménage inclut four/frigo/plinthes ; extras à part (sous-sol, plafonds, éraflures) ajoutés au formulaire de devis ; temps maison 4 chambres (4–5 h régulier, 7–9 h grand ménage, 2 personnes) sur prices/book ; calculatrice grand ménage ×1,75 ; connaissances Louis/Bulle mises à jour (ai_knowledge), owner-agent v4 (notes 6000 car.).
- Prix des extras comparés à la concurrence (0045) : four/frigo/plinthes 45 $, armoires 60 $, fenêtres 7 $, ventilateurs 15 $/pièce, sous-sol 60 $, éraflures 45 $, poils 25 $ ; visibles sur prices.html.
- Réception des courriels transférés TESTÉE de bout en bout (14 déc.) : compte Resend « Magicstick clean » (domaine magicstickclean.ca), webhook email.received → inbound-client (v3), adresse leads@zileutro.resend.app (n'importe quel préfixe), secrets RESEND_WEBHOOK_SECRET + OWNER_FORWARD_FROM posés. Expéditeurs acceptés : OWNER_FORWARD_FROM ou @magicstickclean.ca.
- Bulle : réponses propres (v6) — le bloc d'actions mal formé (« `` json », titre « Proposed action », --- ) est maintenant caché ; italique *texte* géré dans le panneau ; consigne de format renforcée dans le prompt.
- Réservation sur téléphone : options (extras) alignées, prix à droite, plus rien de coupé (CSS book-option).
- Pages réservation / devis / express : tout centré, police serif du site (Instrument Serif) partout, notes lisibles (plus de texte blanc sur blanc), options en 2 lignes (nom puis prix).
- 3e lecture Gemini (15 déc.) : ménage fait par UNE personne (maison 4 ch./3 sdb : 5 h régulier, 8–9 h grand ménage), sous-sol 60 $ confirmé ; messages sans « thank you » générique ni pression ; politique de paiement SANS chèques (Interac, carte, comptant) + signaux d'arnaque notés pour Bulle/Louis (ai_knowledge) ; prices.html mis à jour (pp.good6/7).
- Politique de paiement précisée : pas de chèque pour les particuliers ; les entreprises peuvent payer par chèque (prices.html, ai_knowledge Louis/Bulle, CLAUDE.md).
- Formulaires : tout rentre dans la carte (grilles minmax), textes plus foncés, pastilles et zones photo centrées.

- 2026-12-15 Vitesse: video hero 2.6 Mo -> 1 Mo (hero-proof-v3.mp4), chargee apres le load et seulement si visible/connexion correcte (poster sinon); foam-band.webp 418->141 Ko; images sous le pli en lazy; Cache-Control dans vercel.json.

- 2026-12-15 i18n: 765 cles admin.* deplacees dans js/i18n-admin.js (charge seulement par admin.html); i18n.js 258 -> 176 Ko pour le public. Outils tools/*.mjs lisent les deux fichiers.

- 2026-12-15 Recherche IA: llms.txt remis a jour (vrais tarifs, 15%, express, extras, paiement), prix ecrits dans le HTML de prices.html (les robots IA ne lancent pas le JS), JSON-LD priceRange/paymentAccepted/knowsAbout. Achat de faux avis Google refuse (interdit).

- 2026-12-15 Mot avis Google: print/mot-avis-google.pdf (4 cartes par page Letter, QR vers le lien d avis). Test live: 25 pages OK.

- 2026-12-15 SEO moteurs: meta robots (max-image-preview), theme-color, og + JSON-LD Service pour book/express; mot avis Google + QR dans print/mot-avis-google.pdf (QR verifie).

- 2026-12-16 Gemini #4: ai_knowledge client (EN) + owner (content_fr) mis a jour (petit appartement, stationnement, acces, avis, ton), owner-agent v7 (fenetre des notes 6000 -> 9500). Rabais 15% NON retire du site (a confirmer avec elle).
## [2026-12-15] "since 2005" removed from location pages
- Did: removed every "since 2005 / depuis 2005" claim (location-{clarence-rockland,ottawa,gatineau,orleans}.html + loc.story / loc.whyTitle / loc.card4.t in js/i18n.js). Now "based in Rockland / basée à Rockland", "Trusted by local homeowners", "Locally owned / Entreprise locale".
- Decisions: owner asked on Dec 15 to remove "since 2005" (supersedes the Dec 1 note). Do not put a founding year back without asking her.
- [2026-12-15] Owner corrected the founder name to one name: "created by Louis Dama" / "créée par Louis Dama" (not "Louis and Dama", not "Louis" alone). 4 location pages + i18n.js.

## [2026-12-16] Ottawa section + FAQ on post-construction and Airbnb pages (owner asked, "optimise pour les IA / GEO")
- Did: service-post-construction-cleaning.html and service-airbnb-cleaning.html get an Ottawa/Orléans section (2 paragraphs) + 5-question FAQ before the closing H2, keys pcx.* / abx.* in js/i18n-content.js (EN/FR), FAQPage JSON-LD in <head>, Orléans added to areaServed.
- Decisions: only facts already on the site or in llms.txt (rates $50/h post-construction, $39.50/h Airbnb, 3 h min, no HST, laundry $25/load, 24 h re-clean, same-day reply). No unconfirmed neighbourhoods or delays. If a rate changes in the dashboard, update pcx.a1 / abx.a1 and the FAQPage JSON-LD too (they are static).

- 2026-12-16 Rabais 15% jamais pour clients HomeStars (calculateur admin 0% par defaut, Louis/Bulle informes). Site public inchange.
- 2026-12-21: Standard Cleaning page: section 'What's not included' (EN/FR); Louis/Bulle notes: safety limits, own products, no 'before tax'.
- 2026-12-21: Terms rewritten (48h/50% cancellation, 3h min, no HST, extras, cheques, parking, 24h re-clean, 72h damage); FAQ + llms.txt + Louis/Bulle aligned.
- 2026-12-21: Terms s2: 15% first-cleaning offer (direct clients only, one per household, not Express/third-party).
- 2026-12-21: book.html: choose standard/deep/move-in-out/airbnb and pay online (quote-pay v10); prices.html: Express + outdoor rows; llms/Louis/Bulle aligned.
- 2026-12-21: Terms s4: removed 'insurance coming soon' claim.
- 2026-12-21: Audit in Chromium: dark-theme fixes (price cards, booking options, trust strip, express points, cookie link).
- Dec 23: fixed stretched 'not a robot' box (label display:block on form pages); real CAPTCHA (Turnstile) needs owner's site key + secret
