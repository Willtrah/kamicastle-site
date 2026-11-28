#!/usr/bin/env bash
# optimize_glb.sh
# Pipeline for extreme GLB/glTF optimization (meshoptimizer, Draco, WebP/texture compression)
# License: MIT / Apache-2.0
set -euo pipefail

if [ "$#" -lt 1 ]; then
    echo "Usage: $0 input.glb [output.glb] [mode: meshopt|draco|portable]"
    exit 1
fi

INPUT="$1"
OUTPUT="${2:-${INPUT%.glb}_optimized.glb}"
MODE="${3:-meshopt}"

echo "=== [Atelier 3D] Optimisation de $INPUT -> $OUTPUT (mode: $MODE) ==="

if [ "$MODE" = "draco" ]; then
    echo "Compression Draco via gltf-pipeline..."
    gltf-pipeline -i "$INPUT" -o "$OUTPUT" -d
elif [ "$MODE" = "portable" ]; then
    echo "Optimisation pour lecteurs glTF sans décodeur supplémentaire..."
    gltfpack -i "$INPUT" -o "$OUTPUT" -kn -ke
else
    echo "Compression Meshopt via gltfpack (quantization + vertex cache)..."
    gltfpack -i "$INPUT" -o "$OUTPUT" -c -cc
fi

ORIG_SIZE=$(stat -c%s "$INPUT")
NEW_SIZE=$(stat -c%s "$OUTPUT")
RATIO=$(( (NEW_SIZE * 100) / ORIG_SIZE ))

echo "=== Terminé ! Taille originale : ${ORIG_SIZE}B | Taille finale : ${NEW_SIZE}B (${RATIO}% de la taille initiale) ==="
