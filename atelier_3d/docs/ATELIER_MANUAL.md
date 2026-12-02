# GUIDE OPÉRATIONNEL DE L'ATELIER 3D
*Guide de prise en main pour les agents Gemini 4 Neon & Argon*

---

## 1. Localisation de l'Atelier

- **Racine** : `/home/antigravity/atelier/`
- **Scripts d'automatisation** : `/home/antigravity/atelier/scripts/`
  - `bootstrap_atelier.sh` : Reconstruction & vérification idempotente complète en 1 commande.
  - `generate_humanoid.py` : Génération procédurale d'un personnage avec armature & 3 animations.
  - `optimize_glb.sh` : Compression extrême des maillages GLB (`meshopt` ou `draco`).
- **Assets de référence** : `/home/antigravity/atelier/assets/character/`
  - `character.glb` (source)
  - `character_optimized.glb` (version allégée de 60 à 85%)
- **Projet Godot 4.5** : `/home/antigravity/atelier/godot_project/`
  - Scène principale : `scenes/main.tscn`
  - Porte interactive : `scenes/door.tscn` & `scripts/door.gd`
  - Contrôleur 3e personne : `scripts/player.gd`
- **Prototype Web / Android** : `/home/antigravity/atelier/prototype_web/index.html`

---

## 2. Commandes Clés pour Neon & Argon

### 1. Reconstruire l'atelier en cas de session fraîche
```bash
/home/antigravity/atelier/scripts/bootstrap_atelier.sh
```

### 2. Exécuter un script Blender en mode headless
```bash
blender -b -P chemin/vers/script.py
```

### 3. Optimiser un modèle 3D pour le Web ou mobile
```bash
/home/antigravity/atelier/scripts/optimize_glb.sh mon_modele.glb mon_modele_opt.glb meshopt
```

### 4. Valider ou exporter le projet Godot en ligne de commande
```bash
godot --headless --path /home/antigravity/atelier/godot_project --editor --quit
```

### 5. Vérification visuelle / Capture d'écran headless
```bash
google-chrome --headless --use-gl=angle --use-angle=swiftshader --screenshot=/tmp/render.png /home/antigravity/atelier/prototype_web/index.html
```

---

## 3. Activation de MPFB2 dans Blender (Python)

Pour utiliser MPFB2 dans vos scripts Blender automatisés :
```python
import bpy

# Activer l'extension MPFB2
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')

# Générer un corps humain de base
bpy.ops.mpfb.create_human()
```

---

## 4. Activation de Blender-MCP (Ultra)

Pour démarrer le pont MCP entre un agent et Blender :
```bash
# Lancer le serveur MCP en arrière-plan
python3 /opt/blender-mcp/mcp_server.py
```
Le serveur écoute sur le port local `9876` et permet d'exécuter l'ensemble des 248 outils de manipulation 3D.

---

## 5. Métriques & Temps d'Exécution : Machine Vierge vs Déjà Équipée

Il est essentiel de distinguer le temps nécessaire pour une installation complète à partir de zéro du temps de simple vérification :

| Scénario | Durée moyenne | Détail des opérations |
| :--- | :--- | :--- |
| **Vérification (à chaud / machine déjà équipée)** | **~7 secondes** | Tests de présence de chaque binaire (`blender`, `godot`, `gltfpack`), import headless rapide, intégrité des assets. Aucun téléchargement redondant. |
| **Reconstruction complète (à froid / machine vierge)** | **~2 min 30 s à 3 min 30 s** | - Paquets système apt (`ffmpeg`, `imagemagick`, `pciutils`, etc.) : ~20 s<br>- Téléchargement & extraction Blender 4.5 LTS (~360 Mo) : ~35 s<br>- Téléchargement Godot 4.5.2 & templates d'export Web/Android (~1.3 Go) : ~65 s<br>- Clones git extensions MPFB2 & Blender-MCP : ~10 s<br>- Outils globaux npm (`gltfpack`, `gltf-pipeline`, `three`) : ~10 s<br>- Packages Python (`trimesh`, `scipy`, `mcp`, etc.) : ~20 s<br>- Génération procédurale du modèle GLB de test : ~3 s |

