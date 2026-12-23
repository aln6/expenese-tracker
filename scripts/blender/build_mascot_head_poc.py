"""
Mallu Uncle — High-Fidelity 3D Head Reconstruction Proof of Concept (Blender 5.3.1)

Builds an editable organic head + neck, eyes/eyelids, ears, side-parted hair with
grey temples, curved handlebar moustache, expressive eyebrows, and round spectacles,
saves assets-source/mascot-head-poc/blender/mallu_uncle_head.blend, and renders
all 7 diagnostic 1024x1024 views.
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix


ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
POC_DIR = os.path.join(ROOT_DIR, "assets-source", "mascot-head-poc")
BLEND_PATH = os.path.join(POC_DIR, "blender", "mallu_uncle_head.blend")
RENDER_DIR = os.path.join(POC_DIR, "renders")


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    return (
        srgb_to_linear(int(h[0:2], 16) / 255.0),
        srgb_to_linear(int(h[2:4], 16) / 255.0),
        srgb_to_linear(int(h[4:6], 16) / 255.0),
        alpha,
    )


def gaussian_3d(p, center, radii):
    dx = (p.x - center[0]) / radii[0]
    dy = (p.y - center[1]) / radii[1]
    dz = (p.z - center[2]) / radii[2]
    d2 = dx * dx + dy * dy + dz * dz
    return math.exp(-d2) if d2 < 9.0 else 0.0


def create_materials():
    mats = {}

    # 1. Warm brown skin with subtle procedural pore roughness + subsurface
    skin = bpy.data.materials.new("Skin_WarmBrown")
    skin.use_nodes = True
    nt = skin.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba("#C88358")
    bsdf.inputs["Roughness"].default_value = 0.52
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.22
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.012

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 95.0
    noise.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.035
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["skin"] = skin

    # 2. Lip material (warm deeper tone)
    lips = bpy.data.materials.new("Skin_Lips")
    lips.use_nodes = True
    lbsdf = lips.node_tree.nodes.get("Principled BSDF")
    lbsdf.inputs["Base Color"].default_value = hex_rgba("#9E5B46")
    lbsdf.inputs["Roughness"].default_value = 0.38
    mats["lips"] = lips

    # 3. Procedural radial eye material (crisp pupil, brown iris, limbal ring, warm sclera)
    eye_mat = bpy.data.materials.new("Eye_Procedural")
    eye_mat.use_nodes = True
    nt = eye_mat.node_tree
    eb = nt.nodes.get("Principled BSDF")
    eb.inputs["Roughness"].default_value = 0.06
    if "Coat Weight" in eb.inputs:
        eb.inputs["Coat Weight"].default_value = 1.0
    if "Coat Roughness" in eb.inputs:
        eb.inputs["Coat Roughness"].default_value = 0.02

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    vlen = nt.nodes.new("ShaderNodeVectorMath")
    vlen.operation = "LENGTH"

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    # Normalize by mapping 0..0.020m -> 0..1 using Map Range
    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = 0.0
    map_r.inputs["From Max"].default_value = 0.0165
    map_r.clamp = True

    e0 = cr.elements[0]
    e_last = cr.elements[1]
    e0.position = 0.0
    e0.color = hex_rgba("#070708")  # pupil center
    e_last.position = 0.58
    e_last.color = hex_rgba("#F5F1EB")  # sclera

    e1 = cr.elements.new(0.24)
    e1.color = hex_rgba("#070708")  # pupil edge
    e2 = cr.elements.new(0.27)
    e2.color = hex_rgba("#522E16")  # warm brown iris inner
    e3 = cr.elements.new(0.49)
    e3.color = hex_rgba("#2E180B")  # darker brown iris outer
    e4 = cr.elements.new(0.54)
    e4.color = hex_rgba("#140B06")  # limbal ring

    # Only apply iris/pupil on front (-Y) hemisphere; back (+Y) stays sclera
    gt_back = nt.nodes.new("ShaderNodeMath")
    gt_back.operation = "GREATER_THAN"
    gt_back.inputs[1].default_value = 0.0
    mix_back = nt.nodes.new("ShaderNodeMix")
    mix_back.data_type = "RGBA"
    mix_back.inputs["B"].default_value = hex_rgba("#F5F1EB")

    nt.links.new(tex_coord.outputs["Object"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["X"], comb.inputs["X"])
    nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    nt.links.new(comb.outputs["Vector"], vlen.inputs[0])
    nt.links.new(vlen.outputs["Value"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(sep.outputs["Y"], gt_back.inputs[0])
    nt.links.new(gt_back.outputs["Value"], mix_back.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_back.inputs["A"])
    nt.links.new(mix_back.outputs["Result"], eb.inputs["Base Color"])
    mats["eye_proc"] = eye_mat

    # 4. Black hair & grey temple hair
    hair = bpy.data.materials.new("Hair_Black")
    hair.use_nodes = True
    hb = hair.node_tree.nodes.get("Principled BSDF")
    hb.inputs["Base Color"].default_value = hex_rgba("#1A1A1D")
    hb.inputs["Roughness"].default_value = 0.42
    if "Specular IOR Level" in hb.inputs:
        hb.inputs["Specular IOR Level"].default_value = 0.55
    mats["hair"] = hair

    grey = bpy.data.materials.new("Hair_GreyTemple")
    grey.use_nodes = True
    gb = grey.node_tree.nodes.get("Principled BSDF")
    gb.inputs["Base Color"].default_value = hex_rgba("#8A8F98")
    gb.inputs["Roughness"].default_value = 0.45
    mats["grey_hair"] = grey

    # 5. Spectacle metal & transparent lens
    metal = bpy.data.materials.new("Spectacles_Metal")
    metal.use_nodes = True
    mb = metal.node_tree.nodes.get("Principled BSDF")
    mb.inputs["Base Color"].default_value = hex_rgba("#1C1D20")
    mb.inputs["Metallic"].default_value = 0.85
    mb.inputs["Roughness"].default_value = 0.25
    mats["metal"] = metal

    lens = bpy.data.materials.new("Spectacles_Lens")
    lens.use_nodes = True
    lnb = lens.node_tree.nodes.get("Principled BSDF")
    lnb.inputs["Base Color"].default_value = hex_rgba("#F4F8FF")
    lnb.inputs["Roughness"].default_value = 0.02
    lnb.inputs["Alpha"].default_value = 0.10
    if "Specular IOR Level" in lnb.inputs:
        lnb.inputs["Specular IOR Level"].default_value = 0.85
    if hasattr(lens, "blend_method"):
        lens.blend_method = "BLEND"
    mats["lens"] = lens

    # 6. Clay material for clay render pass
    clay = bpy.data.materials.new("Diagnostic_Clay")
    clay.use_nodes = True
    cb = clay.node_tree.nodes.get("Principled BSDF")
    cb.inputs["Base Color"].default_value = hex_rgba("#D6D3CE")
    cb.inputs["Roughness"].default_value = 0.68
    mats["clay"] = clay

    return mats


def build_organic_head_and_neck(mats):
    """Create a high-density sculpted quad head + neck with nose, brow, eye sockets, cheeks, lips, chin."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=72, ring_count=56, radius=0.118, location=(0, 0, 0))
    head = bpy.context.active_object
    head.name = "MalluUncle_HeadNeck"

    bm = bmesh.new()
    bm.from_mesh(head.data)

    # Translate into world space first so all facial landmark coordinates match directly
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.0, 0.215))

    for v in bm.verts:
        p = v.co.copy()
        # 1. Overall mature Kerala uncle cranial + jaw silhouette (front is -Y)
        p.x *= 0.94
        p.y *= 1.02
        p.z = 0.215 + (p.z - 0.215) * 1.15

        # Lower face / jaw fullness and rounded chin (keep chin distinct above z = 0.095)
        if p.z < 0.205:
            jaw_t = max(0.0, min(1.0, (0.205 - p.z) / 0.105))
            p.x *= 1.0 - 0.15 * jaw_t
            if p.y < 0:
                p.y -= 0.010 * jaw_t * (1.0 - min(1.0, abs(p.x) / 0.085))

        # 2. Continuous cylindrical neck below the jawline (behind chin, y > -0.045)
        if p.z < 0.125 and p.y > -0.048:
            # Smoothly transition from under-jaw into a proper cylindrical neck
            t_neck = max(0.0, min(1.0, (0.125 - p.z) / 0.045))
            neck_mask = t_neck * max(0.0, min(1.0, (p.y + 0.048) / 0.035))
            p.z -= 0.095 * neck_mask
            if neck_mask > 0.05:
                dx = p.x
                dy = p.y - 0.025
                r = math.hypot(dx, dy)
                if r > 1e-5:
                    # Slightly wider at base (trapezius transition)
                    base_flare = 0.012 * max(0.0, min(1.0, (0.04 - p.z) / 0.06))
                    target_r = 0.055 + base_flare
                    blend = 0.85 * neck_mask
                    new_r = r * (1.0 - blend) + target_r * blend
                    p.x = dx * (new_r / r)
                    p.y = 0.025 + dy * (new_r / r)
            # Smoothly compress bottom rings toward z=0.015 without collapsing onto identical Z (avoids degenerate faces)
            if p.z < 0.015:
                p.z = 0.015 - 0.15 * (0.015 - p.z)

        # 3. Eye sockets, eyelids, brow ridge, cheeks, nasolabial folds
        for sx in (1, -1):
            sock = gaussian_3d(p, (sx * 0.036, -0.102, 0.220), (0.024, 0.028, 0.018))
            p.y += 0.018 * sock

            # Upper eyelid ridge (Payday relaxed slightly narrowed look, hoods top of iris)
            ulid = gaussian_3d(p, (sx * 0.036, -0.112, 0.231), (0.021, 0.020, 0.007))
            p.y -= 0.018 * ulid
            p.z -= 0.004 * ulid

            # Lower eyelid / under-eye bag
            llid = gaussian_3d(p, (sx * 0.036, -0.110, 0.207), (0.021, 0.018, 0.0065))
            p.y -= 0.014 * llid

            # Brow ridge prominence
            brow = gaussian_3d(p, (sx * 0.036, -0.112, 0.250), (0.026, 0.018, 0.010))
            p.y -= 0.011 * brow

            # Rounded malar cheek volume
            cheek = gaussian_3d(p, (sx * 0.054, -0.095, 0.178), (0.032, 0.030, 0.024))
            p.y -= 0.015 * cheek
            p.x += sx * 0.008 * cheek

            # Nasolabial fold crease
            fold = gaussian_3d(p, (sx * 0.032, -0.112, 0.164), (0.008, 0.015, 0.022))
            p.y += 0.005 * fold

        # 4. Nose bridge + bulbous tip + nostril wings (continuous mesh)
        bridge = gaussian_3d(p, (0.0, -0.112, 0.214), (0.012, 0.022, 0.024))
        p.y -= 0.020 * bridge

        nose_tip = gaussian_3d(p, (0.0, -0.118, 0.184), (0.017, 0.025, 0.015))
        p.y -= 0.030 * nose_tip
        p.z -= 0.004 * nose_tip

        for sx in (1, -1):
            ala = gaussian_3d(p, (sx * 0.016, -0.116, 0.180), (0.010, 0.016, 0.010))
            p.y -= 0.015 * ala
            p.x += sx * 0.006 * ala

            nostril = gaussian_3d(p, (sx * 0.010, -0.124, 0.172), (0.005, 0.008, 0.005))
            p.z += 0.006 * nostril

        # 5. Subtle forehead wrinkle grooves
        for wz in (0.268, 0.282):
            wrinkle = gaussian_3d(p, (0.0, -0.104, wz), (0.046, 0.016, 0.0032))
            p.y += 0.0025 * wrinkle

        # 6. Lips & relaxed Payday half-smile
        upper_lip = gaussian_3d(p, (0.0, -0.110, 0.140), (0.025, 0.016, 0.007))
        lower_lip = gaussian_3d(p, (0.0, -0.108, 0.126), (0.023, 0.016, 0.007))
        mouth_seam = gaussian_3d(p, (0.0, -0.114, 0.133), (0.026, 0.014, 0.0028))
        p.y -= 0.010 * upper_lip + 0.009 * lower_lip
        p.y += 0.009 * mouth_seam

        # Subtle upward smile corners
        for sx in (1, -1):
            corner = gaussian_3d(p, (sx * 0.024, -0.105, 0.135), (0.009, 0.012, 0.006))
            p.z += 0.0035 * corner

        # 7. Chin volume
        chin = gaussian_3d(p, (0.0, -0.100, 0.098), (0.026, 0.022, 0.018))
        p.y -= 0.012 * chin

        v.co = p

    bm.to_mesh(head.data)
    bm.free()

    # Smooth + Subsurf
    for poly in head.data.polygons:
        poly.use_smooth = True

    sub = head.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    head.data.materials.append(mats["skin"])
    return head


