# Livre Magique — nouvelles pages du 28 novembre 2026

Extension du [Carnet du propriétaire](CARNET_DU_PROPRIETAIRE.md). Sources : dix photographies du manuscrit communiquées le 28 novembre (vues répétées d'une même feuille), et discussion du propriétaire sur les simulations professionnelles et le matériel physique. Transcription des passages lisibles ; images originales non incluses dans ce commit. Les noms techniques et architectures ci-dessous sont des propositions, non des réalisations.

## I — L'Élection des intelligences

Le manuscrit demande un agent IA qui se renseigne en permanence sur les derniers modèles et classements/benchmarks. Il cite Claude Fable, Opus, Astra, Codex, OpenAI, Antigravity, Google AI Pro, Gemma (lecture à confirmer), Kimi et d'autres. Sources et outils envisagés : GitHub, Venice, Perplexity, plugins de recherche, MCP. Distinguer modèles, produits, abonnements et environnements d'exécution.

Les cinq piliers du manuscrit :
- Créativité : « L'élu sera celui qui cherchera les nouvelles idées pour la BETA ».
- Réflexion : interlocuteur pour discuter de problèmes complexes et rechercher des solutions pour EAL ou KAMI.
- Longévité : modèle avec lequel discuter H24.
- Élitisme : « Que de la qualité ++ ».
- EGO : « Celui qui est sûr d'être le TOP 1 ».

Le dessin associe identité, agent IA, modèle choisi et habitant du château ; il mentionne aussi candidatures, news et opportunités. Ne pas inventer de sens aux traits graphiques ambigus.

### Proposition : Observatoire des intelligences
Veille quotidienne configurable, sources datées, versions exactes, benchmarks indépendants et épreuves propres à KAMI. Classements séparés par pilier, disponibilité réelle, quotas et coûts ; résultats inconnus signalés. EGO conserve sa signification originale ; évaluer séparément ambition, qualité démontrée et calibration, sans assimiler assurance à exactitude. Aucun classement fictif. Registre historique et recommandation de succession, changement de moteur soumis aux droits et ressources disponibles. Identité et mémoire des habitants indépendantes du moteur ; conserver la provenance des contributions. L'orchestrateur réutilise les agents et workflows de Claude, Astra et Gemini sans écraser les originaux.

## II — VirtuoSimulator Réel

Consigne du propriétaire : depuis une annonce, ouvrir une dimension reproduisant les locaux de l'entreprise et le déroulement du travail. Des agents recherchent des images et vidéos autorisées, reconstruisent les lieux et transforment les missions observées en exercices interactifs avec consignes et outils correspondants. L'utilisatrice expérimente le métier avant d'y aller, avec l'atelier professionnel KAMI.

### Architecture proposée
- Collecte de sources publiques autorisées ou fournies avec consentement ; registre URL, date, droits, éléments observés et incertitudes.
- Reconstruction Blender/GLB, photogrammétrie ou Gaussian Splatting si les références le permettent ; Three.js pour le navigateur, Godot pour expériences jouables. Les zones non documentées restent explicitement reconstituées ou fictives. Pas de promesse de fidélité parfaite à partir de quelques images.
- Agents analyste métier, analyste vidéo, architecte 3D, maître des outils, concepteur d'épreuves et vérificateur de provenance. Personnages professionnels fictifs, sans usurper l'identité d'employés.
- Exercice : brief, références horodatées, matériel, livrable, critères de réussite, retour et variantes. Les consignes non observées sont marquées pédagogiques. Aucun envoi à l'employeur.
- Relier à Mon travail, Table lumineuse, Retouche PSD et coaching ; logiciels Harmony, TVPaint, Blender, Kitsu selon disponibilité et licences. Ne pas prétendre que les outils étudiés sont déjà installés.
- Premier prototype proposé : une pièce, un poste, une mission d'animation, un résultat exportable. Réutiliser les PR #117, #119, #121 après lecture et contrôle de compatibilité. Ne pas modifier le catalogue ni l'Original.

## III — Nexus Bridge

Consigne du propriétaire : permettre l'utilisation du matériel de la vraie vie dans le site, avec un connecteur synchronisant les appareils physiques et les outils virtuels.

### Architecture proposée
Pointer Events pour stylet, pression et inclinaison ; WebHID/WebUSB/Web Bluetooth selon support et autorisation ; connecteur local facultatif pour pilotes et logiciels natifs ; WebSocket pour événements, WebRTC pour écran partagé volontairement, OpenXR en extension. Adaptateurs par appareil et logiciel, calibration, horodatage, reconnexion, mesure de latence et mode hors ligne. Le poste virtuel peut afficher une application réelle autorisée sans prétendre réimplémenter son logiciel ni contourner sa licence. Permissions explicites et révocables, appairage authentifié, accès local minimal, aucun contrôle distant implicite, aucun enregistrement automatique ni transmission de fichiers professionnels sans consentement.

Premier prototype proposé : stylet physique vers table virtuelle, pression et tracé synchronisés, puis import/export de livrable local. Mesurer latence et fidélité sur matériel réel avant de promettre une synchronisation parfaite.

## IV — Ordre de reprise
1. Préserver les archives et les branches de chaque intelligence ; lire AGENTS.md, JOURNAL.md et le carnet historique.
2. Mettre en place l'Observatoire en lecture seule et son registre de preuves ; ne pas lancer de dépenses.
3. Construire un prototype Nexus Bridge avec permissions minimales.
4. Relier une simulation professionnelle à une annonce et à l'atelier, sans modifier les données d'emploi.
5. Présenter une expérience jouable, preuves et limites ; sauvegarder sur branche dédiée, PR sans fusion automatique.

Statut de toutes ces pages : idées et spécifications à réaliser. Aucun déploiement, aucune installation, aucune veille activée par ce document. Les consignes historiques d'EGO en dehors du manuscrit restent à retrouver. Le propriétaire garde le choix des noms définitifs et des priorités de réalisation.
