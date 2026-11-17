# KAMI STYLE VAULT — Bibliothèque des inspirations et du motion design

> **Collection de styles, références et outils pour les expérimentations de Kami, notamment la refonte BÊTA.**  
> Dernière revue des liens : **17 novembre 2026**.  
> **Statut : documentation uniquement** — aucune dépendance ni compétence externe installée par cette page.

[Inspiration web](#1-inspiration-web--5-références) · [Mouvement, vidéo et 3D](#2-animation-vidéo-et-3d--5-projets) · [Pistes BÊTA](#3-pistes-visuelles-pour-kami-bêta) · [Protocole](#4-protocole-avant-intégration) · [À compléter](#5-à-compléter)

---

## 1. Inspiration web — 5 références

| Ressource | Adresse | À observer | Piste pour Kami | Vérification |
|---|---|---|---|---|
| **Jiro** | https://jiro.build/ | Prompts, gabarits et composants de sites conçus avec l'IA | Structures de pages et idées de composants | Site consultable ; éléments **gratuits et premium** |
| **Land-book** | https://land-book.com/ | Galerie d'inspiration de sites et landing pages | Composition, rythme visuel, hiérarchie | Source identifiée ; contenu à revoir manuellement (accès automatisé restreint) |
| **Recent** | https://recent.design/ | Design web, interfaces, branding, motion, illustrations | Interactions fines, transitions, art direction | Site consultable |
| **Landdding** | https://landdding.com/ | Sélection de landing pages et modèles par catégorie | Écrans de bienvenue, présentation d'un monde | Site consultable |
| **Font in Logo** | https://www.fontinlogo.com/ | Index des typographies associées aux marques | Recherche de styles typographiques, sans copier de logo | Site consultable |

**Lecture de ces références :** elles apportent des *idées* ; elles ne donnent pas automatiquement le droit de réutiliser images, maquettes, polices ou marques. Vérifier les licences et les prix au moment de la récupération.

### Fiche de prélèvement pour une nouvelle inspiration

| Champ | À noter |
|---|---|
| URL de la page précise | Lien de la création, pas seulement du site galerie |
| Idée intéressante | Ex. profondeur des plans, bordure lumineuse, composition typographique |
| Dimension cible | Nuit, Glace, Sakura, Nexus, château de papier ou Planète Kami |
| Reconstruction originale | Comment reprendre le **principe** sans copier l'œuvre |
| Coût et licence | Gratuit, premium, réutilisation autorisée ou non vérifiée |
| Poids mobile | CSS/SVG, vidéo, Canvas, WebGL, 3D ; prévoir une version sobre |
| État | « inspiration », « prototype », « testé » ou « adopté » |

## 2. Animation, vidéo et 3D — 5 projets

| Projet | Dépôt officiel ou de référence | Capacité recherchée | Application potentielle | Statut d'intégration |
|---|---|---|---|---|
| **GSAP Skills** | https://github.com/greensock/gsap-skills | Bonnes pratiques GSAP, séquences, easing, React, performance | Transitions entre dimensions, ouverture de portes, micro-interactions | **À étudier** ; non installé |
| **Liquid Glass** | https://github.com/zakisheriff/Liquid-Glass | Composants React translucides et effets de réfraction | Petits éléments de commande dans un prototype Glace/Nexus | **À prototyper avec prudence** ; non installé |
| **HyperFrames** | https://github.com/heygen-com/hyperframes | Composer en HTML/CSS et produire des vidéos MP4 | Cinématiques, teaser d'une dimension, séquences pré-rendues | **À étudier** ; non installé |
| **Remotion Skills** | https://github.com/remotion-dev/skills | Guides d'agent pour créer des vidéos avec Remotion et React | Assemblage de séquences, génériques et clips du château | **À étudier** ; non installé |
| **Blender MCP** | https://github.com/ahujasid/mcp-for-blender | Piloter des scènes Blender par un agent compatible MCP | Décors 3D, portes, volumes et plans cinématiques | **À auditer / accord avant connexion** ; non installé |

**Précision importante :** l'article partagé mentionne « 12 repos », mais seulement **quatre** sont décrits et un cinquième dépôt, Liquid Glass, est fourni séparément. Les autres ne figurent pas ici faute de liens. Le dépôt très connu de Blender MCP est **`ahujasid/mcp-for-blender`** ; ne pas le confondre avec l'autre dépôt `ahujasid/blender-mcp`.

### Choisir le bon outil

- **Animation d'interface navigable :** privilégier CSS/SVG légers, puis GSAP si la chorégraphie justifie une bibliothèque.
- **Vidéo exportable :** HyperFrames (HTML/CSS → vidéo) ou Remotion (composition React → vidéo) ; ne pas charger leur moteur de rendu dans le site sans nécessité.
- **Vraie 3D :** Blender MCP pour la création **hors navigateur**, puis exporter des assets optimisés. Le MCP n'est pas une dépendance nécessaire au fonctionnement du site.
- **Réfraction / verre liquide :** essayer un *petit prototype isolé*, comparer avec CSS simple et mesurer le GPU sur téléphone ; éviter d'appliquer l'effet à toute une page.

## 3. Pistes visuelles pour Kami BÊTA

Ces propositions sont des **axes d'exploration**, pas des styles déjà livrés.

| Univers | Recherche visuelle | Outils candidats | Variante légère indispensable |
|---|---|---|---|
| **Nuit étoilée** | Constellations stratifiées, profondeur douce, apparition d'une porte | SVG/CSS + GSAP ponctuel | Ciel statique avec quelques étoiles CSS |
| **Glace** | Reflets froids, surfaces givrées, relief matériel sans surcharge | Blender (assets pré-calculés), CSS, test local de Liquid Glass | Sans transmission/refraction WebGL coûteuse, textures légères |
| **Sakura** | Papier, pétales, lumière rose et mouvement organique | SVG/CSS, séquences créées dans HyperFrames/Remotion | Image poster et pétales peu nombreux |
| **Nexus** | Passage entre univers, énergie maîtrisée, graphisme sophistiqué | GSAP pour transitions, séquences vidéo exportées | Fondu simple + état final immédiat |
| **Château de papier** | Diorama papier multicouche, fibres visibles, ombres de contact, gouache mate, lumière théâtrale, sensation stop-motion | Images/vidéos pré-rendues, Blender pour les volumes, Remotion/HyperFrames pour le montage | Image statique optimisée, aucun lecteur vidéo bloquant |
| **Planète Kami** | Personnalité kawaii et chaleureuse, animation expressive, monde moins synthétique | Animation SVG/CSS à paliers, images de référence travaillées | Expressions fixes sans animation continue |

**Règle artistique :** la BÊTA peut expérimenter, mais le site de veille emploi conserve sa direction artistique officielle dans [DIRECTION_ARTISTIQUE.md](DIRECTION_ARTISTIQUE.md). Ce document interdit notamment le glassmorphism généralisé pour l'interface de veille. Aucun « style tendance » ne doit prendre le pas sur la lisibilité des offres.

### Première série de prototypes recommandée

1. **Glace / bouton de passage :** maquette CSS/SVG, puis comparaison avec Liquid Glass, sans nouvelle dépendance par défaut.
2. **Nuit → Sakura :** courte transition GSAP sur une page de démonstration, avec `prefers-reduced-motion`.
3. **Porte du château :** test d'export MP4 HyperFrames *ou* Remotion, puis comparaison poids/qualité/poster.
4. **Un accessoire 3D :** pilote Blender local et export optimisé, uniquement après audit de la source et validation explicite du MCP.

Les prototypes ne vont **pas** en production sans validation de la direction artistique et contrôle réel sur mobile.

## 4. Protocole avant intégration

Lire [AGENTS.md](../AGENTS.md) et [SKILLS_EXTERNES.md](SKILLS_EXTERNES.md) avant de toucher aux dépendances, aux skills et aux MCP.

- **Source officielle :** retrouver le dépôt, son auteur, sa licence, son historique et les fichiers réellement utilisés ; les compteurs d'étoiles d'un post ne sont pas une validation de sécurité.
- **Audit de scripts :** lire `SKILL.md`, scripts, hooks, commandes et permissions avant toute exécution ; ne pas lancer aveuglément une commande copiée d'un post.
- **MCP Blender :** peut exécuter du Python dans Blender et modifier une scène ; **ne pas connecter ou installer sans accord explicite**.
- **Licences :** vérifier séparément logiciel, médias, images, composants et polices avant réutilisation commerciale ou publique.
- **Tests :** vérifier performance mobile, consommation mémoire/GPU, accessibilité, clavier, contrastes, `prefers-reduced-motion`, état dégradé et poids réseau.
- **Déploiement :** travailler sur une branche et ouvrir une pull request ; **ne jamais pousser directement sur `main`**, qui publie le site. Ne jamais écraser la direction artistique de l'Original pour un essai BÊTA.

| État | Signification |
|---|---|
| **À étudier** | Lien documenté ; aucune installation ni audit complet |
| **À prototyper** | Démo isolée possible après audit |
| **Validé** | Licence, scripts, sécurité et tests vérifiés ; décision tracée |
| **Adopté** | Intégration effective, revue, fusion et tests consignés |

**État de cette page au 17 novembre 2026 :** références cataloguées et liens recoupés ; **zéro intégration annoncée**. Les évaluations techniques sont encore à faire.

## 5. À compléter

- **Les 8 autres dépôts** de la liste intitulée « 12 Claude repos », si leurs liens deviennent disponibles.
- URL des **créations précises** retenues dans les cinq galeries, accompagnées des captures ou descriptions *autorisées*.
- Maquettes et performances mesurées des premiers prototypes.
- Licences, commits/versions retenus et coûts des éventuelles fonctionnalités avancées.
- Décisions « retenu / écarté / réservé à BÊTA » par dimension.

---

**Convention de travail :** garder cette page comme **registre vivant d'inspiration**, et n'installer ni skill, ni serveur MCP, ni paquet externe sur la seule base de ce catalogue. Mettre à jour le tableau à chaque nouvel essai documenté.
