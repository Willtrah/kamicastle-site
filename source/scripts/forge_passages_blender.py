"""
Forge 3D Locale — Blender 5.1.2 (Opération Incarnation · Acte II · Carbon High)
Génère les 5 franchissements intérieurs en papier washi / origami 3D à 24 ips (EEVEE)
propres à chaque destination du Château de papier :
  - chambre      : Arche rose-ambre, guirlande de fées, étoiles suspendues et Clé dorée de Joanna
  - atelier      : Table lumineuse ambrée, barre à tenons et feuilles d'animation translucides
  - vigie        : Anneaux d'astrolabe en laiton et ouverture cobalt vers l'horizon des studios
  - mur          : Cadres polaroid/origami suspendus et faisceaux de projection scénique
  - observatoire : Mobile céleste de lunes et d'étoiles en papier découpé sous coupole dorée

Exécution :
  "C:\\Program Files\\Blender Foundation\\Blender 5.1\\blender.exe" --background --python forge_passages_blender.py -- D:\\KAMI\\CARBON_INCARNATION\\renders\\passages_3d
"""

import math
import os
import sys
import bpy


def parse_out_dir() -> str:
    argv = sys.argv
    if "--" in argv:
        extra = argv[argv.index("--") + 1 :]
        if extra:
            return extra[0]
    return r"D:\KAMI\CARBON_INCARNATION\renders\passages_3d"


