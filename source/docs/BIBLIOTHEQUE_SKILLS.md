# Bibliothèque des Skills & Outils — Trésors des Réels Instagram

*Document établi le 11 novembre 2026 par Antigravity — Synthèse des 12 lots (623 réels Instagram triés).*
*Ce répertoire recense les compétences, bibliothèques, techniques d'animation et modèles d'IA directement exploitables pour la BÊTA « Château de papier » de Kami Castle.*

---

## 1. Moteurs 3D, Pop-up & Animation Cut-out

Ces techniques servent directement la mise en scène du château en pop-up sur table lumineuse et les mouvements du pantin Kami :

| Réel / Réf | Outil / Dépôt | Technique clé | Utilité pour Kami Castle |
| --- | --- | --- | --- |
| `DfM5a5Bte_M` | Three.js / React Three Fiber | Rendu 3D temps réel léger & scrollytelling | Dépliage du château en pop-up 3D sur le disque lumineux de la table d'animation. Arrêt du render dès l'ouverture d'une feuille de travail. |
| `DdmzJkXz_4M` | Vanta.js / 21st.dev UI | Shaders procéduraux & canvas background | Ambiance de l'atelier sombre autour de la table ; brume légère et reflets discrets. |
| `64480625398_DfW-F-foqaB` | ASCII Glyphs Shader | Sablier rendu en caractères typographiques | Dimension Nexus : sablier de séance actif dont le sable s'écoule en temps réel pendant les sessions de travail. |
| `DZS0E13s9kR` | Rigging 2D / Pantins articulés | Hiérarchie d'os 2D avec contraintes angulaires | Animation du pantin de Kami qui se déplace de porte en porte (marche cut-out réaliste à 12 fps). |
| `DW6tkCjsAUO` | Canvas 2D Paper texture | Découpage vectoriel papier + ombres portées | Rendu papier ivoire (`--b-papier`), perforations de tenons et superposition pelure d'oignon. |

---

## 2. Génération Visuelle & Modèles IA (Higgsfield & Blender)

Optimisation des générations sous la contrainte stricte de l'essai illimité (0 crédit payant consommé) :

| Réel / Réf | Outil / Dépôt | Technique clé | Utilité pour Kami Castle |
| --- | --- | --- | --- |
| `DXriOyxjPEg` | `Generative-Media-Skills` | Wrapper Python automatisé pour Higgsfield / Krea | Pilotage automatisé des générations de ciels pour les dimensions (Nuit, Glace, Sakura, Nacre) en un seul flux sans intervention manuelle. |
| `DYnBM2Ssvr5` | `browser-use/video-use` | Montage & découpe par agents de code | Assemblage des boucles vidéos d'accueil et des vignettes du Mur d'œuvres de Joanna. |
| `blender_mcp` | Blender Lab MCP Server | Scripting Blender headless via Cycles CPU | Rendu des composants géométriques du château (murs pop-up, pont-levis, fenêtres) sur le CPU local (i3-4160). |

---

## 3. Sobriété, Optimisation & Rigueur IA

Garantir la performance du site et économiser les tokens et la mémoire du PC :

| Réel / Réf | Outil / Dépôt | Technique clé | Utilité pour Kami Castle |
| --- | --- | --- | --- |
| `DXPKGicDAaz` | `JuliusBrussee/caveman` | Réduction de tokens d'output (~75%) sans perte technique | Économie drastique de tokens lors des analyses d'offres volumineuses et des requêtes IA locales. |
| `DYbz8-iJNtL` | `stop-slop-skill` | Élimination des formules creuses et du remplissage IA | Rédaction directe des synthèses d'annonces : faits, scores, lacunes réelles, aucun compliment inutile. |
| `DXMmYC6DAhX` | `AntigravityAwesome` | 1 412+ patterns agentiques testés | Raccourcis éprouvés pour le parsing de flux d'emplois et la validation de données sans dépendances superflues. |
| `DYhx7LNk14s` | `elder-plinius/GODMOD3` | Évaluation comparative multi-modèles | Recette et arbitrage de qualité des textes de l'atelier sans compromis. |

---

## 4. Matrice d'Intégration BÊTA

1. **Table d'animation** :
   - Fond `--b-nuit` (`#0E0B16`)
   - Disque lumineux central `--b-halo` (`#FFE9A8`)
   - Pop-up papier découpé `--b-papier` (`#FBF4E6`)
2. **Dimension Nexus** :
   - Rendu ASCII inspiré du réel `DfW-F-foqaB` pour le sablier d'atelier et la vue matricielle des offres.
3. **Le Pont-levis** :
   - Composant `BasculerVersion` (`BancTitre.tsx`) permettant le switch instantané entre l'Originale et la BÊTA avec persistance dans l'URL (`?version=beta`).
