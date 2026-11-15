# AGENTS.md — Règles communes du projet « Kami », la veille emploi de Joanna Albert

Ce fichier est lu automatiquement par **Codex** (GPT-6 Astra / GPT-6.1 Sol) et par **Antigravity** (règles de workspace).
Les deux agents travaillent dans **le même dossier** : `C:\Users\jawad\Documents\joanna-albert-site`.

## 1. But du produit
Site privé de veille emploi pour Joanna, organisé en **3 spécialités** :
1. Animatrice 2D cut-out
2. Chara Layout / Posing artist
3. Technicienne vidéo mapping

Le robot **trouve, trie, note et présente** les offres (France + Europe). **Il ne postule jamais.**
Joanna lit, corrige son CV, puis candidate elle-même à la main.

Spécification complète : `docs/MISSION.md`. Sources autorisées : `docs/SOURCES.md`.

## 2. Interdits absolus
- Aucun envoi d’e-mail, de formulaire ou de candidature, même en « mode test ». Aucun bouton « Postuler » qui envoie quoi que ce soit.
- Le serveur du site ne lit jamais LinkedIn, Facebook, Indeed ni Glassdoor lui-même (conditions de ces sites, adresses de serveur bloquées) : leurs annonces arrivent par les **alertes e-mail**, l’**import manuel** ou le robot local ci-dessous.
- **Comptes personnels (décision de l’utilisateur, 24 octobre 2026)** : un robot sur l’ordinateur de l’utilisateur peut lire, depuis ses propres comptes déjà connectés à la main, les offres qu’il y verrait (HelloWork, Welcome to the Jungle, Indeed, LinkedIn…), en connaissant le risque de restriction de compte. Lecture seule, rythme humain, une passe par jour, arrêt au premier captcha ; aucun mot de passe tapé ni gardé, aucun cookie dans Git. Voir `docs/PASSATION_COMPTES_ASTRA.md`.
- Ne jamais deviner une adresse e-mail ou un contact. Afficher seulement ce qui est publié dans l’annonce.
- Ne jamais inventer de compétences pour Joanna. Le profil vient uniquement de `profil/joanna_profil.yaml`.
- Aucune clé API, aucun mot de passe, aucun cookie dans le code ou dans Git. Secrets uniquement dans `.env` (ignoré par Git). Modèle : `.env.example`.
- Ne pas modifier `reference/` : c’est une copie en lecture seule du site existant « Sofiene Job ».
- Ne pas développer à partir de `design/versions/v1-originale/` ni de `archives/v1-kit-original-2026-10-07.zip` : ce sont des archives en lecture seule, contenant l’ancienne formulation avec dédicace. Elles ne servent qu’à comparer les idées graphiques ; les règles et prompts courants font autorité.
- Ne pas supprimer de fichiers hors du projet. Ne rien installer globalement sans le noter dans le journal.

## 3. Coordination entre les deux agents
- **Un seul agent travaille à la fois.** Si `docs/JOURNAL.md` indique une étape « EN COURS » d’un autre agent, s’arrêter et le signaler.
- Au début de chaque tâche : lire `AGENTS.md`, `docs/JOURNAL.md`, `docs/CARNET_DU_PROPRIETAIRE.md` (idées et consignes notées par le propriétaire, à réaliser), puis exécuter `git status`. Si l’arbre n’est pas propre, le signaler avant de modifier quoi que ce soit.
- À la fin de chaque tâche :
  1. ajouter une entrée dans `docs/JOURNAL.md` (date, agent, modèle, ce qui a été fait, tests lancés et résultats, ce qui reste) ;
  2. faire un commit Git clair : `etape-0X: <résumé>`.
- Ne jamais réécrire l’historique Git (`push --force`, `reset --hard` interdits).
- Répartition :
  - **Codex** : architecture, collecteur, scoring, tests, sécurité, audit final.
  - **Antigravity** : interface, design, contrôle visuel dans le navigateur (desktop + mobile).
  - Chacun peut corriger un bug bloquant dans la zone de l’autre, à condition de l’écrire dans le journal.
