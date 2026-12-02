# ARSENAL TECHNOLOGIQUE 3D ASSISTÉ PAR IA
*Manuel de référence pour agents autonomes (Gemini 4 Neon & Argon)*
*Objectif : Pipeline de production 3D modulaire, 100% gratuit, éthique et respectueux de la vie privée.*

---

## 1. Vue d'Ensemble & Comparatif Tripo3D vs Arsenal Ouvert

Tripo3D propose un pipeline "boîte noire" payant et propriétaire (Image/Texte -> 3D texturé -> Rigging -> Export).  
L'arsenal constitué ci-dessous décompose et surpasse cette chaîne grâce à des briques modulaires open-source (MIT, Apache-2.0, CC0) auditables et exécutables sans abonnement ni fuite de données personnelles.

```mermaid
flowchart TD
    subgraph Sourcing ["1. Entrée & Vie Privée"]
        IN_P[Photo Personnelle / Texture]
        IN_T[Prompt Texte / Concept Art]
    end

    subgraph Generation ["2. Génération 3D (Maillage + PBR)"]
        CPU_GEN["MPFB2 / MakeHuman (CPU Local)"]
        GPU_T2["TRELLIS.2 / Pixal3D (GPU / API Privée)"]
        GPU_SR["TripoSR / SF3D / CRM (Reconstruction Rapide)"]
    end

    subgraph Geometry ["3. Nettoyage & Topologie Game-Ready"]
        REMESH["Quadriflow / Remesh (Blender bpy)"]
        DECIM["Decimate / Meshoptimizer (Budget 30-50k tris)"]
        UV["Smart UV Project / Xatlas"]
    end

    subgraph Rigging ["4. Squelette & Animations"]
        RIG_LOC["Humanoid Rigify / MPFB Rig (Blender)"]
        RIG_IA["UniRig / RigNet (Auto-rigging IA)"]
        ANIMS["Bibliothèque d'anims (Mixamo CC0 / Godot Tree)"]
    end

    subgraph Optimization ["5. Packaging & Compression"]
        GLTFPACK["gltfpack (Meshopt / Quantization)"]
        GLTFPIPE["gltf-pipeline (Draco)"]
        TEXOPT["WebP / KTX2 (GPU Texture Compression)"]
    end

    subgraph Target ["6. Moteurs Cibles"]
        GODOT["Godot 4.5 Forward+ / Web / Android"]
        THREE["Three.js WebGL / PWA"]
    end

    IN_P --> CPU_GEN
    IN_P -. "Si GPU disponible" .-> GPU_T2
    IN_T --> GPU_SR
    CPU_GEN --> REMESH
    GPU_T2 --> REMESH
    GPU_SR --> REMESH
    REMESH --> DECIM --> UV
    UV --> RIG_LOC
    UV -.-> RIG_IA
    RIG_LOC --> ANIMS
    RIG_IA --> ANIMS
    ANIMS --> GLTFPACK --> GODOT
    GLTFPACK --> THREE
```

---

## 2. Matrice d'Éligibilité Matérielle (CPU Local vs GPU Dédié)

### A. Technologies Actives Immédiatement (100% CPU Local)

| Technologie | Rôle | Licence | Pourquoi elle tourne en CPU |
| :--- | :--- | :--- | :--- |
| **Blender 4.5 LTS** | Modélisation, UV, rigging, animation, export | GPLv3 | Moteur CPU multi-thread natif optimisé x86-64 |
| **MPFB2** | Génération morphologique humaine complète + rig | GPLv3 | Algorithmique pure python / mesh computation sans réseaux de neurones lourds |
| **Blender MCP Ultra** | 248 outils d'orchestration agentique | MIT / GPLv3 | Serveur socket local stdio/SSE |
| **Godot 4.5.2** | Moteur de jeu (headless, compilation, export) | MIT | Exécutable C++ ultra-léger (~67 Mo), mode headless |
| **gltfpack / meshopt** | Réduction de taille maillage (jusqu'à -85%) | MIT | Optimisation géométrique mathématique pure SIMD |
| **gltf-pipeline** | Compression Draco, séparation textures | Apache-2.0 | Node.js + WebAssembly Draco |
| **Trimesh / Pygltflib** | Manipulation géométrique procédurale en Python | MIT | CPU Scipy/Numpy |
| **ImageMagick / WebP** | Traitement, conversion et compression d'images | Apache-2.0 | CPU multi-thread |
| **Three.js WebGL** | Moteur de rendu Web / Mobile | MIT | Navigateur / WebGL matériel côté client final |

### B. Technologies Nécessitant une Accélération GPU (Staging pour Serveur Dédié)

| Modèle IA | Rôle | Poids / RAM GPU | Licence | Statut Réglementaire |
| :--- | :--- | :--- | :--- | :--- |
| **TRELLIS.2 (4B)** | Image-to-3D haute fidélité | ~16.5 Go / VRAM 16-24 Go | Apache-2.0 (Microsoft) | ✅ Autorisé mondialement (UE/UK/US) |
| **Pixal3D** | Image-to-3D temps réel | ~4-8 Go VRAM | Apache-2.0 | ✅ Autorisé |
| **TripoSR** | Reconstruction 3D 1-image rapide | ~3 Go / VRAM 6 Go | MIT | ✅ 100% Open source, léger |
| **Stable Fast 3D (SF3D)** | Image vers GLB avec UV & Normales en 0.5s | ~2 Go / VRAM 6-8 Go | Apache-2.0 (Stability) | ✅ Idéal pour petits objets / props |
| **UniRig** | Rigging IA automatique sur mesh quelconque | ~4 Go VRAM | Apache-2.0 | ✅ Alternative libre à Mixamo |
| **Hunyuan3D-1/2** | Génération 3D Tencent | ~12-16 Go | Non-Commercial / Restriction régionale | ⚠️ **Interdit dans l'UE/UK/Corée** |

---

## 3. Stratégie Face à la Contrainte RGPD & Absence de GPU

1. **Génération du personnage sans fuite de données** :
   - Pour transformer une photo personnelle sans l'envoyer sur un cloud tiers :  
     **Utiliser MPFB2 directement dans Blender 4.5**.  
     MPFB2 crée une topologie humaine parfaite (yeux, bouche, doigts), permet d'ajuster les sliders morphologiques (taille, visage, morphologie féminine) et supporte la projection de texture photo frontale/profil sur le maillage déplié.
2. **Animation et Rigging** :
   - MPFB2 génère directement des squelettes normalisés compatibles Godot 4 Humanoid / Unity Humanoid sans dépendre d'un rigger tiers en ligne.
3. **Persistance et Restauration** :
   - Le script `/home/antigravity/atelier/scripts/bootstrap_atelier.sh` garantit que tout agent nouvellement instancié (Neon ou Argon) peut vérifier et reconstruire l'ensemble de l'outillage en moins de 10 secondes.
