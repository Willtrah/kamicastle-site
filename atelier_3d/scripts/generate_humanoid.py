"""
generate_humanoid.py
Procedural generic humanoid model with skeleton and 3 animations (idle, walk, run).
Exportable to GLTF/GLB with full skinning and action tracks.
License: MIT / CC0 compatible.
"""

import bpy
import math
import os

def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def create_humanoid():
    clean_scene()
    
    # 1. Create Armature
    armature_data = bpy.data.armatures.new("Humanoid_Armature")
    armature_obj = bpy.data.objects.new("CharacterRig", armature_data)
    bpy.context.collection.objects.link(armature_obj)
    bpy.context.view_layer.objects.active = armature_obj
    armature_obj.select_set(True)
    
    bpy.ops.object.mode_set(mode='EDIT')
    edit_bones = armature_data.edit_bones
    
    # Define bone hierarchy
    # Humanoid standard height ~1.70m
    hips = edit_bones.new("Hips")
    hips.head = (0, 0, 0.95)
    hips.tail = (0, 0, 1.05)
    
    spine = edit_bones.new("Spine")
    spine.head = (0, 0, 1.05)
    spine.tail = (0, 0, 1.25)
    spine.parent = hips
    
    chest = edit_bones.new("Chest")
    chest.head = (0, 0, 1.25)
    chest.tail = (0, 0, 1.45)
    chest.parent = spine
    
    neck = edit_bones.new("Neck")
    neck.head = (0, 0, 1.45)
    neck.tail = (0, 0, 1.55)
    neck.parent = chest
    
    head = edit_bones.new("Head")
    head.head = (0, 0, 1.55)
    head.tail = (0, 0, 1.75)
    head.parent = neck
    
    # Left Arm
    arm_l = edit_bones.new("UpperArm.L")
    arm_l.head = (0.20, 0, 1.40)
    arm_l.tail = (0.45, 0, 1.20)
    arm_l.parent = chest
    
    forearm_l = edit_bones.new("Forearm.L")
    forearm_l.head = (0.45, 0, 1.20)
    forearm_l.tail = (0.65, 0, 1.00)
    forearm_l.parent = arm_l
    
    # Right Arm
    arm_r = edit_bones.new("UpperArm.R")
    arm_r.head = (-0.20, 0, 1.40)
    arm_r.tail = (-0.45, 0, 1.20)
    arm_r.parent = chest
    
    forearm_r = edit_bones.new("Forearm.R")
    forearm_r.head = (-0.45, 0, 1.20)
    forearm_r.tail = (-0.65, 0, 1.00)
    forearm_r.parent = arm_r
    
    # Left Leg
    thigh_l = edit_bones.new("UpperLeg.L")
    thigh_l.head = (0.12, 0, 0.95)
    thigh_l.tail = (0.12, 0, 0.50)
    thigh_l.parent = hips
    
    shin_l = edit_bones.new("LowerLeg.L")
    shin_l.head = (0.12, 0, 0.50)
    shin_l.tail = (0.12, 0, 0.08)
    shin_l.parent = thigh_l
    
    foot_l = edit_bones.new("Foot.L")
    foot_l.head = (0.12, 0, 0.08)
    foot_l.tail = (0.12, 0.15, 0.0)
    foot_l.parent = shin_l
    
    # Right Leg
    thigh_r = edit_bones.new("UpperLeg.R")
    thigh_r.head = (-0.12, 0, 0.95)
    thigh_r.tail = (-0.12, 0, 0.50)
    thigh_r.parent = hips
    
    shin_r = edit_bones.new("LowerLeg.R")
    shin_r.head = (-0.12, 0, 0.50)
    shin_r.tail = (-0.12, 0, 0.08)
    shin_r.parent = thigh_r
    
    foot_r = edit_bones.new("Foot.R")
    foot_r.head = (-0.12, 0, 0.08)
    foot_r.tail = (-0.12, 0.15, 0.0)
    foot_r.parent = shin_r
    
    bpy.ops.object.mode_set(mode='OBJECT')
    
    # 2. Create stylized humanoid body mesh
    parts = []
    
    # Head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.12, location=(0, 0, 1.62))
    head_mesh = bpy.context.active_object
    parts.append((head_mesh, "Head"))
    
    # Torso (Chest + Spine)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 1.25))
    torso_mesh = bpy.context.active_object
    torso_mesh.scale = (0.32, 0.18, 0.45)
    bpy.ops.object.transform_apply(scale=True)
    parts.append((torso_mesh, "Chest"))
    
    # Hips / Pelvis
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.98))
    hips_mesh = bpy.context.active_object
    hips_mesh.scale = (0.28, 0.16, 0.15)
    bpy.ops.object.transform_apply(scale=True)
    parts.append((hips_mesh, "Hips"))
    
    # Left Arm parts
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.30, location=(0.32, 0, 1.30))
    uarm_l = bpy.context.active_object
    uarm_l.rotation_euler = (0, math.radians(-35), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append((uarm_l, "UpperArm.L"))
    
    bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.30, location=(0.55, 0, 1.10))
    farm_l = bpy.context.active_object
    farm_l.rotation_euler = (0, math.radians(-35), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append((farm_l, "Forearm.L"))
    
    # Right Arm parts
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.30, location=(-0.32, 0, 1.30))
    uarm_r = bpy.context.active_object
    uarm_r.rotation_euler = (0, math.radians(35), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append((uarm_r, "UpperArm.R"))
    
    bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.30, location=(-0.55, 0, 1.10))
    farm_r = bpy.context.active_object
    farm_r.rotation_euler = (0, math.radians(35), 0)
    bpy.ops.object.transform_apply(rotation=True)
    parts.append((farm_r, "Forearm.R"))
    
    # Left Leg parts
    bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.45, location=(0.12, 0, 0.72))
    uleg_l = bpy.context.active_object
    parts.append((uleg_l, "UpperLeg.L"))
    
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.45, location=(0.12, 0, 0.28))
    lleg_l = bpy.context.active_object
    parts.append((lleg_l, "LowerLeg.L"))
    
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.12, 0.06, 0.04))
    foot_l_mesh = bpy.context.active_object
    foot_l_mesh.scale = (0.09, 0.22, 0.08)
    bpy.ops.object.transform_apply(scale=True)
    parts.append((foot_l_mesh, "Foot.L"))
    
    # Right Leg parts
    bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.45, location=(-0.12, 0, 0.72))
    uleg_r = bpy.context.active_object
    parts.append((uleg_r, "UpperLeg.R"))
    
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.45, location=(-0.12, 0, 0.28))
    lleg_r = bpy.context.active_object
    parts.append((lleg_r, "LowerLeg.R"))
    
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.12, 0.06, 0.04))
    foot_r_mesh = bpy.context.active_object
    foot_r_mesh.scale = (0.09, 0.22, 0.08)
    bpy.ops.object.transform_apply(scale=True)
    parts.append((foot_r_mesh, "Foot.R"))
    
    # A travelling costume for the neutral rig. All colours and meshes are procedural.
    def pigment(name, colour, metal=0):
        item = bpy.data.materials.new(name=name)
        item.diffuse_color = (*colour, 1)
        item.use_nodes = True
        shader = item.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*colour, 1)
        shader.inputs["Roughness"].default_value = .55
        shader.inputs["Metallic"].default_value = metal
        return item

    enamel = pigment("Email de minuit", (.045,.16,.18), .26)
    lining = pigment("Doublure de cuivre", (.56,.24,.095), .25)
    brass = pigment("Laiton brosse", (.72,.46,.22), .55)
    linen = pigment("Lin clair", (.66,.51,.36))
    ink = pigment("Encre", (.048,.040,.068), .20)
    for part, bone in parts:
        part.data.materials.append(linen if bone == "Head" else (ink if bone.startswith(("Foot","LowerLeg","Forearm")) else enamel))
    def piece(name, bone, pos, size, material, shape="round"):
        if shape == "round":
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=pos)
        else:
            bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=1, radius2=.73, depth=2, location=pos)
        obj = bpy.context.object
        obj.name = name
        obj.scale = size
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        obj.data.materials.append(material)
        parts.append((obj, bone))
    piece("Tabard plisse","Hips",(0,0,1.01),(.235,.17,.19),enamel,"flare")
    piece("Ceinture","Hips",(0,0,1.075),(.212,.16,.034),brass,"flare")
    piece("Capuche","Head",(0,.044,1.65),(.143,.138,.16),enamel)
    piece("Col en laiton","Chest",(0,0,1.445),(.198,.139,.065),brass)
    piece("Broche","Chest",(0,-.103,1.31),(.044,.027,.066),lining)
    for side, sign in (("L",1),("R",-1)):
        piece("Epaulette","UpperArm."+side,(sign*.20,0,1.40),(.110,.112,.10),brass)
        piece("Coude","Forearm."+side,(sign*.45,0,1.20),(.064,.067,.06),lining)
        piece("Gant","Forearm."+side,(sign*.63,0,1.01),(.054,.066,.073),linen)
        piece("Genou","LowerLeg."+side,(sign*.12,0,.50),(.077,.08,.079),brass)
        piece("Bottine","Foot."+side,(sign*.12,-.043,.078),(.082,.148,.073),ink)
    # The folded cape moves with the chest, clear of the upper-leg pivots.
    cape_data = bpy.data.meshes.new("Plis de voyage")
    cape_data.from_pydata([(-.17,.07,1.44),(0,.115,1.46),(.17,.07,1.44),
                           (-.29,.20,.84),(0,.285,.78),(.29,.20,.84)],[],
                          [(0,3,1),(1,3,4),(1,4,5),(1,5,2)])
    cape_data.materials.append(enamel); cape_data.materials.append(lining)
    cape_data.polygons[1].material_index=1
    cape = bpy.data.objects.new("Cape de papier",cape_data)
    bpy.context.collection.objects.link(cape)
    parts.append((cape,"Chest"))

    # Each separate paper segment belongs rigidly to its joint. Keep those
    # assignments when Blender joins the meshes, including narrow forearms.
    for part, bone in parts:
        group = part.vertex_groups.new(name=bone)
        group.add(list(range(len(part.data.vertices))), 1.0, 'REPLACE')

    # Join parts into single CharacterMesh
    bpy.ops.object.select_all(action='DESELECT')
    for obj, _ in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0][0]
    bpy.ops.object.join()
    body_obj = bpy.context.active_object
    body_obj.name = "CharacterMesh"
    
    body_obj.parent = armature_obj
    modifier = body_obj.modifiers.new("Articulation", 'ARMATURE')
    modifier.object = armature_obj
    bpy.ops.object.select_all(action='DESELECT')
    armature_obj.select_set(True)
    bpy.context.view_layer.objects.active = armature_obj

    # 3. Create Animations (Idle, Walk, Run)
    armature_obj.animation_data_create()
    
    # --- ANIMATION 1: IDLE ---
    idle_action = bpy.data.actions.new(name="idle")
    armature_obj.animation_data.action = idle_action
    
    # Animate spine & arms subtle breathing over 40 frames
    bpy.context.view_layer.objects.active = armature_obj
    bpy.ops.object.mode_set(mode='POSE')
    
    pose_bones = armature_obj.pose.bones
    for bone in pose_bones:
        bone.rotation_mode = 'XYZ'

    
    # Keyframe 1
    pose_bones["Chest"].location = (0, 0, 0)
    pose_bones["Chest"].rotation_euler = (0, 0, 0)
    pose_bones["Chest"].keyframe_insert(data_path='rotation_euler', frame=1)
    pose_bones["Chest"].keyframe_insert(data_path='location', frame=1)
    
    # Keyframe 20 (inhale, slight rise)
    pose_bones["Chest"].location = (0, 0, 0.015)
    pose_bones["Chest"].rotation_euler = (math.radians(-1.5), 0, 0)
    pose_bones["Chest"].keyframe_insert(data_path='rotation_euler', frame=20)
    pose_bones["Chest"].keyframe_insert(data_path='location', frame=20)
    
    # Keyframe 40 (return)
    pose_bones["Chest"].location = (0, 0, 0)
    pose_bones["Chest"].rotation_euler = (0, 0, 0)
    pose_bones["Chest"].keyframe_insert(data_path='rotation_euler', frame=40)
    pose_bones["Chest"].keyframe_insert(data_path='location', frame=40)
    
    # Push to NLA Track
    track_idle = armature_obj.animation_data.nla_tracks.new()
    track_idle.name = "track_idle"
    track_idle.strips.new("idle", 1, idle_action)
    
    armature_obj.animation_data.action = None

    # Define a closed stride with distinct passing, contact and airborne poses.
    # Exporting one NLA track per action also works with Blender 4.5 action slots.
    def stride(name, frames, thigh, arm, knee, bounce):
        action = bpy.data.actions.new(name=name)
        armature_obj.animation_data.action = action
        for frame, phase in zip(frames, (0, .25, .5, .75, 1)):
            angle = 2 * math.pi * phase
            for side, sign in (('L', 1), ('R', -1)):
                swing = sign * math.cos(angle)
                lift = max(0, sign * math.sin(angle))
                poses = {
                    'UpperLeg': thigh * swing,
                    'LowerLeg': -knee * lift,
                    'Foot': knee * .32 * lift,
                    'UpperArm': -arm * swing,
                    'Forearm': 9 + arm * .27 * max(0, swing)
                }
                for joint, degrees in poses.items():
                    bone = pose_bones[joint + '.' + side]
                    bone.rotation_euler = (math.radians(degrees), 0, 0)
                    bone.keyframe_insert(data_path='rotation_euler', frame=frame)
            hips = pose_bones['Hips']
            hips.location = (0, bounce * math.sin(angle)**2, 0)
            hips.keyframe_insert(data_path='location', frame=frame)
        track = armature_obj.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, frames[0], action)
        armature_obj.animation_data.action = None

    track_idle.name = 'idle'
    stride('walk', (1, 8, 15, 22, 29), 24, 19, 30, .022)
    stride('run', (1, 5, 9, 13, 17), 39, 34, 62, .068)
    bpy.context.scene.frame_set(1)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    # 4. Export GLB
    script_dir = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.getcwd()
    root_dir = os.path.abspath(os.path.join(script_dir, ".."))
    output_dir = os.path.join(root_dir, "assets", "character")
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, "character.glb")
    
    bpy.ops.export_scene.gltf(
        filepath=output_file,
        export_format='GLB',
        export_apply=False,
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_def_bones=True,
        export_skins=True
    )
    print(f"SUCCESS: Character successfully exported to {output_file}")

if __name__ == "__main__":
    create_humanoid()
