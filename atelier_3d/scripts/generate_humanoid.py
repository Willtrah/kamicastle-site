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
    
    # Join parts into single CharacterMesh
    bpy.ops.object.select_all(action='DESELECT')
    for obj, _ in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0][0]
    bpy.ops.object.join()
    body_obj = bpy.context.active_object
    body_obj.name = "CharacterMesh"
    
    # Add material
    mat = bpy.data.materials.new(name="M_Character")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.15, 0.55, 0.85, 1.0) # Stylized cyan-blue suit
        bsdf.inputs['Roughness'].default_value = 0.4
    body_obj.data.materials.append(mat)
    
    # Parent to Armature with automatic weights
    bpy.ops.object.select_all(action='DESELECT')
    body_obj.select_set(True)
    armature_obj.select_set(True)
    bpy.context.view_layer.objects.active = armature_obj
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    
    # 3. Create Animations (Idle, Walk, Run)
    armature_obj.animation_data_create()
    
    # --- ANIMATION 1: IDLE ---
    idle_action = bpy.data.actions.new(name="idle")
    armature_obj.animation_data.action = idle_action
    
    # Animate spine & arms subtle breathing over 40 frames
    bpy.context.view_layer.objects.active = armature_obj
    bpy.ops.object.mode_set(mode='POSE')
    
    pose_bones = armature_obj.pose.bones
    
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
    
    # --- ANIMATION 2: WALK ---
    walk_action = bpy.data.actions.new(name="walk")
    armature_obj.animation_data.action = walk_action
    
    # 30 frames walk cycle
    for frame, leg_l_rot, leg_r_rot, arm_l_rot, arm_r_rot in [
        (1, 25, -25, -20, 20),
        (8, 0, 0, 0, 0),
        (15, -25, 25, 20, -20),
        (22, 0, 0, 0, 0),
        (30, 25, -25, -20, 20),
    ]:
        pose_bones["UpperLeg.L"].rotation_euler = (math.radians(leg_l_rot), 0, 0)
        pose_bones["UpperLeg.L"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperLeg.R"].rotation_euler = (math.radians(leg_r_rot), 0, 0)
        pose_bones["UpperLeg.R"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperArm.L"].rotation_euler = (math.radians(arm_l_rot), 0, 0)
        pose_bones["UpperArm.L"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperArm.R"].rotation_euler = (math.radians(arm_r_rot), 0, 0)
        pose_bones["UpperArm.R"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
    track_walk = armature_obj.animation_data.nla_tracks.new()
    track_walk.name = "track_walk"
    track_walk.strips.new("walk", 1, walk_action)
    
    # --- ANIMATION 3: RUN ---
    run_action = bpy.data.actions.new(name="run")
    armature_obj.animation_data.action = run_action
    
    # 18 frames fast run cycle with bent knees & arms
    for frame, leg_l_rot, leg_r_rot, arm_l_rot, arm_r_rot in [
        (1, 45, -45, -40, 40),
        (5, 0, 0, 0, 0),
        (9, -45, 45, 40, -40),
        (14, 0, 0, 0, 0),
        (18, 45, -45, -40, 40),
    ]:
        pose_bones["UpperLeg.L"].rotation_euler = (math.radians(leg_l_rot), 0, 0)
        pose_bones["UpperLeg.L"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperLeg.R"].rotation_euler = (math.radians(leg_r_rot), 0, 0)
        pose_bones["UpperLeg.R"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperArm.L"].rotation_euler = (math.radians(arm_l_rot), 0, 0)
        pose_bones["UpperArm.L"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
        pose_bones["UpperArm.R"].rotation_euler = (math.radians(arm_r_rot), 0, 0)
        pose_bones["UpperArm.R"].keyframe_insert(data_path='rotation_euler', frame=frame)
        
    track_run = armature_obj.animation_data.nla_tracks.new()
    track_run.name = "track_run"
    track_run.strips.new("run", 1, run_action)
    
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
        export_nla_strips=True,
        export_def_bones=True,
        export_skins=True
    )
    print(f"SUCCESS: Character successfully exported to {output_file}")

if __name__ == "__main__":
    create_humanoid()