def build_ears(mats):
    ears = []
    for side, sx in (("L", 1), ("R", -1)):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=28, ring_count=20, radius=0.028, location=(sx * 0.114, 0.008, 0.195)
        )
        ear = bpy.context.active_object
        ear.name = f"Ear_{side}"
        bm = bmesh.new()
        bm.from_mesh(ear.data)
        for v in bm.verts:
            p = v.co.copy()
            p.x *= 0.42
            p.y *= 0.78
            p.z *= 1.25
            # Outer helix rim & inner concha hollow
            if p.y < 0.004 and abs(p.z) < 0.022:
                hollow = math.exp(-((p.z / 0.014) ** 2 + ((p.y + 0.002) / 0.012) ** 2))
                p.x -= sx * 0.006 * hollow
            v.co = p
        bm.to_mesh(ear.data)
        bm.free()
        ear.rotation_euler = (0.08, 0.0, sx * -0.22)
        for poly in ear.data.polygons:
            poly.use_smooth = True
        sub = ear.modifiers.new(name="Subsurf", type="SUBSURF")
        sub.levels = 1
        sub.render_levels = 2
        ear.data.materials.append(mats["skin"])
        ears.append(ear)
    return ears


def build_eyes(mats):
    eyes = []
    for side, sx in (("L", 1), ("R", -1)):
        center = (sx * 0.036, -0.097, 0.219)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=28, radius=0.0155, location=center)
        eye = bpy.context.active_object
        eye.name = f"Eye_{side}"
        eye.data.materials.append(mats["eye_proc"])
        for poly in eye.data.polygons:
            poly.use_smooth = True
        eyes.append(eye)
    return eyes


