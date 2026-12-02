# Carnet du propriétaire — idées et consignes à réaliser

Ce carnet garde tout ce que le propriétaire (Sofiene) demande de **noter** pour plus tard. Il fait foi pour la
phase de finalisation du site (Codex, Antigravity, Claude ou tout autre agent) : lire ce carnet avant de commencer,
cocher une idée seulement quand elle est livrée, et ne jamais effacer une entrée (barrer ou marquer « fait » avec la date).
Règle : quand il dit « note ça », l'agent l'écrit **ici**, dans le dépôt, pas seulement dans la conversation.

## À faire

### 1. Igloo léger par défaut, « Augmenter la résolution » pour le super igloo — noté le 7 novembre 2026
- En dimension Glace, charger d'abord un igloo léger (glace simple, moins de cartes, pas de verre à transmission) pour que le site reste fluide.
- Un gros bouton à aura « Augmenter la résolution » fait apparaître le super igloo (verre à transmission, qualité complète).
- Le choix est retenu sur l'appareil. La lenteur devient un choix de la personne, jamais une surprise.

### 2. L'alter ego de Planète Kami — noté le 8 novembre 2026
- Créer l'opposé total de Planète Kami : d'un côté la version kawaii actuelle, de l'autre son contraire (look, caractère, façon de parler).
- **Détails à venir du propriétaire** : ne pas commencer avant de les avoir. À préciser : apparence, personnalité, ton, et comment on passe de l'une à l'autre.

### 3. L'atelier devient un vrai poste de travail professionnel, avec une IA qui aide Joanna dans son métier — noté le 8 novembre 2026
Pourquoi : Joanna a failli perdre son poste chez Ankama (Wakfu) parce qu'on la trouvait « trop lente », c'est-à-dire pas au rythme
du studio. Le propriétaire a gardé lui-même un emploi plus d'un an grâce à une IA qui l'aidait à traiter ses dossiers. Le site doit
l'aider à **réussir dans ses postes**, pas seulement à les trouver, et lui donner le niveau d'outillage d'une cheffe de studio.
- **Un espace « Mon travail » dans l'atelier** : Joanna y parle de ce qu'elle fait en ce moment (texte, voix, photo ou capture d'un plan,
  d'un personnage, d'une pose), et l'IA lui répond concrètement : comment faire faire telle action au personnage, poses clés, timing,
  spacing, intervalles, rig, découpage cut-out, organisation du plan, raccourcis Toon Boom Harmony, comment tenir le rythme du studio.
- L'IA peut **faire une proposition complète** (poses clés dessinées ou décrites, feuille d'exposition, planning du plan) comme référence
  d'excellence. Joanna ne copie pas, elle s'en inspire et garde sa manière : l'outil sert à montrer la voie et à gagner du temps.
- Elle doit pouvoir envoyer une **photo ou une capture** depuis son téléphone et recevoir des retours précis sur l'image.
- **La table de dessin et d'animation actuelle est trop basique (« niveau 1 »)** : la refaire au niveau des outils modernes.
- **Enquête à mener** avant de construire : quels outils utilisent aujourd'hui les meilleurs studios d'animation 2D (Ankama, Xilam,
  Cartoon Saloon, Studio Mir, Netflix Animation…) en 2026 : logiciels (Toon Boom Harmony, Storyboard Pro, TVPaint, Blender Grease Pencil,
  Krita, Moho…), outils d'IA d'aide à l'animation (intervalles, nettoyage, colorisation, références de pose), gestion de production
  (ShotGrid/Flow, Kitsu, ftrack), formats, résolutions. Mettre dans le site tout ce qui peut tourner dans un navigateur.
- **Ne jamais réduire l'ambition faute de matériel.** Pour chaque outil qui ne peut pas tourner dans un simple site, noter dans la
  section « Équipement à prévoir » ci-dessous ce qu'il faudrait (ordinateur dédié, carte graphique, licence, machine virtuelle avec un
  écran diffusé dans l'atelier, tablette graphique…), son coût approximatif et ce que ça débloquerait. Le propriétaire est prêt à investir.

## 24 novembre 2026 — Livre Magique : ambitions BÊTA (à réaliser)

Synthèse des échanges disponibles ; les anciens médias non accessibles restent à retrouver. Ne jamais copier les œuvres : extraire leurs principes et inventer nos propres créations. Toute référence doit recevoir source, date, média, observations, hypothèses, technique, licence, critères de réussite et lien de livraison. Aucun secret ni photo personnelle dans Git.

### 4. Genesis Zero et avatar
Monde 3D stylisé esprit Super Mario 64 DS, pas GTA photoréaliste. Joanna est la protagoniste et seule joueuse humaine envisagée ; le propriétaire reste absent de la fiction. Laboratoires, observatoire, archives, portails, capsules et fenêtres sur les créations. Veille emploi toujours immédiatement accessible.
Proposition : React Three Fiber/Three.js, GLB/glTF, chargement par zone, collisions simples, caméra troisième personne et option première personne, commandes tactiles/clavier, navigation accessible, LOD, textures KTX2, instancing, pixel ratio plafonné, mode sobre. Mesurer FPS, mémoire et chargement sur téléphone réel. Avatar personnalisable, ressemblance à partir de photos avec accord de Joanna : modélisation/reconstruction, retopologie, rig humanoïde, animations marche/course/idle et expressions ; stockage privé et suppression possible.

### 5. Incubation et archives vivantes
Dark Kami en capsule de laboratoire ; interaction ouvrant personnalité, pouvoirs, prototypes, projets futurs. La capsule évolue avec les livraisons réelles. Chaque incantation d'Astra, Claude ou autre agent produit rapport illustré, captures/vidéo si possible, commit/PR et exposition. Registre JSON versionné : mission_id, agent, modèle, date, état, résumé, médias autorisés, tests, limites, liens. Validation de schéma, historique append-only, changements depuis dernière visite ; aucun avancement fictif présenté comme réel. Auditer agents spécialisés GitHub, licences, dépendances et coûts avant réemploi.

