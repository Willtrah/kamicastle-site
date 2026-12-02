#!/usr/bin/env bash
# ==============================================================================
# ATELIER 3D — SCRIPT DE RECONSTRUCTION AUTOMATIQUE ET IDEMPOTENT
# Conçu pour les agents Gemini 4 Neon & Argon
# Restaure l'infrastructure 3D complète sans intervention manuelle
# ==============================================================================
set -euo pipefail

say() { echo -e "\033[1;36m[ATELIER-3D]\033[0m $*"; }
ok()  { echo -e "\033[1;32m[OK]\033[0m $*"; }
warn(){ echo -e "\033[1;33m[WARN]\033[0m $*"; }

say "Vérification et reconstruction de l'environnement de création 3D..."

# 1. Dépendances système apt
say "[1/7] Vérification des utilitaires système apt..."
PACKAGES_TO_INSTALL=()
for pkg in ffmpeg imagemagick webp optipng unzip pciutils; do
    if ! dpkg -s "$pkg" >/dev/null 2>&1; then
        PACKAGES_TO_INSTALL+=("$pkg")
    fi
done

if [ ${#PACKAGES_TO_INSTALL[@]} -gt 0 ]; then
    say "Installation des paquets manquants : ${PACKAGES_TO_INSTALL[*]}..."
    sudo apt-get update -qq
    sudo apt-get install -y -qq "${PACKAGES_TO_INSTALL[@]}"
fi
ok "Utilitaires système prêts (ffmpeg, imagemagick, webp, optipng, etc.)"

# 2. Blender 4.5 LTS
say "[2/7] Vérification de Blender 4.5 LTS..."
if ! command -v blender >/dev/null 2>&1 || ! blender --version | grep -q "4.5"; then
    say "Installation de Blender 4.5 LTS..."
    sudo mkdir -p /opt/blender
    curl -sL https://download.blender.org/release/Blender4.5/blender-4.5.17-linux-x64.tar.xz | sudo tar -xJ -C /opt/blender --strip-components=1
    sudo ln -sf /opt/blender/blender /usr/local/bin/blender
fi
ok "Blender 4.5 LTS opérationnel : $(blender --version | head -n 1)"

# 3. Godot 4.5.2 & Modèles d'export Web / Android
say "[3/7] Vérification de Godot 4.5.2..."
if ! command -v godot >/dev/null 2>&1 || ! godot --headless --version | grep -q "4.5"; then
    say "Installation de Godot 4.5.2..."
    sudo mkdir -p /opt/godot
    cd /tmp
    curl -sLO https://github.com/godotengine/godot/releases/download/4.5.2-stable/Godot_v4.5.2-stable_linux.x86_64.zip
    sudo unzip -q Godot_v4.5.2-stable_linux.x86_64.zip -d /opt/godot
    sudo ln -sf /opt/godot/Godot_v4.5.2-stable_linux.x86_64 /usr/local/bin/godot
    rm -f Godot_v4.5.2-stable_linux.x86_64.zip
fi

TEMPLATE_DIR="$HOME/.local/share/godot/export_templates/4.5.2.stable"
if [ ! -f "$TEMPLATE_DIR/web_release.zip" ]; then
    say "Installation des modèles d'export Godot 4.5.2..."
    mkdir -p "$TEMPLATE_DIR"
    cd /tmp
    curl -sLO https://github.com/godotengine/godot/releases/download/4.5.2-stable/Godot_v4.5.2-stable_export_templates.tpz
    unzip -q Godot_v4.5.2-stable_export_templates.tpz -d /tmp/godot_tpl
    cp -r /tmp/godot_tpl/templates/* "$TEMPLATE_DIR/"
    rm -rf /tmp/godot_tpl Godot_v4.5.2-stable_export_templates.tpz
fi
ok "Godot 4.5.2 et modèles d'export (Web, Android, Linux) prêts : $(godot --headless --version)"

# 4. Extensions Blender : MPFB2 et Blender-MCP
say "[4/7] Vérification des extensions Blender (MPFB2 & Blender-MCP)..."
EXT_DIR="$HOME/.config/blender/4.5/extensions/user_default"
mkdir -p "$EXT_DIR"

if [ ! -d "/opt/mpfb2" ]; then
    sudo git clone --depth 1 https://github.com/makehumancommunity/mpfb2.git /opt/mpfb2
fi
ln -sfn /opt/mpfb2/src/mpfb "$EXT_DIR/mpfb"

if [ ! -d "/opt/blender-mcp" ]; then
    sudo git clone --depth 1 https://github.com/carlosh7/blender-mcp.git /opt/blender-mcp
    sudo chown -R antigravity:antigravity /opt/blender-mcp
fi
ln -sfn /opt/blender-mcp/addon "$EXT_DIR/blender_mcp_ultra"
ok "Extensions Blender installées et reliées dans $EXT_DIR"

# 5. Outils CLI Node.js & Three.js
say "[5/7] Vérification des outils 3D Node.js..."
for npm_pkg in gltf-pipeline gltfpack three; do
    if ! npm list -g "$npm_pkg" >/dev/null 2>&1; then
        say "Installation globale npm : $npm_pkg..."
        npm install -g "$npm_pkg" --silent
    fi
done
ok "Outils d'optimisation GLTF/GLB actifs (gltfpack, gltf-pipeline, three)"

# 6. Bibliothèques Python 3D
say "[6/7] Vérification des bibliothèques Python..."
python3 -c "import trimesh, scipy, numpy, PIL, pygltflib, mcp, yaml" 2>/dev/null || {
    say "Installation des packages Python..."
    pip install -q trimesh pygltflib scipy numpy pillow "mcp[cli]>=1.3.0,<2" pyyaml
}
ok "Packages Python 3D opérationnels (trimesh, pygltflib, scipy, numpy, pillow, mcp)"

# 7. Validation de la chaîne de test
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
CHAR_DIR="$ROOT_DIR/assets/character"
mkdir -p "$CHAR_DIR"
if [ ! -f "$CHAR_DIR/character.glb" ]; then
    blender -b -P "$SCRIPT_DIR/generate_humanoid.py" >/dev/null 2>&1
    gltfpack -i "$CHAR_DIR/character.glb" -o "$CHAR_DIR/character_optimized.glb" -c -cc
fi
ok "Modèle de personnage générique prêt dans $CHAR_DIR (character.glb & character_optimized.glb)"

say "=========================================================================="
ok "L'atelier 3D est 100% opérationnel et prêt pour Neon et Argon !"
say "=========================================================================="