def add_tapered_curve(name, points, radii, mat, bevel_res=6, subsurf=1):
    curve_data = bpy.data.curves.new(name=f"{name}_Data", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 14
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for i, (pt, r) in enumerate(zip(points, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = r
    spline.use_endpoint_u = True

    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if subsurf > 0:
        sub = obj.modifiers.new(name="Subsurf", type="SUBSURF")
        sub.levels = subsurf
        sub.render_levels = subsurf
    return obj


def build_eyebrows_and_moustache(mats):
    objs = []
    # Expressive arched eyebrows sitting cleanly on the brow ridge
    for side, sx in (("L", 1), ("R", -1)):
        pts = [
            (sx * 0.015, -0.118, 0.249),
            (sx * 0.032, -0.119, 0.254),
            (sx * 0.049, -0.112, 0.251),
            (sx * 0.062, -0.100, 0.243),
        ]
        rads = [0.0022, 0.0068, 0.0062, 0.0018]
        objs.append(add_tapered_curve(f"Eyebrow_{side}", pts, rads, mats["hair"], bevel_res=4))

    # Thick curved handlebar moustache with upward-curled tips + layered strand ridges
    for side, sx in (("L", 1), ("R", -1)):
        main_pts = [
            (sx * 0.001, -0.123, 0.156),
            (sx * 0.021, -0.124, 0.157),
            (sx * 0.043, -0.114, 0.148),
            (sx * 0.059, -0.101, 0.150),
            (sx * 0.065, -0.096, 0.161),
        ]
        main_rads = [0.008, 0.0135, 0.012, 0.007, 0.0018]
        objs.append(add_tapered_curve(f"Moustache_Main_{side}", main_pts, main_rads, mats["hair"], bevel_res=5))

        # Upper directional strand accent
        strand_pts = [
            (sx * 0.003, -0.126, 0.161),
            (sx * 0.024, -0.127, 0.162),
            (sx * 0.045, -0.117, 0.154),
            (sx * 0.061, -0.103, 0.157),
        ]
        strand_rads = [0.003, 0.006, 0.0055, 0.0015]
        objs.append(add_tapered_curve(f"Moustache_Strand_{side}", strand_pts, strand_rads, mats["hair"], bevel_res=4))

    return objs


def build_hair(mats):
    """Layered side-parted swept-back hair volume + strand curves + grey temples."""
    objs = []

    # Sculpted base hair cap using a tilted UV sphere so the hairline follows a smooth latitude ring (zero stair-steps)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=0.119, location=(0, 0, 0))
    cap = bpy.context.active_object
    cap.name = "Hair_ScalpMass"
    bm = bmesh.new()
    bm.from_mesh(cap.data)

    # Keep upper hemisphere (v.co.z >= -0.008) BEFORE tilting so boundary is a single smooth edge loop
    to_delete = [v for v in bm.verts if v.co.z < -0.008]
    bmesh.ops.delete(bm, geom=to_delete, context="VERTS")

    # Tilt backward (-24 deg around X) so front hairline sits high on forehead and back covers nape
    rot_m = Matrix.Rotation(math.radians(-24.0), 4, "X")
    bmesh.ops.transform(bm, matrix=rot_m, verts=bm.verts)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.010, 0.224))

    for v in bm.verts:
        p = v.co
        p.x *= 0.97
        p.y *= 1.03
        p.z = 0.224 + (p.z - 0.224) * 1.12
        # Subtle side-part dip on right forehead (x ~ -0.04)
        if p.y < -0.02:
            dip = 0.010 * math.exp(-((p.x + 0.042) / 0.032) ** 2)
            p.z -= dip

    bm.to_mesh(cap.data)
    bm.free()

    for poly in cap.data.polygons:
        poly.use_smooth = True
    solid = cap.modifiers.new(name="Solidify", type="SOLIDIFY")
    solid.thickness = 0.007
    solid.offset = 1.0
    sub = cap.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    cap.data.materials.append(mats["hair"])
    objs.append(cap)

    # Prominent sculpted swept-back side-parted hair locks sitting cleanly ON TOP of the cap
    strand_specs = [
        # Front-to-crown swept wave from part (-0.042) across forehead to +X
        ([(-0.042, -0.088, 0.290), (0.005, -0.082, 0.326), (0.058, -0.042, 0.338), (0.098, 0.025, 0.305), (0.098, 0.095, 0.242)],
         [0.004, 0.022, 0.024, 0.018, 0.004], mats["hair"]),
        ([(-0.036, -0.068, 0.312), (0.018, -0.048, 0.348), (0.074, 0.004, 0.342), (0.106, 0.068, 0.290), (0.098, 0.115, 0.215)],
         [0.004, 0.023, 0.025, 0.018, 0.004], mats["hair"]),
        ([(-0.045, -0.038, 0.328), (0.008, -0.008, 0.358), (0.065, 0.045, 0.340), (0.098, 0.100, 0.280), (0.082, 0.125, 0.195)],
         [0.004, 0.022, 0.023, 0.017, 0.004], mats["hair"]),
        # Left side sweep from part (-0.048) down over right temple (-X)
        ([(-0.048, -0.084, 0.288), (-0.086, -0.058, 0.290), (-0.110, -0.010, 0.268), (-0.110, 0.045, 0.222)],
         [0.004, 0.018, 0.016, 0.004], mats["hair"]),
        ([(-0.052, -0.048, 0.312), (-0.094, -0.016, 0.305), (-0.114, 0.036, 0.268), (-0.108, 0.090, 0.205)],
         [0.004, 0.019, 0.017, 0.004], mats["hair"]),
        # Back-of-head layered sweep
        ([(-0.020, 0.020, 0.348), (0.030, 0.080, 0.315), (0.055, 0.120, 0.255), (0.045, 0.122, 0.185)],
         [0.004, 0.020, 0.018, 0.004], mats["hair"]),
    ]

    for idx, (pts, rads, mat) in enumerate(strand_specs):
        objs.append(add_tapered_curve(f"Hair_Strand_{idx}", pts, rads, mat, bevel_res=5))

    # Distinct silver-grey temples & sideburns (#8A8F98) sitting cleanly on the surface in front of ears
    for side, sx in (("L", 1), ("R", -1)):
        t_pts = [
            (sx * 0.105, -0.028, 0.250),
            (sx * 0.110, -0.020, 0.226),
            (sx * 0.109, -0.018, 0.200),
            (sx * 0.102, -0.020, 0.178),
        ]
        t_rads = [0.002, 0.009, 0.008, 0.002]
        objs.append(add_tapered_curve(f"Temple_Grey_{side}", t_pts, t_rads, mats["grey_hair"], bevel_res=5))

    return objs


def build_spectacles(mats):
    objs = []
    # Thin round metal frames placed cleanly in front of eyes and nose bridge (no cheek clipping)
    for side, sx in (("L", 1), ("R", -1)):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=40,
            minor_segments=12,
            major_radius=0.023,
            minor_radius=0.0019,
            location=(sx * 0.036, -0.134, 0.220),
            rotation=(math.pi / 2, 0, sx * -0.05),
        )
        rim = bpy.context.active_object
        rim.name = f"Glasses_Rim_{side}"
        for poly in rim.data.polygons:
            poly.use_smooth = True
        rim.data.materials.append(mats["metal"])
        objs.append(rim)

        # Subtle transparent lens disc
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=36,
            radius=0.022,
            depth=0.0010,
            location=(sx * 0.036, -0.134, 0.220),
            rotation=(math.pi / 2, 0, sx * -0.05),
        )
        lens = bpy.context.active_object
        lens.name = f"Glasses_Lens_{side}"
        lens.data.materials.append(mats["lens"])
        objs.append(lens)

        # Slender temple arm resting back to ear
        arm_pts = [
            (sx * 0.059, -0.132, 0.221),
            (sx * 0.092, -0.075, 0.222),
            (sx * 0.109, 0.002, 0.216),
            (sx * 0.107, 0.024, 0.198),
        ]
        arm_rads = [0.0018, 0.0018, 0.0017, 0.0014]
        objs.append(add_tapered_curve(f"Glasses_Arm_{side}", arm_pts, arm_rads, mats["metal"], bevel_res=3, subsurf=0))

    # Nose bridge
    bridge_pts = [
        (-0.013, -0.135, 0.222),
        (0.0, -0.137, 0.225),
        (0.013, -0.135, 0.222),
    ]
    objs.append(add_tapered_curve("Glasses_Bridge", bridge_pts, [0.0019, 0.0020, 0.0019], mats["metal"], bevel_res=3, subsurf=0))
    return objs