- **Parcours alternatif autorisé : Claude seul dans Antigravity.** Si le lancement se fait avec `PROMPTS/00_CLAUDE_OPUS_ANTIGRAVITY_SITE_COMPLET.txt`, Claude assume séquentiellement les fondations, le score, l’interface et les tests dans ce même dossier. Les phases de ce prompt remplacent alors l’exigence « Codex étape 01 d’abord » du plan historique ; aucune tâche simultanée Codex/Antigravity. Ne pas attendre des vidéos de skills si elles ne sont pas encore jointes.

## 4. Pile technique (alignée sur le site de référence)
- Front : React 19 + Vite + Tailwind 4 + shadcn/ui, TypeScript strict (voir `reference/sofiene-job`).
- Collecteur : Node.js 22 + TypeScript, dans `collector/`, lancé par `npm run collect`.
- Données produites : `client/public/data/offres.json` (+ `sources_status.json`).
- Statuts de Joanna (« à regarder », « postulé à la main », « écartée ») : stockés dans le navigateur (localStorage) en V1.
- Tests : Vitest. Décision du propriétaire : quelques contrôles ciblés pendant les missions ; types, suite complète et build regroupés avant livraison/publication. Consigner les vérifications différées dans `../PLAN_PARTAGE.md`, sans les annoncer comme réussies. Ne pas multiplier les relances de CI.

## 5. Qualité attendue
- Interface en français, conçue d’abord pour iPhone. Identité visuelle : **`docs/DIRECTION_ARTISTIQUE.md` est obligatoire**. La planche active `design/planche-kami.html` correspond à la V2 orientée emploi ; elle sert de référence et ne doit pas être copiée telle quelle. Les deux états sont conservés sous `design/versions/` (V1 historique, V2 active).
- Priorité produit : **repérer vite les offres pertinentes, comprendre le score et retrouver les contacts publiés**. Le design de l’animation 2D est un langage graphique, pas le sujet principal de la page.
- Aucune dédicace ni signature personnelle (« fait par X pour Y », « pensé pour Joanna par Sofiene »), aucune tonalité romantique ou affective dans le site. Le pied de page donne seulement des informations utiles : fraîcheur des données, score indicatif, aucune candidature envoyée.
- Chaque offre affiche : titre, studio/entreprise, lieu, télétravail, contrat, date, source, **score %**, **points forts**, **éléments manquants**, contacts publiés et lien d’origine.
- Score explicable : on doit toujours pouvoir dire *pourquoi* une offre a 72 %.
- Si une source échoue, le site continue de fonctionner et affiche la source en erreur dans « Sources ».
- Barre de qualité « parfait » : voir la fin de `docs/DIRECTION_ARTISTIQUE.md`. Une étape d’interface n’est pas terminée tant que ce tableau n’est pas rempli dans le journal avec des valeurs mesurées.

## 6. Compétences (skills) partagées
- Codex et Antigravity lisent tous les deux `.agents/skills/`.
- Ordre de priorité : `AGENTS.md` > `docs/MISSION.md` > `docs/DIRECTION_ARTISTIQUE.md` > compétences.
- Compétences actives : `kami-direction-artistique` (prioritaire) et `frontend-design` (officielle Anthropic, Apache-2.0).
- Toute nouvelle compétence (par exemple vue sur Instagram) doit d’abord passer les règles de `docs/SKILLS_EXTERNES.md`. On n’exécute jamais un script provenant d’une vidéo.
- Tenir à jour `MANIFEST.md` : ajouter une ligne pour chaque fichier créé ou modifié de façon importante.

## Plan partagé
Lire `../PLAN_PARTAGE.md` et `../CARNET_PROJET.md` avant chaque mission ; mettre à jour les statuts, preuves et point de reprise en fin de session.
