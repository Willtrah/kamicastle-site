# M04 — Outils de production pour l'atelier Kami
Étude du 9 novembre 2026, sources primaires consultées à cette date. Prix observés, pas devis ni achat. Les pages et versions documentées peuvent être antérieures : vérifier la version imposée par la production avant installation.

## Décision proposée
Construire un poste de commande autour de son métier, pas une collection d'abonnements. Le profil versionné (`profil/joanna_profil.yaml`) cite déjà Harmony, TVPaint, Blender, Photoshop/Illustrator/After Effects et Kitsu pour le planning. Cela établit des compétences déclarées, pas la possession actuelle de licences.
Priorité : **Harmony lorsque le studio le demande**, un outil de dessin/rough adapté, une revue de plans, et un assistant qui raisonne sur des références. Moho reste une alternative pour un travail autonome, pas un remplacement arbitraire du pipeline.

## Comparatif restreint et actionnable
| Outil | Apport à Kami | Formats / intégration | Coût observé et décision |
|---|---|---|---|
| Harmony Premium | Cut-out, rigs, déformations, animation traditionnelle, compositing nodal | Application de bureau ; séquences PNG/PSD, OpenEXR via nœuds. Garder les projets et rigs natifs dans la bonne version | Boutique officielle : 143 USD/mois ou 1 161 USD/an, hors taxes/localisation éventuelles. Vérifier d'abord licence studio et version ; priorité métier |
| TVPaint Animation 12 Pro | Rough, clean-up et peinture image par image ; caméra 2D, Puppet Layers et CTG dans Pro | Windows/macOS/Ubuntu LTS selon matrice de l'éditeur ; démo sans enregistrement/export | Achat unique ; tarif professionnel local non obtenu de manière fiable. Demander devis, ne pas utiliser les prix éducation |
| Moho Pro 14/14.5 | Rigging autonome : Smart Bones, IK/FK, contraintes et meshes | Windows/macOS, PSD calqué ; conversion du rig vers Harmony non démontrée | 399,99 USD achat unique, taxes éventuelles en plus. À choisir si besoin indépendant identifié |
| Blender / Grease Pencil | Layout, caméra, posing, prévisualisation 2D/3D, compositing | Bureau Windows/macOS/Linux ; .blend et rendus PNG/EXR/vidéo. Pas de conversion universelle des rigs | Gratuit, usage commercial possible. Déjà cité au profil : bon complément |
| Krita | Références, paint-over, poses clés et rough | Bureau ; animation en séquences PNG et vidéo. Android tablette uniquement et encore signalé bêta ; pas iPad/iOS | Gratuit au téléchargement officiel, versions boutique optionnelles. Pas une app à promettre sur son téléphone |
| Kitsu | Plans, tâches, versions, comparaison et annotation, revue synchronisée | Web, API REST/événements ; cloud ou auto-hébergé. API ne prouve pas qu'une iframe est autorisée | 20 €/utilisateur/mois Agency ou 30 € Production, facturation annuelle sur grille consultée. Elle le cite déjà : vérifier accès existant avant nouvel abonnement |
| SyncSketch | Revue de plans et notes liées aux images | Service web et revue synchronisée ; alternative ciblée à Kitsu | Tarif actuel non confirmé. Ne pas réutiliser un prix Indie de 2024 comme prix 2026 |
| Photopea | Préparation de références et retouche PSD avec calques/masques dans le navigateur | Intégration iframe explicitement documentée ; fichiers locaux ouverts par l'artiste. PSD pour conserver la structure, PNG pour image aplatie | API gratuite avec publicité possible ; marque blanche/distribution à chiffrer si retenue. Première intégration à la demande dans la chambre |

## Ce qu'on sait d'Ankama
L'entretien Toon Boom du 13 juillet 2021 avec Ankama documente Harmony pour **Princesse Dragon** et une expérience sur **Abraca**. Ce n'est pas une preuve du pipeline de Wakfu en 2026. Le logo Ankama sur le site de Kitsu constitue une référence commerciale de l'éditeur, pas la preuve d'un usage pour une saison donnée.
**Pipeline actuel de Wakfu : non établi par cette enquête.** Avant toute décision sur un travail réel, obtenir les exigences du studio : versions, rigs autorisés, formats et conventions. Aucun engagement de résultat professionnel automatique.

## Politique d'échange
Conserver les fichiers natifs, FPS, résolution, alpha et espace colorimétrique. Les exports PNG/EXR/vidéo servent aux échanges et à la revue ; un import/export réel doit être essayé sur un fichier autorisé.
Le projet JSON Kami et sa feuille d'exposition CSV **ne sont pas** des formats natifs Harmony, TVPaint ou Moho. Ils servent à rouvrir le rough dans Kami et à expliquer son timing. Ne pas annoncer une compatibilité directe non démontrée.

## Sources officielles
### Animation et dessin
- [Harmony : boutique et tarifs](https://shop.toonboom.com/en/products/harmony) — résultats officiels consultés ; accès direct parfois 403.
- [Harmony 27 : cut-out](https://docs.toonboom.com/help/harmony-27/premium/getting-started/cut-out.html).
- [Harmony 25 : séquences](https://docs.toonboom.com/help/harmony-25/advanced/export/export-image-sequence.html), [sortie PSD/OpenEXR](https://docs.toonboom.com/help/harmony-25/premium/reference/node/output/multi-layer-write-node.html).
- [Ankama / Princesse Dragon, entretien Toon Boom 2021](https://www.toonboom.com/ankama-on-drawing-the-right-lines-for-princess-dragon).
- [TVPaint Pro](https://tvpaint.com/en/products/professional), [FAQ / licence et systèmes](https://tvpaint.com/en/frequently-asked-questions), [grille commerciale](https://tvpaint.com/en/products/prices).
- [Moho : achat](https://moho.lostmarble.com/pages/buy), [fonctions](https://moho.lostmarble.com/pages/features).
- [Blender : Grease Pencil](https://www.blender.org/features/story-artist/), [FAQ](https://www.blender.org/support/faq/), [production House of Chores](https://studio.blender.org/blog/house-of-chores-testing-grease-pencil-30/).
- [Krita : téléchargement](https://krita.org/en/download/), [animation](https://docs.krita.org/en/reference_manual/render_animation.html), [FAQ](https://docs.krita.org/en/KritaFAQ.html), [note Android](https://krita.org/en/posts/2026/krita-5.2.15-released/).
- [OpenToonz](https://opentoonz.github.io/e/index) : alternative de bureau gratuite, à étudier seulement si besoin ; prérequis à confirmer.

### Revue et navigateur
- [Kitsu : prix](https://www.cg-wire.com/pricing/), [Review Engine](https://www.cg-wire.com/features/review-engine/), [playlists](https://kitsu.cg-wire.com/guides/review-publishing/playlist/), [auto-hébergement](https://www.cg-wire.com/self-hosted/).
- [SyncSketch : prix](https://www.syncsketch.com/pricing/), [revue synchronisée](https://support.syncsketch.com/hc/en-us/articles/32393989404564-How-do-real-time-Reviews-Work).
- [Photopea : API iframe](https://www.photopea.com/api/), [PSD et export](https://www.photopea.com/learn/opening-saving), [conditions/confidentialité](https://www.photopea.com/privacy.html).

## Suite
Sélection proposée, non achat validé. Restent : version et licences déjà accessibles à Kami, essai d'un livrable réel, compatibilité stylet/terminal, et éventuelle connexion Kitsu sur un espace autorisé. Voir INFRASTRUCTURE_ATELIER.md et ARCHITECTURE_COACHING_ATELIER.md.