### 6. Entités et rivalité
Planète Kami douce, innocente, affectueuse, kawaii ; voix française dynamique expressive, repli hors ligne, synchronisation expressions et parole. Dark Kami noir, masculin, blasé, sarcastique, grincheux, nonchalant, tsundere, compétent et secrètement attentionné ; pas terrifiant par défaut. Choix explicite d'interlocuteur. Expressions : bâillement long, clin d'œil, rougeur progressive, regard asymétrique/latéral, sourcil relevé, faux sommeil et respiration, sourire dissimulé, crise rose puis retour embarrassé. « C'EST LA TEMPÉRATURE DE MON ATMOSPHÈRE ! ». Peut se retirer si trop sollicité. First Contact, Crayon de Dark Kami (coach CV), Porte interdite. Machine à états, transitions interruptibles, mémoire relationnelle factuelle, audio de secours. Examiner PR #99, #100, #106, #108 avant réimplémentation.
Vidéo 1000305058.mp4 : POV Dark Kami tente d'expulser Kami ; le propriétaire confirme que le poursuivant rouge représente Dark Kami. Inspiration de rythme, énergie et impacts ; cinématique originale optionnelle, traces dans le laboratoire, capsule vide. Aucun blocage des fonctions utiles.

### 7. Living Spectrum
Source https://spectrum.nrly.fun/ ; nrlyco ; vidéo 1000305249.mp4 et captures 1000305251/1000305252.jpg. Publication : WebGL, dégradés temps réel, interaction audio réactive ; assistance Claude confirmée par commentaire. Three.js et GLSL exacts non confirmés. Réinventer : atmosphère pastel de Planète Kami, matière noire irisée de Dark Kami, énergie SoulSeed, transitions dimensionnelles.
Piste : shaders procéduraux, bruit multi-octaves, domain warping, gradients, tone mapping ; uniforms temps, pointeur, émotion, enveloppe audio et bandes via Web Audio AnalyserNode ; lissage temporel, résolution adaptative, pause hors écran, fallback CSS. Son sur geste utilisateur. Mesurer fluidité et chauffe.

### 8. Gravity Engine
Source https://www.instagram.com/sleepfopeace/ ; capture 1000305253.jpg et vidéo 1000305254.mp4. Description : comètes et deux portes invisibles, points de Lagrange, problème des trois corps. Interprétation L1/L2 plausible, code exact inconnu. Champs gravitationnels des planètes, perturbations de Dark Kami, portes révélées par particules, observatoire interactif.
Piste : problème circulaire restreint des trois corps en repère tournant, intégration à pas fixe RK4 ou méthode adaptée, conditions initiales reproductibles, contrôle de l'invariant de Jacobi dans le modèle idéal, gestion singularités/sorties, traînées via buffers circulaires, instancing/GPU, budget adaptatif et repli CPU. Distinguer science et fiction.

### 9. Civilization
Capture 1000305256.jpg et vidéo 1000305257.mp4, publication edmond.aouad.ia sur Emergence AI et dérive normative. Pistes à vérifier : https://github.com/EmergenceAI/Emergence-World et https://arxiv.org/abs/2606.08367 ; vérifier étude, versions, conditions et licence, ne pas généraliser les résultats à tous les modèles.
Entités avec mémoire, relations, activités, territoires, événements entre visites, collaborations et rivalités. Simulation événementielle à graine, état versionné, horloge virtuelle, objectifs et outils fictifs bornés, validation des actions, journal, quotas API ; règles locales pour activités ordinaires, LLM pour décisions rares. Séparer strictement fiction et administration réelle. Tester cohérence, reproductibilité, coût et désactivation.

### 10. Bibliothèque créative
Références antérieures à réexaminer : https://jiro.build/ ; https://land-book.com/ ; https://recent.design/ ; https://landdding.com/ ; https://fontinlogo.com/ ; https://github.com/heygen-com/hyperframes ; noms à retrouver précisément : remotion-skills, blender-mcp, gsap-skills, Liquid Glass. Axes : papier découpé multicouche, fibres, gouache mate, ombres de contact, lumière de table d'animation, low-poly dynamique, courbes lumineuses, animation par poses, tunnel récursif, Glace Sakura Nexus. Archives Zamasu, Nova5, Archipel, Empire des IA Libres, Nexus, Inscriber : retrouver ZIP originaux avant analyse détaillée. Vidéos 1080p : examiner les détails, ne pas reproduire les œuvres.

### 11. Fondations
Restaurer offres authentiques, fraîcheur, collecte/publication et chemins JSON ; compteurs France/villes réels. Protection serveur intégrale par mot de passe seul ; examiner PR #107 et #109, vérifier racine cPanel, sauvegarde, tests HTTP anonymes des routes et ressources, sessions et rollback. Aucun secret dans Git, aucun autre domaine affecté. Namecheap SSH via Termius Android ; OpenPhoneUse envisagé, OAuth ChatGPT bloqué, API Vercel/Kimi K3.1 Pro envisagée, compatibilité réelle non testée. Ne pas confondre Termius et accès direct ChatGPT. Ordre proposé : fondations utiles, salle explorable et registre, avatars/entités, effets procéduraux, société virtuelle. PR sans fusion automatique.

## Équipement à prévoir (à remplir pendant l'enquête du point 3)
| Outil visé | Ce qu'il faudrait | Coût approximatif | Ce que ça débloquerait |
|---|---|---|---|
| (à compléter) | | | |

## Fait
- (rien encore dans ce carnet)
