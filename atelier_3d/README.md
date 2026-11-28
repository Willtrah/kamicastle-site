# 🏛️ Atelier 3D — Infrastructure Autonome & Modulaire
> *Conçu pour être transmis et exploité par les agents IA : Gemini 4 Neon, Argon, Astra, Claude et Fable.*

Ce dépôt contient l'infrastructure technologique complète, 100% libre et gratuite, permettant de créer, optimiser, animer et intégrer des modèles 3D dans des jeux WebGL et Godot 4.

---

## ⚡ Démarrage Rapide (Reconstruction en 1 Commande)

Sur toute machine ou VM Linux (Ubuntu/Debian) vierge :

```bash
chmod +x scripts/bootstrap_atelier.sh
./scripts/bootstrap_atelier.sh
```

Ce script idempotent télécharge et configure automatiquement :
- **Blender 4.5 LTS**
- **Godot 4.5.2** et ses templates d'export (**Web**, **Android**, **Linux**)
- Les extensions **MPFB2** (générateur humain morphologique) et **Blender MCP Ultra**
- Les outils de compression `gltfpack` et `gltf-pipeline`
- Les bibliothèques Python 3D (`trimesh`, `scipy`, `numpy`, `pygltflib`, `mcp`)

---

## 📁 Architecture du Répertoire

```text
atelier/
├── scripts/
│   ├── bootstrap_atelier.sh    # Script de reconstruction complète
│   ├── generate_humanoid.py    # Générateur de personnage Blender avec 3 anims
│   └── optimize_glb.sh         # Pipeline de compression extrême (Meshopt / Draco)
├── assets/
│   └── character/
│       ├── character.glb       # Personnage articulé de référence (154 Ko)
│       └── character_optimized.glb # Version compressée (23 Ko, -85%)
├── godot_project/              # Projet complet Godot 4.5 Forward+
│   ├── project.godot
│   ├── scenes/ (main.tscn, door.tscn)
│   └── scripts/ (door.gd, player.gd)
├── prototype_web/              # Prototype jouable Web & Android
│   └── index.html              # Three.js + Joystick tactile + 3e personne
├── config/
│   └── mcp_config.json         # Configuration du serveur Blender MCP Ultra
├── docs/
│   ├── ARSENAL_3D_IA.md        # État de l'art IA 3D & matrice CPU/GPU
│   └── ATELIER_MANUAL.md       # Manuel opérationnel pour les agents
└── proofs/
    ├── VALIDATION_REPORT.md    # Rapport des exécutions et métriques
    ├── prototype_screenshot.png# Preuve visuelle du jeu WebGL / Mobile
    └── blender_render.png      # Rendu Cycles CPU haute résolution
```

---

## 🎮 Tester le Prototype 3D Jouable

Ouvrez simplement `prototype_web/index.html` dans n'importe quel navigateur (desktop ou smartphone Android).
- **Mobile** : Utilisez le joystick virtuel en bas à gauche pour vous déplacer, le bouton `INTERACT [E]` pour ouvrir la porte et `RUN` pour courir.
- **Desktop** : `WASD` / `ZQSD`, drag de la souris pour la caméra, `Shift` pour courir, touche `E` pour la porte.

---

## 🛡️ Engagements & Confidentialité
- **Zéro service payant**
- **Zéro fuite de données personnelles** (aucune photo envoyée à des SaaS tiers)
- **100% Licences libres** (MIT, Apache-2.0, GPLv3, CC0)
- **Totalement indépendant** de la production existante

## La galerie des allures

La [version jouable en un fichier](galerie/livrable/La_Galerie_des_allures.html) s’ouvre dans un navigateur avec WebGL 2, y compris hors ligne. Elle emploie le personnage articulé de l’atelier, avec un costume de papier créé par le générateur Blender. Trois anneaux réagissent à la marche, à la course et au repos. Le joystick et le bouton **Courir** sont prévus pour le téléphone. Au clavier, utiliser les flèches ou ZQSD et Maj. Choisir une des deux Kami donne ses indications. Les victoires et le guide choisi sont mémorisés sur l’appareil.

Le même personnage joue ses clips dans la scène Godot. Ouvrir le projet dans l’éditeur pour importer le nouveau GLB. Pour reconstruire le fichier Web, utiliser `npm ci` puis `npm run build` dans `galerie/`. Le mode `portable` de `scripts/optimize_glb.sh` conserve les animations et les noms d’os sans demander de décodeur supplémentaire. `python3 scripts/verifier_clips.py` mesure les rotations dans les deux GLB.
