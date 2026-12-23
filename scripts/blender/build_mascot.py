"""
Blender 4.x procedural build script for the PaisaEvide? Malayali Uncle mascot.

Usage:
  blender --background --python scripts/blender/build_mascot.py
  blender --background --python scripts/blender/build_mascot.py -- --draco
  blender --background --python scripts/blender/build_mascot.py -- --output public/models/paisaevide-uncle.glb
"""

import argparse
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Build PaisaEvide? Uncle GLB")
    parser.add_argument(
        "--output",
        default=os.path.join("public", "models", "paisaevide-uncle.glb"),
        help="Output GLB path",
    )
    parser.add_argument(
        "--draco",
        action="store_true",
        help="Enable Draco mesh compression during glTF export",
    )
    return parser.parse_args(argv)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, alpha)


def make_material(name, hex_color, roughness=0.75, metallic=0.0, alpha=1.0, transmission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color, alpha=1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if "Transmission Weight" in bsdf.inputs and transmission > 0.0:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    return mat


def assign_material(obj, mat):
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_cylinder(name, radius, depth, location, vertices=20, rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        assign_material(obj, mat)
    shade_smooth(obj)
    return obj


def add_uv_sphere(name, radius, location, segments=24, ring_count=16, scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=ring_count, radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        assign_material(obj, mat)
    shade_smooth(obj)
    return obj


def add_cube(name, size, location, scale=(1, 1, 1), rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cube_add(size=size, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        assign_material(obj, mat)
    return obj


def add_torus(name, major_radius, minor_radius, location, rotation=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=24,
        minor_segments=10,
        major_radius=major_radius,
        minor_radius=minor_radius,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        assign_material(obj, mat)
    shade_smooth(obj)
    return obj


def build_head_with_shapekeys(mats):
    """Build the uncle head mesh with Basis, mood_payday, mood_judging, mood_shocked, mood_saved, blink."""
    head = add_uv_sphere(
        "mascot_head",
        radius=0.125,
        location=(0, 0, 1.48),
        segments=28,
        ring_count=20,
        scale=(0.94, 0.98, 1.12),
        mat=mats["skin"],
    )

    # Ensure Basis shape key
    head.shape_key_add(name="Basis", from_mix=False)
    basis_verts = [v.co.copy() for v in head.data.vertices]

    def add_mood_key(key_name, deform_fn):
        sk = head.shape_key_add(name=key_name, from_mix=False)
        for i, co in enumerate(basis_verts):
            sk.data[i].co = deform_fn(co.copy())
        sk.value = 0.0
        return sk

    # Front of face is -Y in Blender (facing camera at -Y)
    def is_front(co):
        return co.y < -0.05

    def payday_deform(co):
        if is_front(co):
            # Raised brows + cheerful cheeks
            if 1.51 < co.z < 1.56 and abs(co.x) < 0.07:
                co.z += 0.008
            if 1.40 < co.z < 1.45 and abs(co.x) > 0.03:
                co.z += 0.006
                co.y -= 0.005
        return co

    def judging_deform(co):
        if is_front(co):
            # Left brow raised, right brow lowered/squinted
            if 1.51 < co.z < 1.56:
                if co.x > 0.015:
                    co.z += 0.010
                elif co.x < -0.015:
                    co.z -= 0.007
            # Slight lip purse
            if 1.38 < co.z < 1.42 and abs(co.x) < 0.04:
                co.y -= 0.004
        return co

    def shocked_deform(co):
        if is_front(co):
            # Both brows high, jaw/mouth dropped
            if 1.51 < co.z < 1.57 and abs(co.x) < 0.075:
                co.z += 0.014
            if 1.36 < co.z < 1.41 and abs(co.x) < 0.045:
                co.z -= 0.014
                co.y += 0.006
        return co

    def saved_deform(co):
        if is_front(co):
            # Gentle relieved smile + relaxed brows
            if 1.51 < co.z < 1.55 and abs(co.x) < 0.07:
                co.z += 0.004
            if 1.39 < co.z < 1.43 and abs(co.x) < 0.05:
                co.z += 0.004
                co.y -= 0.004
        return co

    def blink_deform(co):
        if is_front(co) and 1.47 < co.z < 1.52 and 0.018 < abs(co.x) < 0.07:
            co.z -= 0.009
            co.y -= 0.003
        return co

    add_mood_key("mood_payday", payday_deform)
    add_mood_key("mood_judging", judging_deform)
    add_mood_key("mood_shocked", shocked_deform)
    add_mood_key("mood_saved", saved_deform)
    add_mood_key("blink", blink_deform)

    return head


def build_mascot_parts(mats):
    parts = {}

    # 1. Sandals grounded cleanly at Z = 0 (thickness 0.025 -> center Z = 0.0125)
    parts["sandal_L"] = add_cube(
        "sandal_L", 1.0, (0.095, -0.02, 0.0125), scale=(0.085, 0.21, 0.025), mat=mats["sandal"]
    )
    parts["sandal_R"] = add_cube(
        "sandal_R", 1.0, (-0.095, -0.02, 0.0125), scale=(0.085, 0.21, 0.025), mat=mats["sandal"]
    )
    parts["strap_L"] = add_cube(
        "sandal_strap_L", 1.0, (0.095, -0.04, 0.032), scale=(0.088, 0.045, 0.018), mat=mats["sandal"]
    )
    parts["strap_R"] = add_cube(
        "sandal_strap_R", 1.0, (-0.095, -0.04, 0.032), scale=(0.088, 0.045, 0.018), mat=mats["sandal"]
    )

    # 2. Ankles & Feet
    parts["foot_L"] = add_cube(
        "foot_L", 1.0, (0.095, -0.02, 0.045), scale=(0.072, 0.17, 0.04), mat=mats["skin"]
    )
    parts["foot_R"] = add_cube(
        "foot_R", 1.0, (-0.095, -0.02, 0.045), scale=(0.072, 0.17, 0.04), mat=mats["skin"]
    )
    parts["ankle_L"] = add_cylinder("ankle_L", 0.042, 0.14, (0.095, 0.0, 0.12), mat=mats["skin"])
    parts["ankle_R"] = add_cylinder("ankle_R", 0.042, 0.14, (-0.095, 0.0, 0.12), mat=mats["skin"])

    # 3. Kerala Mundu (Off-white #F4F1EC) + Crimson (#9E1B08) & Orange (#E05319) hem + vertical fold stripe
    parts["mundu"] = add_cylinder(
        "mundu_tube", 0.205, 0.80, (0, 0, 0.54), vertices=28, mat=mats["fabric"]
    )
    parts["mundu_stripe_crimson"] = add_cylinder(
        "mundu_border_crimson", 0.208, 0.032, (0, 0, 0.19), vertices=28, mat=mats["crimson"]
    )
    parts["mundu_stripe_orange"] = add_cylinder(
        "mundu_border_orange", 0.208, 0.020, (0, 0, 0.16), vertices=28, mat=mats["orange"]
    )
    parts["mundu_vert_crimson"] = add_cube(
        "mundu_vertical_crimson", 1.0, (0.072, -0.203, 0.54), scale=(0.014, 0.010, 0.78), mat=mats["crimson"]
    )
    parts["mundu_vert_orange"] = add_cube(
        "mundu_vertical_orange", 1.0, (0.088, -0.201, 0.54), scale=(0.010, 0.010, 0.78), mat=mats["orange"]
    )

    # 4. White Half-Sleeve Shirt + Rounded Shoulders + Pocket Trim + Clipped Black Pen
    parts["shirt_torso"] = add_cylinder(
        "shirt_torso", 0.204, 0.44, (0, 0, 1.09), vertices=28, mat=mats["fabric"]
    )
    parts["shirt_shoulders"] = add_uv_sphere(
        "shirt_shoulders", 0.205, (0, 0, 1.29), scale=(1.04, 0.94, 0.42), mat=mats["fabric"]
    )
    parts["shirt_belly"] = add_uv_sphere(
        "shirt_belly", 0.215, (0, -0.02, 1.03), scale=(1.02, 0.96, 0.92), mat=mats["fabric"]
    )
    parts["shirt_collar"] = add_torus(
        "shirt_collar", 0.082, 0.018, (0, 0, 1.335), rotation=(0.1, 0, 0), mat=mats["fabric"]
    )

    # Left shirt pocket with Crimson & Orange trim + black clipped pen
    parts["pocket"] = add_cube(
        "shirt_pocket", 1.0, (0.085, -0.198, 1.15), scale=(0.068, 0.014, 0.078), mat=mats["fabric"]
    )
    parts["pocket_trim_crimson"] = add_cube(
        "pocket_trim_crimson", 1.0, (0.085, -0.202, 1.186), scale=(0.069, 0.012, 0.010), mat=mats["crimson"]
    )
    parts["pocket_trim_orange"] = add_cube(
        "pocket_trim_orange", 1.0, (0.085, -0.202, 1.175), scale=(0.069, 0.012, 0.008), mat=mats["orange"]
    )
    parts["clipped_pen"] = add_cylinder(
        "clipped_pen", 0.006, 0.085, (0.064, -0.206, 1.17), vertices=10, mat=mats["ink"]
    )

    # Sleeves & Arms (connected cleanly from shoulders to hands)
    parts["sleeve_L"] = add_cylinder(
        "sleeve_L", 0.064, 0.16, (0.24, 0, 1.24), rotation=(0, -0.35, 0), mat=mats["fabric"]
    )
    parts["sleeve_R"] = add_cylinder(
        "sleeve_R", 0.064, 0.16, (-0.24, -0.01, 1.24), rotation=(0.15, 0.35, 0), mat=mats["fabric"]
    )
    parts["arm_L"] = add_cylinder(
        "arm_L", 0.044, 0.30, (0.29, -0.02, 1.05), rotation=(0.15, -0.12, 0), mat=mats["skin"]
    )
    parts["arm_R"] = add_cylinder(
        "arm_R", 0.044, 0.26, (-0.24, -0.12, 1.13), rotation=(1.05, 0.15, 0), mat=mats["skin"]
    )
    parts["hand_L"] = add_uv_sphere("hand_L", 0.042, (0.31, -0.05, 0.90), mat=mats["skin"])
    parts["hand_R"] = add_uv_sphere("hand_R", 0.042, (-0.21, -0.22, 1.06), mat=mats["skin"])

    # 5. Neck, Head (with Shape Keys), Hair + Grey Temples, Mustache, Round Glasses
    parts["neck"] = add_cylinder("neck", 0.052, 0.09, (0, 0, 1.35), mat=mats["skin"])
    parts["head"] = build_head_with_shapekeys(mats)

    parts["hair_cap"] = add_uv_sphere(
        "hair_cap", 0.128, (0, 0.014, 1.515), scale=(0.96, 1.0, 0.96), mat=mats["hair"]
    )
    parts["temple_L"] = add_uv_sphere(
        "temple_grey_L", 0.036, (0.108, 0.0, 1.49), scale=(0.45, 0.9, 1.1), mat=mats["grey_hair"]
    )
    parts["temple_R"] = add_uv_sphere(
        "temple_grey_R", 0.036, (-0.108, 0.0, 1.49), scale=(0.45, 0.9, 1.1), mat=mats["grey_hair"]
    )

    # Curved black handlebar mustache
    parts["mustache_L"] = add_cylinder(
        "mustache_L", 0.012, 0.065, (0.028, -0.126, 1.432), rotation=(0.2, 1.25, 0.15), mat=mats["hair"]
    )
    parts["mustache_R"] = add_cylinder(
        "mustache_R", 0.012, 0.065, (-0.028, -0.126, 1.432), rotation=(0.2, -1.25, -0.15), mat=mats["hair"]
    )

    # Ears, Nose, Eyes & Brows
    parts["ear_L"] = add_uv_sphere(
        "ear_L", 0.026, (0.122, 0.01, 1.475), scale=(0.55, 0.8, 1.15), mat=mats["skin"]
    )
    parts["ear_R"] = add_uv_sphere(
        "ear_R", 0.026, (-0.122, 0.01, 1.475), scale=(0.55, 0.8, 1.15), mat=mats["skin"]
    )
    parts["nose"] = add_uv_sphere(
        "nose", 0.022, (0, -0.124, 1.468), scale=(0.95, 1.05, 0.9), mat=mats["skin"]
    )
    parts["eye_white_L"] = add_uv_sphere("eye_white_L", 0.017, (0.042, -0.109, 1.492), scale=(1.0, 0.6, 1.0), mat=mats["fabric"])
    parts["eye_white_R"] = add_uv_sphere("eye_white_R", 0.017, (-0.042, -0.109, 1.492), scale=(1.0, 0.6, 1.0), mat=mats["fabric"])
    parts["eye_L"] = add_uv_sphere("eye_L", 0.010, (0.042, -0.118, 1.492), mat=mats["ink"])
    parts["eye_R"] = add_uv_sphere("eye_R", 0.010, (-0.042, -0.118, 1.492), mat=mats["ink"])
    parts["brow_L"] = add_cube(
        "brow_L", 1.0, (0.042, -0.116, 1.522), scale=(0.042, 0.012, 0.011), rotation=(0, 0, -0.08), mat=mats["hair"]
    )
    parts["brow_R"] = add_cube(
        "brow_R", 1.0, (-0.042, -0.116, 1.522), scale=(0.042, 0.012, 0.011), rotation=(0, 0, 0.08), mat=mats["hair"]
    )

    # Round glasses (#111111) + temple arms
    parts["glass_frame_L"] = add_torus(
        "glass_frame_L", 0.028, 0.004, (0.042, -0.124, 1.492), rotation=(math.pi / 2, 0, 0), mat=mats["ink"]
    )
    parts["glass_frame_R"] = add_torus(
        "glass_frame_R", 0.028, 0.004, (-0.042, -0.124, 1.492), rotation=(math.pi / 2, 0, 0), mat=mats["ink"]
    )
    parts["glass_bridge"] = add_cylinder(
        "glass_bridge", 0.0035, 0.028, (0, -0.126, 1.494), rotation=(0, math.pi / 2, 0), mat=mats["ink"]
    )
    parts["glass_arm_L"] = add_cylinder(
        "glass_arm_L", 0.003, 0.12, (0.095, -0.06, 1.495), rotation=(math.pi / 2, 0, -0.18), mat=mats["ink"]
    )
    parts["glass_arm_R"] = add_cylinder(
        "glass_arm_R", 0.003, 0.12, (-0.095, -0.06, 1.495), rotation=(math.pi / 2, 0, 0.18), mat=mats["ink"]
    )

    # 6. Tapered Glass Chaya Tumbler (parented to right hand)
    bpy.ops.mesh.primitive_cone_add(
        vertices=18, radius1=0.025, radius2=0.034, depth=0.092, location=(-0.21, -0.22, 1.105)
    )
    chaya_glass = bpy.context.active_object
    chaya_glass.name = "chaya_glass"
    assign_material(chaya_glass, mats["glass"])
    shade_smooth(chaya_glass)
    parts["chaya_glass"] = chaya_glass

    bpy.ops.mesh.primitive_cone_add(
        vertices=18, radius1=0.022, radius2=0.029, depth=0.060, location=(-0.21, -0.22, 1.095)
    )
    chaya_liquid = bpy.context.active_object
    chaya_liquid.name = "chaya_liquid"
    assign_material(chaya_liquid, mats["chaya"])
    shade_smooth(chaya_liquid)
    parts["chaya_liquid"] = chaya_liquid

    return parts


def setup_armature_and_actions(parts):
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "MascotRig"
    arm_data = arm_obj.data
    arm_data.name = "MascotRigData"

    # Replace default bone
    eb = arm_data.edit_bones
    for b in list(eb):
        eb.remove(b)

    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = parent
        return b

    root = add_bone("root", (0, 0, 0), (0, 0, 0.25))
    hips = add_bone("hips", (0, 0, 0.85), (0, 0, 1.0), parent=root)
    spine = add_bone("spine", (0, 0, 1.0), (0, 0, 1.32), parent=hips)
    head_bone = add_bone("head", (0, 0, 1.32), (0, 0, 1.65), parent=spine)
    arm_r = add_bone("arm.R", (-0.20, 0, 1.26), (-0.26, -0.08, 1.10), parent=spine)
    hand_r = add_bone("hand.R", (-0.26, -0.08, 1.10), (-0.21, -0.22, 1.06), parent=arm_r)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Parent parts to bones so transforms stay crisp and lightweight
    head_parts = [
        "neck", "head", "hair_cap", "temple_L", "temple_R",
        "ear_L", "ear_R", "nose", "eye_white_L", "eye_white_R", "eye_L", "eye_R", "brow_L", "brow_R",
        "mustache_L", "mustache_R",
        "glass_frame_L", "glass_frame_R", "glass_bridge", "glass_arm_L", "glass_arm_R",
    ]
    spine_parts = [
        "shirt_torso", "shirt_shoulders", "shirt_belly", "shirt_collar", "pocket",
        "pocket_trim_crimson", "pocket_trim_orange", "clipped_pen",
        "sleeve_L", "sleeve_R", "arm_L", "hand_L",
    ]
    hips_parts = [
        "mundu", "mundu_stripe_crimson", "mundu_stripe_orange",
        "mundu_vert_crimson", "mundu_vert_orange",
    ]
    root_parts = [
        "sandal_L", "sandal_R", "strap_L", "strap_R",
        "foot_L", "foot_R", "ankle_L", "ankle_R",
    ]
    arm_r_parts = ["arm_R"]
    hand_r_parts = ["hand_R", "chaya_glass", "chaya_liquid"]

    def parent_to_bone(part_names, bone_name):
        for p_name in part_names:
            obj = parts[p_name]
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            arm_obj.select_set(True)
            bpy.context.view_layer.objects.active = arm_obj
            arm_obj.data.bones.active = arm_obj.data.bones[bone_name]
            bpy.ops.object.parent_set(type="BONE", keep_transform=True)

    parent_to_bone(head_parts, "head")
    parent_to_bone(spine_parts, "spine")
    parent_to_bone(hips_parts, "hips")
    parent_to_bone(root_parts, "root")
    parent_to_bone(arm_r_parts, "arm.R")
    parent_to_bone(hand_r_parts, "hand.R")

    # Create NLA Actions
    arm_obj.animation_data_create()

    def create_action(name, keyframe_fn, frame_start=1, frame_end=30):
        action = bpy.data.actions.new(name=name)
        arm_obj.animation_data.action = action
        bpy.context.scene.frame_start = frame_start
        bpy.context.scene.frame_end = frame_end
        keyframe_fn(arm_obj)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, frame_start, action)
        strip.action_frame_start = frame_start
        strip.action_frame_end = frame_end
        strip.extrapolation = "NOTHING"
        arm_obj.animation_data.action = None

    def reset_pose(rig):
        for pb in rig.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0, 0, 0)

    def anim_enter_right(rig):
        reset_pose(rig)
        root_pb = rig.pose.bones["root"]
        root_pb.location = (0.85, 0, 0)
        root_pb.keyframe_insert(data_path="location", frame=1)
        root_pb.location = (0.25, 0, 0.03)
        root_pb.keyframe_insert(data_path="location", frame=14)
        root_pb.location = (0.0, 0, 0)
        root_pb.keyframe_insert(data_path="location", frame=24)

    def anim_idle_chaya(rig):
        reset_pose(rig)
        spine_pb = rig.pose.bones["spine"]
        hand_pb = rig.pose.bones["hand.R"]
        for f, z_off, sip_rot in [(1, 0.0, 0.0), (24, 0.012, 0.14), (48, 0.0, 0.0)]:
            spine_pb.location = (0, 0, z_off)
            spine_pb.keyframe_insert(data_path="location", frame=f)
            hand_pb.rotation_euler = (sip_rot, 0, 0)
            hand_pb.keyframe_insert(data_path="rotation_euler", frame=f)

    def anim_react_judging(rig):
        reset_pose(rig)
        head_pb = rig.pose.bones["head"]
        for f, rot in [(1, (0, 0, 0)), (10, (0.08, 0.14, 0.05)), (28, (0, 0, 0))]:
            head_pb.rotation_euler = rot
            head_pb.keyframe_insert(data_path="rotation_euler", frame=f)

    def anim_react_shocked(rig):
        reset_pose(rig)
        hips_pb = rig.pose.bones["hips"]
        head_pb = rig.pose.bones["head"]
        for f, loc, rot in [
            (1, (0, 0, 0), (0, 0, 0)),
            (7, (0, 0.05, 0.04), (-0.14, 0, 0)),
            (22, (0, 0, 0), (0, 0, 0)),
        ]:
            hips_pb.location = loc
            hips_pb.keyframe_insert(data_path="location", frame=f)
            head_pb.rotation_euler = rot
            head_pb.keyframe_insert(data_path="rotation_euler", frame=f)

    def anim_react_saved(rig):
        reset_pose(rig)
        head_pb = rig.pose.bones["head"]
        for f, rot in [(1, (0, 0, 0)), (10, (0.12, 0, 0)), (20, (-0.04, 0, 0)), (28, (0, 0, 0))]:
            head_pb.rotation_euler = rot
            head_pb.keyframe_insert(data_path="rotation_euler", frame=f)

    create_action("idle_chaya", anim_idle_chaya, 1, 48)
    create_action("enter_right", anim_enter_right, 1, 24)
    create_action("react_judging", anim_react_judging, 1, 28)
    create_action("react_shocked", anim_react_shocked, 1, 22)
    create_action("react_saved", anim_react_saved, 1, 28)

    # Reset pose to neutral rest state at center (X=0, Z=0) for clean GLB default pose
    reset_pose(arm_obj)
    bpy.context.scene.frame_set(0)

    return arm_obj


def main():
    args = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)

    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    mats = {
        "fabric": make_material("OffWhiteFabric", "#F4F1EC", roughness=0.85),
        "crimson": make_material("DeepCrimson", "#9E1B08", roughness=0.72),
        "orange": make_material("BurntOrange", "#E05319", roughness=0.70),
        "ink": make_material("InkBlack", "#111111", roughness=0.35, metallic=0.2),
        "skin": make_material("WarmSkin", "#D4966A", roughness=0.62),
        "hair": make_material("HairBlack", "#1B1B1D", roughness=0.78),
        "grey_hair": make_material("TempleGrey", "#9CA3AF", roughness=0.78),
        "sandal": make_material("SandalBrown", "#4A2C1D", roughness=0.80),
        "glass": make_material("ChayaGlass", "#E8F4F8", roughness=0.12, alpha=0.38, transmission=0.75),
        "chaya": make_material("ChayaTea", "#B5651D", roughness=0.25),
    }

    parts = build_mascot_parts(mats)
    setup_armature_and_actions(parts)

    out_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_morph=True,
        export_animations=True,
        export_nla_strips=True,
        export_draco_mesh_compression_enable=args.draco,
    )
    print(f"Exported PaisaEvide? mascot GLB to: {out_path}")


if __name__ == "__main__":
    main()
