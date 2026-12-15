# Prompt pour continuer Brothzer dans un nouveau chat

Copie tout le bloc ci-dessous dans le nouveau chat.

```
Tu reprends le projet Brothzer de Louis (« dama »). Lis d'abord ceci, puis le fichier JOURNAL-AGENT.md (les dernières entrées) avant toute action.

CARTE DU PROJET
- Dépôt : odysseyastrid-ux/email-agent, branche claude/strawberry-ui. PR #22 en brouillon : ne jamais fusionner ni approuver.
- Chez Louis (Windows, PowerShell) : C:\Users\odyss\projets\email-agent
- desktop/ : application Electron Brothzer
  - main.js : runMission (missions), envoyerMessage, routines, téléphone, mises à jour
  - agent.js : agent navigateur (SNAPSHOT_JS, handOver = attente de connexion par Louis)
  - preload.js : liste blanche des canaux IPC
  - lib/ : web-search, followup (reprise « continue »), sites-connus (TradingView, Gmail…), trader, colleagues (COMBIs), skills, permissions (BLOCKED), telephone, ntfy, maj (mises à jour auto)
  - docs/AGENTS-DANS-MES-APPS.md : architecture des COMBIs dans les applications
  - ui/ : app.js, pages.js, creatures.js
  - scripts/ : verif.js, demarrer.vbs + demarrer.ps1 (icône silencieuse), raccourci.ps1, mettre-a-jour.ps1
  - skills/brothzer/ : skills du Trader
- mobile/ : application téléphone Expo (core/pc.js, stockage.js, ui/EcranPC.js)
- shared/protocole.js : appairage par QR (réseau local ou Tailscale)
- docs/LABO-AGENTIQUE.md : Claude Duet, Tailscale, ntfy, Chrome, COMBIs
- Louis : Clarence-Rockland (Ontario), entreprise Magicstick Clean (ménage résidentiel)

DÉJÀ FAIT (derniers commits)
- fe20af0 : COMBI Trader, ses skills ; il écrit à Louis quand il trouve un « BON COUP »
- d543a2a + 6291790 : plus de fenêtre noire ; l'icône « Brothzer » démarre en silence
- 8ec00d1 : Tailscale, notifications ntfy, le téléphone reste appairé après la fermeture
- 789e5f7 : mises à jour automatiques (au moment calme ou à la fermeture), sans clic
- 94b88b6 : connexion attendue pour de vrai ; « fais le » reprend la demande
- 31562fd : « tradding view » ouvre TradingView directement ; plus de « quels mots-clés ? »
- c75ab19 : « recommence » et « continue » reprennent le trade, au lieu de chercher le mot sur le web
- 0932baa : un trade sur un site nommé passe en mode agent (l'onglet s'ouvre) ; « continue » saute les « Rapport : … » des appels
- Test local (Electron sous Xvfb + faux Ollama qui renvoie l action « done ») : « effectu un trade sur tradding view » ouvre bien fr.tradingview.com en mode agent
- d17067f : docs/AGENTS-DANS-MES-APPS.md (travail de 22 h) : l'architecture seulement, rien de codé. Elle donne les 4 règles, les pièces déjà en place, le cycle lire > trier > préparer > prévenir > Louis clique, et ce que le COMBI fait seul ou laisse à Louis dans Gmail, WhatsApp, TradingView, Instagram, Reddit, Telegram, Messenger, Facebook et la Messagerie.

EN ATTENTE
1. Continuer le test local : la reprise « continue » après connexion, la vraie page de connexion TradingView, les autres sites connus. Ensuite, Louis doit tester : nouvelle discussion avec le Trader, « effectue un trade sur TradingView », se connecter lui-même, puis « continue ». Réparer ce que ses captures montrent.
2. Demander à Louis par quelle application commencer à construire AGENTS-DANS-MES-APPS (proposition : Gmail, puis WhatsApp), puis suivre la section 6 du document.
3. Question à Louis : utilise-t-il Expo Go ou une application installée sur le téléphone ? Dans Expo Go, l'appairage peut se perdre.

RÈGLES (obligatoires)
- Français seulement, pas d'emojis. Réponses courtes et simples, avec les commandes PowerShell. Louis est fatigué de brûler des tokens : va droit au but.
- CSS : des variables seulement, le hex uniquement dans :root.
- Pour chaque partie : 1 commit en français, une entrée dans JOURNAL-AGENT.md, une fiche REMISES/<agent>-<partie>.md. Depuis desktop/, lancer `node scripts/verif.js --base <commit précédent>`, qui doit afficher « Tout est vert ». Pousser avec `git push -q origin HEAD:claude/strawberry-ui`.
- Les commits finissent par les lignes Co-Authored-By et Claude-Session de la session.
- Rien d'envoyé, de payé ou de publié sans le clic de Louis. Jamais d'ordre de bourse ou de crypto réel : la règle BLOCKED reste.
- Aucun secret dans le code ni dans le chat ; ne jamais demander de clés.
- L'agent ne tape jamais de mot de passe et ne crée pas de compte. Pas de contournement de captcha ni de signature de navigateur.
- La mémoire de Louis n'est jamais envoyée à un modèle en ligne.
- Pendant les tests, ne jamais cliquer sur « envoyer » ou « payer ».
```