def make_mat(
    name: str,
    base_rgb=(0.9, 0.85, 0.78),
    rough=0.72,
    metallic=0.0,
    emit_rgb=None,
    emit_strength=0.0,
    alpha=1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_rgb, 1.0)
        bsdf.inputs["Roughness"].default_value = rough
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emit_rgb is not None:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (*emit_rgb, 1.0)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_box(name, loc, scale, mat, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def add_torus(name, loc, major_r, minor_r, mat, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_torus_add(
        location=loc,
        rotation=rot,
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=48,
        minor_segments=16,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_sphere(name, loc, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=24, ring_count=16)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def configure_render(scene, out_pattern: str, world_rgb, frames=30):
    avail = {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    chosen = next((e for e in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES") if e in avail), "BLENDER_EEVEE")
    scene.render.engine = chosen
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.render.resolution_percentage = 100
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = frames
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out_pattern

    if hasattr(scene, "view_settings"):
        try:
            scene.view_settings.exposure = -0.35
        except Exception:
            pass

    if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
        scene.eevee.taa_render_samples = 16

    world = bpy.data.worlds.new("KamiWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (*world_rgb, 1.0)
        bg.inputs[1].default_value = 0.22


def build_paper_corridor(theme_cfg: dict):
    washi_wall = make_mat("WashiWall", theme_cfg["wall_rgb"], rough=0.82)
    washi_dark = make_mat("WashiDark", theme_cfg["dark_rgb"], rough=0.88)
    washi_trim = make_mat(
        "WashiTrim",
        theme_cfg["trim_rgb"],
        rough=0.38,
        metallic=0.35,
        emit_rgb=theme_cfg["trim_rgb"],
        emit_strength=0.35,
    )
    portal_glow = make_mat(
        "PortalGlow",
        theme_cfg["glow_rgb"],
        rough=0.25,
        emit_rgb=theme_cfg["glow_rgb"],
        emit_strength=theme_cfg["glow_strength"],
    )
    accent_glow = make_mat(
        "AccentGlow",
        theme_cfg["accent_rgb"],
        rough=0.28,
        metallic=0.45,
        emit_rgb=theme_cfg["accent_rgb"],
        emit_strength=1.65,
    )

    # Sol et plafond en papier washi sombre façon maquette éclairée par table lumineuse
    add_box("Floor", (0, 3.2, -1.32), (6.4, 10.2, 0.12), washi_dark)
    add_box("Ceiling", (0, 3.2, 1.72), (6.4, 10.2, 0.12), washi_dark)
    add_box("OuterWallL", (-2.15, 3.2, 0.2), (0.12, 10.2, 3.2), washi_dark)
    add_box("OuterWallR", (2.15, 3.2, 0.2), (0.12, 10.2, 3.2), washi_dark)

    # Ruban lumineux central de table d'animation guidant vers le seuil
    add_box("LightRunner", (0, 3.1, -1.25), (0.52, 8.8, 0.025), accent_glow)

    # 4 arches successives en papier plié en clair-obscur chaud
    for idx, y_pos in enumerate((0.55, 2.05, 3.55, 5.05)):
        w_open = 1.42 - idx * 0.07
        add_box(f"PillarL_{idx}", (-w_open, y_pos, 0.15), (0.44, 0.15, 2.95), washi_wall, rot=(0, 0, 0.04))
        add_box(f"PillarR_{idx}", (w_open, y_pos, 0.15), (0.44, 0.15, 2.95), washi_wall, rot=(0, 0, -0.04))
        add_box(f"Header_{idx}", (0, y_pos, 1.38), (w_open * 2.4, 0.17, 0.44), washi_trim)
        add_torus(
            f"ArchRing_{idx}",
            (0, y_pos - 0.03, 0.28),
            major_r=w_open * 0.86,
            minor_r=0.026,
            mat=accent_glow,
            rot=(math.pi / 2, 0, 0),
        )

    # Portail de seuil ambré/coloré (non saturé en blanc, pour fondre dans l'interface sombre de KAMI)
    add_box("FinalPortalFrame", (0, 6.32, 0.2), (2.7, 0.16, 2.7), washi_trim)
    add_box("FinalPortal", (0, 6.42, 0.2), (2.35, 0.10, 2.35), portal_glow)

    # Éclairage ponctuel doux en clair-obscur (pas de surexposition)
    for y_l, energy in ((1.1, 16.0), (3.2, 26.0), (5.3, 42.0)):
        light_data = bpy.data.lights.new(name=f"WarmLight_{y_l}", type="POINT")
        light_data.energy = energy
        light_data.color = theme_cfg["glow_rgb"]
        light_obj = bpy.data.objects.new(name=f"WarmLight_{y_l}", object_data=light_data)
        bpy.context.collection.objects.link(light_obj)
        light_obj.location = (0.0, y_l, 0.68)

    return washi_wall, washi_trim, portal_glow, accent_glow


def add_room_signature(room_id: str, mats, frames: int):
    washi_wall, washi_trim, portal_glow, accent_glow = mats
    emblem_mat = make_mat(
        f"Emblem_{room_id}",
        (0.18, 0.11, 0.14),
        rough=0.32,
        metallic=0.65,
        emit_rgb=(1.0, 0.76, 0.42),
        emit_strength=0.95,
    )

    if room_id == "chambre":
        # Clé dorée-cuivrée de Joanna bien contrastée devant le seuil + lucioles chaudes
        key_grp = bpy.data.objects.new("JoannaKeyPivot", None)
        bpy.context.collection.objects.link(key_grp)
        key_grp.location = (0.0, 3.85, 0.18)

        ring = add_torus("KeyBow", (0, 0, 0.28), 0.24, 0.048, emblem_mat, rot=(math.pi / 2, 0, 0))
        shaft = add_box("KeyShaft", (0, 0, -0.14), (0.075, 0.075, 0.54), emblem_mat)
        tooth1 = add_box("KeyTooth1", (0.13, 0, -0.28), (0.19, 0.06, 0.065), emblem_mat)
        tooth2 = add_box("KeyTooth2", (0.10, 0, -0.15), (0.14, 0.06, 0.055), emblem_mat)
        for part in (ring, shaft, tooth1, tooth2):
            part.parent = key_grp

        key_grp.rotation_euler = (0.0, 0.15, -0.45)
        key_grp.keyframe_insert(data_path="rotation_euler", frame=1)
        key_grp.rotation_euler = (0.0, -0.15, 1.15)
        key_grp.keyframe_insert(data_path="rotation_euler", frame=frames)

        for i in range(10):
            ang = i * 0.72
            fx = math.sin(ang) * 0.92
            fy = 0.9 + i * 0.44
            fz = 0.68 + math.cos(i * 1.1) * 0.24
            add_sphere(f"Fairy_{i}", (fx, fy, fz), 0.042, accent_glow)

    elif room_id == "atelier":
        # Barre à tenons d'animatrice + feuilles cellulo 24 ips qui s'ouvrent comme deux rideaux
        add_box("PegBar", (0, 2.5, -1.16), (1.85, 0.24, 0.07), emblem_mat)
        for px in (-0.58, 0.0, 0.58):
            add_sphere(f"Peg_{px}", (px, 2.5, -1.09), 0.062, accent_glow)
        sheet_mat = make_mat(
            "AnimSheet",
            (0.96, 0.84, 0.62),
            rough=0.45,
            emit_rgb=(0.98, 0.76, 0.40),
            emit_strength=0.65,
            alpha=0.88,
        )
        for idx, side in enumerate((-1, 1)):
            sh = add_box(f"Sheet_{idx}", (side * 0.46, 3.35 + idx * 0.32, 0.14), (0.82, 0.025, 0.58), sheet_mat)
            sh.rotation_euler = (0.10, side * 0.22, side * 0.09)
            sh.keyframe_insert(data_path="location", frame=1)
            sh.location = (side * 1.18, 3.35 + idx * 0.32, 0.26)
            sh.keyframe_insert(data_path="location", frame=frames)

    elif room_id == "vigie":
        astro_mat = make_mat(
            "AstrolabeBrass",
            (0.16, 0.34, 0.58),
            rough=0.28,
            metallic=0.7,
            emit_rgb=(0.35, 0.72, 1.0),
            emit_strength=1.1,
        )
        for idx, (rad, tilt) in enumerate(((0.94, 0.35), (0.70, -0.52), (0.46, 0.78))):
            ring = add_torus(f"Astrolabe_{idx}", (0, 3.85, 0.20), rad, 0.035, astro_mat, rot=(math.pi / 2 + tilt, 0.2, 0))
            ring.keyframe_insert(data_path="rotation_euler", frame=1)
            ring.rotation_euler = (math.pi / 2 + tilt, 0.2 + (idx + 1) * 0.85, 0.95)
            ring.keyframe_insert(data_path="rotation_euler", frame=frames)

    elif room_id == "mur":
        frame_mat = make_mat(
            "GalleryFrame",
            (0.32, 0.20, 0.44),
            rough=0.36,
            emit_rgb=(0.76, 0.52, 0.98),
            emit_strength=0.95,
        )
        for i in range(4):
            side = -1 if i % 2 == 0 else 1
            add_box(f"Artwork_{i}", (side * 0.92, 1.5 + i * 0.92, 0.20), (0.06, 0.56, 0.74), frame_mat, rot=(0, 0, -side * 0.20))

    elif room_id == "observatoire":
        for i in range(8):
            a = (i / 8.0) * math.pi * 2
            orb = add_sphere(
                f"StarOrb_{i}",
                (math.cos(a) * 0.74, 2.9 + (i % 3) * 0.75, 0.22 + math.sin(a) * 0.52),
                0.072,
                emblem_mat if i % 2 == 0 else accent_glow,
            )
            orb.keyframe_insert(data_path="location", frame=1)
            orb.location = (math.cos(a + 0.75) * 0.88, orb.location.y, 0.28 + math.sin(a + 0.75) * 0.58)
            orb.keyframe_insert(data_path="location", frame=frames)


def animate_traversal_camera(scene, frames: int):
    cam_data = bpy.data.cameras.new("PassageCam")
    cam_data.lens = 25.0
    cam_obj = bpy.data.objects.new("PassageCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # La caméra franchit les 4 arches origami et s'approche du portail doré/coloré sans saturer en blanc pur
    cam_obj.location = (0.0, -1.05, 0.14)
    cam_obj.rotation_euler = (math.pi / 2, 0.0, 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=1)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=1)

    cam_obj.location = (0.0, 2.45, 0.18)
    cam_obj.rotation_euler = (math.pi / 2 + 0.014, 0.012, 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=frames // 2)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=frames // 2)

    cam_obj.location = (0.0, 5.45, 0.20)
    cam_obj.rotation_euler = (math.pi / 2, 0.0, 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=frames)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=frames)


THEMES = {
    "chambre": {
        "world_rgb": (0.05, 0.02, 0.05),
        "dark_rgb": (0.09, 0.05, 0.08),
        "wall_rgb": (0.34, 0.17, 0.23),
        "trim_rgb": (0.86, 0.56, 0.66),
        "glow_rgb": (0.98, 0.74, 0.56),
        "accent_rgb": (0.96, 0.58, 0.74),
        "glow_strength": 2.35,
    },
    "atelier": {
        "world_rgb": (0.05, 0.03, 0.02),
        "dark_rgb": (0.09, 0.06, 0.04),
        "wall_rgb": (0.32, 0.22, 0.13),
        "trim_rgb": (0.88, 0.66, 0.36),
        "glow_rgb": (0.98, 0.78, 0.46),
        "accent_rgb": (0.98, 0.72, 0.30),
        "glow_strength": 2.35,
    },
    "vigie": {
        "world_rgb": (0.015, 0.03, 0.07),
        "dark_rgb": (0.04, 0.07, 0.13),
        "wall_rgb": (0.13, 0.20, 0.34),
        "trim_rgb": (0.42, 0.70, 0.96),
        "glow_rgb": (0.48, 0.78, 0.98),
        "accent_rgb": (0.32, 0.72, 1.0),
        "glow_strength": 2.25,
    },
    "mur": {
        "world_rgb": (0.04, 0.02, 0.07),
        "dark_rgb": (0.08, 0.05, 0.13),
        "wall_rgb": (0.24, 0.16, 0.34),
        "trim_rgb": (0.74, 0.56, 0.95),
        "glow_rgb": (0.80, 0.62, 0.98),
        "accent_rgb": (0.76, 0.48, 0.98),
        "glow_strength": 2.25,
    },
    "observatoire": {
        "world_rgb": (0.025, 0.025, 0.055),
        "dark_rgb": (0.06, 0.06, 0.11),
        "wall_rgb": (0.18, 0.17, 0.28),
        "trim_rgb": (0.90, 0.74, 0.44),
        "glow_rgb": (0.96, 0.80, 0.52),
        "accent_rgb": (0.95, 0.76, 0.38),
        "glow_strength": 2.35,
    },
}


def main():
    out_root = parse_out_dir()
    force = "--force" in sys.argv
    frames = 30  # 1.25s @ 24 ips de traversée 3D intérieure pure par pièce
    for room_id, cfg in THEMES.items():
        room_dir = os.path.join(out_root, room_id)
        os.makedirs(room_dir, exist_ok=True)
        existing = [f for f in os.listdir(room_dir) if f.endswith(".png")]
        if not force and len(existing) >= frames:
            print(f"[SKIP CACHED] {room_id} ({len(existing)} frames)")
            continue
        print(f"[BLENDER FORGE] Rendering 3D origami threshold for {room_id}...")
        clear_scene()
        scene = bpy.context.scene
        configure_render(scene, os.path.join(room_dir, "frame_"), cfg["world_rgb"], frames=frames)
        mats = build_paper_corridor(cfg)
        add_room_signature(room_id, mats, frames)
        animate_traversal_camera(scene, frames)
        bpy.ops.render.render(animation=True)
        print(f"[DONE] {room_id}")


if __name__ == "__main__":
    main()