def setup_studio_and_render(head_obj):
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    # Use EEVEE for clean, fast studio renders
    engine_items = bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engine_items else "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"

    # Neutral light studio world matching character-expression.png
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = hex_rgba("#EAECEF")
        bg.inputs[1].default_value = 0.85

    # Soft 3-point studio lighting
    def add_area_light(name, loc, target, energy, size, color="#FFFFFF"):
        bpy.ops.object.light_add(type="AREA", location=loc)
        lgt = bpy.context.active_object
        lgt.name = name
        lgt.data.energy = energy
        lgt.data.size = size
        lgt.data.color = hex_rgba(color)[:3]
        direction = Vector(target) - lgt.location
        lgt.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lgt

    add_area_light("KeyLight", (0.75, -1.0, 0.72), (0, 0, 0.19), energy=28.0, size=1.1, color="#FFF8F0")
    add_area_light("FillLight", (-0.95, -0.85, 0.35), (0, 0, 0.19), energy=14.0, size=1.4, color="#EEF3FF")
    add_area_light("RimLight", (-0.4, 1.0, 0.75), (0, 0, 0.22), energy=22.0, size=0.9, color="#FFE8D6")

    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    cam.data.lens = 65
    scene.camera = cam

    os.makedirs(RENDER_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

    def render_cam(filename, loc, target=(0, 0, 0.19), lens=65):
        cam.data.lens = lens
        cam.location = Vector(loc)
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(RENDER_DIR, filename)
        bpy.ops.render.render(write_still=True)

    # 1-5: Standard beauty views
    render_cam("head_front.png", (0.0, -0.88, 0.20))
    render_cam("head_three_quarter.png", (-0.42, -0.78, 0.22))
    render_cam("head_side.png", (-0.88, 0.0, 0.20))
    render_cam("head_back.png", (0.0, 0.88, 0.22))
    render_cam("head_closeup.png", (-0.18, -0.52, 0.205), target=(0, -0.04, 0.195), lens=80)

    # 6: Clay render (override all non-lens materials to Diagnostic_Clay)
    clay_mat = bpy.data.materials["Diagnostic_Clay"]
    saved_mats = {}
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "CURVE") and "Lens" not in obj.name:
            saved_mats[obj.name] = list(obj.data.materials)
            obj.data.materials.clear()
            obj.data.materials.append(clay_mat)

    render_cam("head_clay.png", (-0.42, -0.78, 0.22))

    # 7: Wireframe render (on head mesh + clay silhouette)
    wire_mod = head_obj.modifiers.new(name="WireframeOverlay", type="WIREFRAME")
    wire_mod.thickness = 0.0012
    wire_mod.use_replace = False
    wire_mat = bpy.data.materials["Hair_Black"]
    head_obj.data.materials.append(wire_mat)
    wire_mod.material_offset = 1
    render_cam("head_wireframe.png", (-0.42, -0.78, 0.22))
    head_obj.modifiers.remove(wire_mod)

    # Restore original materials
    for obj_name, orig in saved_mats.items():
        obj = bpy.data.objects.get(obj_name)
        if obj:
            obj.data.materials.clear()
            for m in orig:
                obj.data.materials.append(m)

    # Print mesh & polygon stats
    depsgraph = bpy.context.evaluated_depsgraph_get()
    total_verts = 0
    total_polys = 0
    mesh_count = 0
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "CURVE"):
            mesh_count += 1
            eval_obj = obj.evaluated_get(depsgraph)
            m = eval_obj.to_mesh()
            total_verts += len(m.vertices)
            total_polys += len(m.polygons)
            eval_obj.to_mesh_clear()

    print(f"POC Stats: objects={mesh_count}, evaluated_verts={total_verts}, evaluated_polys={total_polys}")
    print(f"Saved editable blend: {BLEND_PATH}")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = create_materials()
    head_obj = build_organic_head_and_neck(mats)
    build_ears(mats)
    build_eyes(mats)
    build_eyebrows_and_moustache(mats)
    build_hair(mats)
    build_spectacles(mats)
    setup_studio_and_render(head_obj)


if __name__ == "__main__":
    main()
