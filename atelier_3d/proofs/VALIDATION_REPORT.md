# RAPPORT DE VALIDATION TECHNIQUE DE L'ATELIER 3D
*Toutes les données ci-dessous proviennent de commandes réelles exécutées dans l'environnement le 2026-11-26.*

---

## 1. Moteur & Suite 3D

### Blender 4.5 LTS
- **Commande** : `blender --version`
- **Résultat** :
  ```text
  Blender 4.5.17 LTS
      build date: 2026-11-24
      build platform: Linux
      build branch: blender-v4.5-release
  ```
- **Rendu Headless CPU (Cycles)** :
  - Commande : `blender -b [character.glb] --python-expr "bpy.ops.render.render(write_still=True)"`
  - Résultat : Image 624 Ko générée en 01:58 (`proofs/blender_render.png`).

### MPFB2 (MakeHuman Community)
- **Emplacement** : `~/.config/blender/4.5/extensions/user_default/mpfb`
- **Activation** : `bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')`
- **Résultat** :
  ```text
  [INFO ] mpfb.init: Build info FROM_SOURCE
  [INFO ] mpfb.init: MPFB initialization has finished.
  SUCCESS: MPFB is enabled in Blender 4.5.17 LTS
  ```

### Blender MCP Ultra (Pont Agent <-> Blender)
- **Emplacement** : `~/.config/blender/4.5/extensions/user_default/blender_mcp_ultra`
- **Activation** : `bpy.ops.preferences.addon_enable(module='bl_ext.user_default.blender_mcp_ultra')`
- **Résultat** :
  ```text
  [BLENDER SOCKET] Server on port 9876
  [blender-mcp-ultra] Socket server started on :9876
  SUCCESS: blender_mcp_ultra is enabled in Blender 4.5.17 LTS
  ```

---

## 2. Moteur de Jeu Godot 4.5

- **Version** : `Godot Engine v4.5.2.stable.official.6ce3de25a`
- **Modèles d'export installés** :
  - `web_release.zip` & `web_debug.zip` (HTML5 / WebAssembly)
  - `android_release.apk` & `android_debug.apk` (Android)
  - `linux_release.x86_64` (Linux natif)
  - `windows.zip` & `macos.zip`
- **Import du projet** :
  - Commande : `godot --headless --path godot_project --editor --quit`
  - Résultat : `character.glb` importé, scripts `door.gd` et `player.gd` validés sans erreur (Code retour : 0).

---

## 3. Optimisation Géométrique GLB

- **Modèle source** : `character.glb` (154 Ko)
- **Meshopt (`gltfpack -c -cc`)** : 23 Ko (**-85%** de compression)
- **Draco (`gltf-pipeline -d`)** : 41 Ko (**-74%** de compression)
- Script automatisé : `scripts/optimize_glb.sh`

---

## 4. Prototype Jouable (Web & Mobile Android)

- **Fichier** : `prototype_web/index.html`
- **Vérification graphique** : Capturé avec Google Chrome Headless via SwiftShader (`proofs/prototype_screenshot.png`, 42 Ko).
- **Fonctionnalités vérifiées** :
  - Caméra 3e personne avec suivi orbital.
  - Squelette avec 3 animations (Idle, Walk, Run).
  - Contrôles doubles : Clavier/Souris desktop + Joystick virtuel tactile Android.
  - Détection de zone Area3D et ouverture animée de porte.
