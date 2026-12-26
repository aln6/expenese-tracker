"""Rig, animate and compress the detailed Thankan Chettan model.

Run after build_mascot_v2.py:
  blender --background --python scripts/blender/rig_mascot_v2.py

Input : assets-source/mascot-v2/thankan-chettan-v2.blend
Output: assets-source/mascot-v2/thankan-chettan-rigged.{glb,blend}
        public/models/thankan-chettan.glb (the copy the app loads)

Keeps the contract used by mascotEngine.js: clips enter_right, idle_chaya, walk, sip_chaya, react_judging,
react_shocked, react_saved and morphs mood_payday, mood_judging, mood_shocked, mood_saved, blink.
Positions are written in the build script's "sheet pixel" space (x, forward, Y-down).
"""
import json
import math
import os
import shutil
import struct

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.kdtree import KDTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets-source", "mascot-v2")
APP_GLB = os.path.join(ROOT, "public", "models", "thankan-chettan.glb")
SCALE, FLOOR, FPS = 1.7 / 1162.0, 1308.0, 24

BUDGET = {"Head": 15000, "Hair": 15000, "MoustacheBrows": 5000, "Shirt": 11000, "Mundu": 15000,
          "Arm": 5000, "Foot": 2400, "Straps": 2000, "Collar": 1600, "CollarStand": 500}

SHOULDER, ELBOW, WRIST = (128, -44, 474), (240, -58, 656), (309, -18, 775)
KNUCKLE, FINGER2 = (336, -4, 836), (345, 4, 868)
THUMB1, THUMB2 = (306, 20, 800), (291, 40, 824)


def world(p):
    return Vector((p[0], -p[1], FLOOR - p[2])) * SCALE


def direction(v):
    return Vector((v[0], -v[1], -v[2])).normalized()


def coords(ob):
    v = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get("co", v)
    v = v.reshape(-1, 3) / SCALE
    return np.stack([v[:, 0], -v[:, 1], FLOOR - v[:, 2]], -1)


def ramp(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def gauss(v, s):
    return np.exp(-(v / s) ** 2)


# ---------------------------------------------------------------- mesh prep
def decimate():
    for ob in [o for o in bpy.data.objects if o.type == "MESH"]:
        want = BUDGET.get(ob.name.split(".")[0])
        if not want:
            continue
        have = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        m = ob.modifiers.new("d", "DECIMATE")
        m.ratio = min(1, want / have)
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.clear()
        ob.data = me
        me.shade_smooth()


def flat_material(name, color, rough, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        m.surface_render_method = "BLENDED"
    return m


def add_mesh(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.shade_smooth()
    return ob


def lathe(name, profile, origin, axis, side, mat, n=28):
    """Surface of revolution around `axis`; profile rows are (radius, height) in metres."""
    other = axis.cross(side)
    V, F, k = [], [], len(profile)
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, h in profile:
            V.append(origin + axis * h + (side * math.cos(a) + other * math.sin(a)) * r)
    for i in range(n):
        for j in range(k - 1):
            F.append((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1))
    ob = add_mesh(name, V, F, mat)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


# hand frame at rest: u along the fingers, n out of the palm, t toward the thumb
HAND_U = direction((-29, 8, 62))
HAND_T = direction((0, 1, 0))
HAND_T = (HAND_T - HAND_U * HAND_T.dot(HAND_U)).normalized()
HAND_N = HAND_U.cross(HAND_T)
if HAND_N.x < 0:
    HAND_N.negate()


def glass_bottom():
    grip = world((-KNUCKLE[0], KNUCKLE[1], KNUCKLE[2])) + HAND_U * (13 * SCALE) + HAND_N * (48 * SCALE)
    return grip - HAND_T * (40 * SCALE)


def add_chaya():
    px = SCALE
    bottom = glass_bottom()
    glass = [(0, 0), (24, 0), (25.5, 3), (32, 90), (30.3, 90), (24, 6), (0, 6)]
    tea = [(0, 6.6), (23.6, 6.6), (28.6, 72), (0, 72.6)]
    lathe("ChayaGlass", [(r * px, h * px) for r, h in glass], bottom, HAND_T, HAND_N,
          flat_material("ChayaGlass", (.86, .93, .95), .08, .16))
    lathe("ChayaTea", [(r * px, h * px) for r, h in tea], bottom, HAND_T, HAND_N,
          flat_material("ChayaTea", (.50, .21, .07), .35))


def add_mouth():
    """Dark mouth interior, tucked inside the head until mood_shocked brings it forward."""
    V = [world((0, 72, 364))]
    n = 20
    for ring in (.5, 1.0):
        for i in range(n):
            a = 2 * math.pi * i / n
            V.append(world((.5 * ring * math.cos(a), 72, 364 + .5 * ring * math.sin(a))))
    F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    F += [(1 + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n, 1 + n + i) for i in range(n)]
    return add_mesh("Mouth", V, F, flat_material("MouthInside", (.06, .012, .01), .7))


# ---------------------------------------------------------------- expressions
def lid_shift(p, amount_top, amount_low, bulge=0.0):
    """Slide eyelids over the eyeball. 1.0 on top closes the eye; negatives open it wider."""
    d = np.zeros_like(p)
    for s in (-1, 1):
        c = np.array((s * 35, 56, 285))
        q = p - c
        u = q[:, 0] / 20.5
        arc = np.clip(1 - u ** 2, 0, 1)
        top, low = 284.5 - 7 * arc, 285 + 7.5 * arc
        near = (np.abs(np.linalg.norm(q, axis=1) - 25) < 7) & (q[:, 1] > 0) & (np.abs(u) < 1.15)
        mid = (top + low) / 2
        up = np.clip(1 - (top - p[:, 2]) / 13, 0, 1) * (p[:, 2] <= mid) * near
        dn = np.clip(1 - (p[:, 2] - low) / 11, 0, 1) * (p[:, 2] > mid) * near
        dy = up * (low - top + .8) * amount_top - dn * (low - top) * amount_low
        moved = q.copy()
        moved[:, 2] += dy
        r0 = np.linalg.norm(q, axis=1)
        moved *= ((r0 + bulge * np.maximum(up, dn)) / np.maximum(np.linalg.norm(moved, axis=1), 1e-6))[:, None]
        on = (up + dn) > 0
        d[on] = (moved - q)[on]
    return d


def expression(p, name, part):
    x, f, y = p.T
    ax, s = np.abs(x), np.sign(x)
    d = np.zeros_like(p)
    if name == "blink":
        return lid_shift(p, 1.0, 0, 1.0) if part == "Head" else d
    brow = gauss(np.maximum(np.abs(y - 257) - 9, 0), 7) * (f > 25) * (ax < 76) if part == "Head" else (y < 285) * 1.0
    if part == "Head":
        brow = brow * .75 * (1 - ramp(y, 262, 273))
    inner, outer = 1 - ramp(ax, 12, 50), ramp(ax, 25, 66)
    stache = (y > 300) * 1.0 if part == "MoustacheBrows" else 0
    cheek = gauss(ax - 50, 20) * gauss(y - 326, 20) * (f > 20) if part == "Head" else 0
    lips = gauss(ax, 24) * gauss(y - 361, 9) * (f > 80) if part == "Head" else 0
    jaw = ramp(y, 360, 378) * (1 - ramp(y, 398, 425)) * ramp(f, 5, 60) if part == "Head" else 0
    tip = ramp(ax, 22, 66)

    def add(dx=0, df=0, dy=0):
        d[:, 0] += dx
        d[:, 1] += df
        d[:, 2] += dy
    if name == "mood_payday":
        add(dy=-8 * brow - 2 * brow * gauss(ax - 40, 16), df=1.2 * brow)
        add(dy=-9 * tip * stache - 5 * cheek, dx=s * 3 * tip * stache, df=5 * cheek)
        add(dx=x * .22 * lips, dy=-2.5 * lips * (ax / 20))
        lids = (.0, .34)
    elif name == "mood_judging":
        add(dy=(7 * inner - 2 * outer) * brow - 8 * brow * ramp(x, -5, 25) * outer, dx=-s * 2 * inner * brow * np.clip((ax - 6) / 10, 0, 1), df=1.5 * brow)
        add(dy=4 * tip * stache, dx=-x * .05 * stache)
        add(dx=-x * .3 * lips, df=2 * lips)
        lids = (.36, .12)
    elif name == "mood_shocked":
        add(dy=-15 * brow - 3 * brow * gauss(ax - 40, 18), df=1.5 * brow)
        add(dy=(-2 + 3 * tip) * stache)
        if part == "Head":
            low = ramp(y, 359.5, 363) * (1 - ramp(y, 398, 425)) * ramp(f, 5, 60)
            add(dy=11 * low * np.maximum(gauss(ax, 40), .4 * (jaw > 0)), df=-2 * jaw)
        lids = (-.24, -.16)
    else:                                                                # mood_saved
        add(dy=(-7 * inner - 1 * outer) * brow, df=1.2 * brow)
        add(dy=-5 * tip * stache - 3 * cheek, dx=s * 2 * tip * stache, df=3 * cheek)
        add(dx=x * .15 * lips)
        lids = (.30, .16)
    if part == "Head":
        d += lid_shift(p, *lids)
    return d


MORPHS = ("mood_payday", "mood_judging", "mood_shocked", "mood_saved", "blink")


def add_morphs(mouth):
    for part in ("Head", "MoustacheBrows"):
        ob = bpy.data.objects[part]
        p = coords(ob)
        base = np.empty(len(p) * 3)
        ob.data.vertices.foreach_get("co", base)
        ob.shape_key_add(name="Basis")
        for name in MORPHS:
            if part != "Head" and name == "blink":
                continue
            d = expression(p, name, part)
            d[np.linalg.norm(d, axis=1) < .05] = 0
            k = ob.shape_key_add(name=name)
            q = base.reshape(-1, 3) + d * np.array((1, -1, -1)) * SCALE
            k.data.foreach_set("co", q.ravel())
    mouth.shape_key_add(name="Basis")
    k = mouth.shape_key_add(name="mood_shocked")
    n = 20
    for i in range(1 + 2 * n):
        ring = 0 if i == 0 else (.5 if i <= n else 1.0)
        a = 2 * math.pi * ((i - 1) % n) / n
        X, Y = 12.5 * ring * math.cos(a), 6.8 * ring * math.sin(a)
        k.data[i].co = world((X, 98.6 - X * X * .035 - 1.0 * ring, 365.5 + Y))


# ---------------------------------------------------------------- skeleton
def build_rig():
    data = bpy.data.armatures.new("MascotRig")
    rig = bpy.data.objects.new("MascotRig", data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    B = {}

    def bone(name, head, tail, parent=None):
        b = data.edit_bones.new(name)
        b.head, b.tail = world(head), world(tail)
        b.parent = B.get(parent)
        B[name] = b
    bone("root", (0, 0, 1308), (0, 0, 1200))
    bone("hips", (0, 0, 830), (0, 0, 720), "root")
    bone("spine", (0, -5, 720), (0, -14, 440), "hips")
    bone("head", (0, -14, 405), (0, -10, 200), "spine")
    for s, t in ((-1, "R"), (1, "L")):
        def P(q):
            return (s * q[0], q[1], q[2])
        bone(f"leg.{t}", (s * 60, 0, 850), (s * 80, -10, 1200), "hips")        # swings the mundu
        bone(f"foot.{t}", (s * 92, -32, 1240), (s * 110, 40, 1290), "root")
        bone(f"arm.{t}", P(SHOULDER), P(ELBOW), "spine")
        bone(f"elbow.{t}", P(ELBOW), P((262, -46, 694)), f"arm.{t}")      # half-bend helper, keeps volume
        bone(f"forearm.{t}", P(ELBOW), P(WRIST), f"arm.{t}")
        bone(f"hand.{t}", P(WRIST), P(KNUCKLE), f"forearm.{t}")
        bone(f"fingers1.{t}", P(KNUCKLE), P(FINGER2), f"hand.{t}")
        bone(f"fingers2.{t}", P(FINGER2), P((336, 6, 898)), f"fingers1.{t}")
        bone(f"thumb1.{t}", P(THUMB1), P(THUMB2), f"hand.{t}")
        bone(f"thumb2.{t}", P(THUMB2), P((286, 48, 845)), f"thumb1.{t}")
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return rig


def arm_weights(p, side):
    s = -1 if side == "R" else 1
    q = p * (s, 1, 1)
    W = {}

    def along(a, d):
        d = np.array(d, float)
        return (q - np.array(a)) @ (d / np.linalg.norm(d))
    e = along(ELBOW, (92, 13, 150))
    up, fore = 1 - ramp(e, -34, 0), ramp(e, 0, 34)
    mid = 1 - up - fore
    w = ramp(along(WRIST, (45, 20, 85)), -16, 14)
    k1 = ramp(along(KNUCKLE, (29, 8, 62)), -8, 8)
    k2 = ramp(along(FINGER2, (6, 6, 32)), -6, 6)
    a, b = np.array(THUMB1, float), np.array((285, 50, 850.0))
    t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    dist = np.linalg.norm(q - a - t[:, None] * (b - a), axis=1)
    thumb = (1 - ramp(dist, 13, 17)) * ramp(t, .0, .25)
    th2 = ramp(t, .38, .62)
    hand = fore * w
    W[f"arm.{side}"], W[f"elbow.{side}"], W[f"forearm.{side}"] = up, mid, fore * (1 - w)
    W[f"hand.{side}"] = hand * (1 - thumb) * (1 - k1)
    W[f"fingers1.{side}"] = hand * (1 - thumb) * k1 * (1 - k2)
    W[f"fingers2.{side}"] = hand * (1 - thumb) * k1 * k2
    W[f"thumb1.{side}"], W[f"thumb2.{side}"] = hand * thumb * (1 - th2), hand * thumb * th2
    return W


def shirt_weights(ob):
    """Sleeve weights diffuse along the cloth, so they never jump the gap to the torso."""
    p = coords(ob)
    ax = np.abs(p[:, 0])
    a, b = np.array((130, -45, 478.0)), np.array((212, -60, 606.0))
    e = (b - a) / np.linalg.norm(b - a)
    t = (np.stack([ax, p[:, 1], p[:, 2]], -1) - a) @ e
    one = (t > 112) & (ax > 151) & (p[:, 2] < 665)
    zero = (ax < 92) | ((p[:, 2] > 628) & ~one)
    w = np.where(one, 1.0, np.where(zero, 0.0, ramp(ax, 100, 175)))
    E = np.empty(len(ob.data.edges) * 2, int)
    ob.data.edges.foreach_get("vertices", E)
    E = E.reshape(-1, 2)
    cnt = np.bincount(E.ravel(), minlength=len(p))
    free = ~(one | zero) & (cnt > 0)
    for _ in range(600):
        acc = np.bincount(E[:, 0], w[E[:, 1]], len(p)) + np.bincount(E[:, 1], w[E[:, 0]], len(p))
        w[free] = acc[free] / cnt[free]
    low = ramp(p[:, 2], 690, 850) * (1 - w)
    left = p[:, 0] > 0
    return {"arm.L": w * left, "arm.R": w * ~left, "hips": low, "spine": 1 - w - low}


def bind(ob, weights, rig):
    n = len(ob.data.vertices)
    M = np.stack([np.broadcast_to(np.asarray(v, float), (n,)) for v in weights.values()], 1).copy()
    M[M < .01] = 0
    if M.shape[1] > 4:
        M[M < np.sort(M, 1)[:, -4][:, None]] = 0
    M /= M.sum(1, keepdims=True)
    for j, name in enumerate(weights):
        g = ob.vertex_groups.new(name=name)
        for i in np.nonzero(M[:, j])[0]:
            g.add([int(i)], float(M[i, j]), "REPLACE")
    ob.parent = rig
    ob.modifiers.new("Armature", "ARMATURE").object = rig


def skin_all(rig):
    shirt = bpy.data.objects["Shirt"]
    sw = shirt_weights(shirt)
    kd = KDTree(len(shirt.data.vertices))
    for i, v in enumerate(shirt.data.vertices):
        kd.insert(v.co, i)
    kd.balance()
    for ob in [o for o in bpy.data.objects if o.type == "MESH"]:
        kind, _, side = ob.name.partition(".")
        p = coords(ob)
        if ob is shirt:
            w = sw
        elif kind in ("Pocket", "PocketTrimTop", "PocketTrimLow", "Button", "Pen", "PenClip"):
            if kind in ("Button", "Pen", "PenClip"):                     # rigid: follow one point
                c = kd.find(sum((v.co for v in ob.data.vertices), Vector()) / len(p))[1]
                idx = np.full(len(p), c)
            else:
                idx = np.array([kd.find(v.co)[1] for v in ob.data.vertices])
            w = {k: v[idx] for k, v in sw.items()}
        elif kind in ("Collar", "CollarStand"):
            w = {"spine": 1}
        elif kind == "Mundu":
            low, left = ramp(p[:, 2], 850, 1240), ramp(p[:, 0], -75, 75)
            w = {"leg.L": low * left, "leg.R": low * (1 - left), "hips": 1 - low}
        elif kind in ("Foot", "Straps", "Sole"):
            w = {f"foot.{side}": 1}
        elif kind == "Arm":
            w = arm_weights(p, side)
        elif kind.startswith("Chaya"):
            w = {"hand.R": 1}
        elif kind == "Head":
            h = 1 - ramp(p[:, 2] - .25 * (p[:, 1] + 14), 392, 440)
            w = {"head": h, "spine": 1 - h}
        else:
            w = {"head": 1}
        bind(ob, w, rig)


def join_by_material():
    """One mesh per material keeps draw calls low; morphing meshes stay separate."""
    keep = {"Head", "MoustacheBrows", "Mouth"}
    groups = {}
    for ob in [o for o in bpy.data.objects if o.type == "MESH" and o.name not in keep]:
        groups.setdefault(ob.data.materials[0].name, []).append(ob)
    for name, obs in groups.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1:
            bpy.ops.object.join()
        obs[0].name = obs[0].data.name = f"Mascot{name}"


# ---------------------------------------------------------------- posing
def rot(axis, deg):
    return Quaternion(axis, math.radians(deg))


X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
ID = Quaternion()


def frame_quat(a, b):
    """Rotation whose columns are a, b (made orthogonal) and a x b."""
    a = a.normalized()
    b = (b - a * a.dot(b)).normalized()
    return Matrix((a, b, a.cross(b))).transposed().to_quaternion()


def base_pose():
    """Relaxed left arm; right arm bent with the glass upright in the hand."""
    P = {}
    arm0 = (world((-ELBOW[0], *ELBOW[1:])) - world((-SHOULDER[0], *SHOULDER[1:]))).normalized()
    fore0 = (world((-WRIST[0], *WRIST[1:])) - world((-ELBOW[0], *ELBOW[1:]))).normalized()
    d_arm = arm0.rotation_difference(direction((-.40, .05, .92)))
    d_fore = fore0.rotation_difference(direction((-.16, .74, -.60)))
    d_hand = frame_quat(direction((.10, .97, -.05)), Vector((0, 0, 1))) @ frame_quat(HAND_U, HAND_T).inverted()
    P["arm.R"] = d_arm
    P["forearm.R"] = d_arm.inverted() @ d_fore
    P["elbow.R"] = ID.slerp(P["forearm.R"], .5)
    P["hand.R"] = d_fore.inverted() @ d_hand
    curl = HAND_U.cross(HAND_N)
    P["fingers1.R"], P["fingers2.R"] = rot(curl, 38), rot(curl, 62)
    # the thumb closes across the near side of the glass, opposite the fingers
    th = (world((-THUMB2[0], *THUMB2[1:])) - world((-THUMB1[0], *THUMB1[1:]))).normalized()
    P["thumb1.R"] = th.rotation_difference((HAND_N * .93 - HAND_T * .30 + HAND_U * .02).normalized())
    P["thumb2.R"] = rot(HAND_N.cross(HAND_U), 30)
    P["arm.L"] = rot(Y, 9) @ rot(X, 2)
    P["forearm.L"] = rot(Y, 5) @ rot(X, -6)
    P["elbow.L"] = ID.slerp(P["forearm.L"], .5)
    P["fingers1.L"] = rot(Vector((curl.x, -curl.y, -curl.z)), 16)
    P["fingers2.L"] = rot(Vector((curl.x, -curl.y, -curl.z)), 20)
    return P


def sip_pose(base, tilt, rim):
    """Two-bone IK that brings the glass rim to `rim` (sheet space), leaning `tilt` degrees to the face."""
    t = math.radians(tilt)
    up = direction((0, -math.sin(t), -math.cos(t)))
    u = direction((.45, .80, -.10))
    u = (u - up * u.dot(up)).normalized()
    rest = Matrix((HAND_T, HAND_U, HAND_T.cross(HAND_U))).transposed()
    want = Matrix((up, u, up.cross(u))).transposed()
    d_hand = (want @ rest.transposed()).to_quaternion()
    s0, e0, w0 = (world((-q[0], *q[1:])) for q in (SHOULDER, ELBOW, WRIST))
    wrist = world(rim) - d_hand @ (glass_bottom() + HAND_T * (90 * SCALE) - w0)
    a, b, v = (e0 - s0).length, (w0 - e0).length, wrist - s0
    d = min(v.length, (a + b) * .995)
    n = v.normalized()
    pole = direction((-.75, .15, .65))
    pole = (pole - n * pole.dot(n)).normalized()
    c = (a * a + d * d - b * b) / (2 * a * d)
    elbow = s0 + n * (a * c) + pole * (a * math.sqrt(max(0, 1 - c * c)))
    d_arm = (e0 - s0).rotation_difference(elbow - s0)
    d_fore = (w0 - e0).rotation_difference(wrist - elbow)
    P = {"arm.R": d_arm, "forearm.R": d_arm.inverted() @ d_fore, "hand.R": d_fore.inverted() @ d_hand}
    return {k: q @ base[k].inverted() for k, q in P.items()}


WALK_FRAMES, STANCE, REACH = 20, .58, .15


def walk_keys():
    """In-place walk facing forward. Planted feet slide back at 2 * REACH / (STANCE * cycle) = 0.62 m/s,
    which is WALK_SPEED in mascotEngine.js."""
    keys = []
    for i in range(WALK_FRAMES + 1):
        ph = i / WALK_FRAMES
        rots, locs = {}, {}
        for t, off in (("L", 0), ("R", .5)):
            f = (ph + off) % 1
            if f < STANCE:
                u = f / STANCE
                fwd, lift = REACH * (1 - 2 * u), 0
                pitch = -14 * max(0, 1 - u / .18) + 20 * max(0, (u - .72) / .28) ** 1.5
            else:
                u = (f - STANCE) / (1 - STANCE)
                e = u * u * (3 - 2 * u)
                fwd, lift, pitch = REACH * (2 * e - 1), .035 * math.sin(math.pi * u), 20 - 34 * e
            lift += .13 * math.sin(math.radians(max(0, pitch)))          # keep the toes above the floor
            rots[f"foot.{t}"] = rot(X, pitch)
            locs[f"foot.{t}"] = (0, -fwd, lift)
            rots[f"leg.{t}"] = rot(X, -math.degrees(math.atan2(fwd * .72, .57)))
        c, sn = math.cos(2 * math.pi * ph), math.sin(2 * math.pi * ph)       # c = 1: left foot in front
        rots["hips"] = rot(Z, -5 * c) @ rot(Y, 1.8 * sn)
        rots["spine"] = rot(Z, 8 * c) @ rot(X, 2.5) @ rot(Y, -2.4 * sn)
        rots["head"] = rot(Z, -3 * c) @ rot(X, -2.5) @ rot(Y, .8 * sn)
        rots["arm.L"] = rot(X, 20 * c)
        rots["forearm.L"] = rot(X, -12 + 7 * c)
        rots["arm.R"] = rot(X, -4 * c)
        rots["forearm.R"], rots["hand.R"] = rot(X, 3 * c), rot(X, c)
        locs["hips"] = (.012 * sn, 0, -.011 * math.cos(4 * math.pi * ph) - .004)
        keys.append((i + 1, rots, locs))
    return keys


def key_clip(rig, name, keys, base):
    """keys: (frame, {bone: extra world-axis rotation}, {bone: offset in metres})."""
    act = bpy.data.actions.new(name)
    rig.animation_data_create()
    rig.animation_data.action = act
    used = sorted(set(base) | {b for _, r, l in keys for b in (*r, *l)})
    for fr, rots, locs in keys:
        for b in used:
            pb = rig.pose.bones[b]
            rest = pb.bone.matrix_local.to_quaternion()
            q = rots.get(b, ID) @ base.get(b, ID)
            if b.startswith("elbow"):
                fb = b.replace("elbow", "forearm")
                q = ID.slerp(rots.get(fb, ID) @ base.get(fb, ID), .5)
            pb.rotation_quaternion = rest.inverted() @ q @ rest
            pb.location = rest.inverted() @ Vector(locs.get(b, (0, 0, 0)))
            pb.keyframe_insert("rotation_quaternion", frame=fr)
            pb.keyframe_insert("location", frame=fr)
    tr = rig.animation_data.nla_tracks.new()
    tr.name = name
    st = tr.strips.new(name, 1, act)
    st.extrapolation = "NOTHING"
    rig.animation_data.action = None
    tr.mute = False


def animate(rig):
    base = base_pose()
    calm = ({}, {})
    H, S, HI = "head", "spine", "hips"
    key_clip(rig, "idle_chaya", [
        (1, *calm),
        (24, {S: rot(X, -1.3), H: rot(X, 2.2) @ rot(Y, 1.2), "forearm.R": rot(X, -5), "hand.R": rot(X, 3.5),
              "arm.L": rot(Y, -1.6), "arm.R": rot(Y, 1.0)}, {S: (0, 0, .005)}),
        (48, *calm)], base)
    step = []
    for i, fr in enumerate((1, 5, 9, 13, 17, 21, 24)):
        s = 0 if i == 6 else (1 if i % 2 else -1)
        x = .85 * (1 - min(1, (fr - 1) / 21)) ** 1.15
        if i == 6:
            x = 0
        step.append((fr, {HI: rot(Y, 2.6 * s) @ rot(Z, 5 * s), S: rot(Y, -2 * s), H: rot(Y, -.8 * s) @ rot(Z, -4 * s),
                          "arm.L": rot(X, 9 * s)},
                     {"root": (x, 0, 0), HI: (0, 0, .014 * (i not in (0, 6)) * (i % 2)),
                      "foot.L": (0, -.02 * s, .035 * (s > 0)), "foot.R": (0, .02 * s, .035 * (s < 0))}))
    key_clip(rig, "enter_right", step, base)
    glare = ({H: rot(Z, -9) @ rot(Y, 8) @ rot(X, 7), S: rot(X, 3) @ rot(Z, -3), "forearm.R": rot(X, 7),
              "hand.R": rot(X, -7), "arm.L": rot(Y, -3)}, {S: (0, 0, -.004)})
    key_clip(rig, "react_judging", [(1, *calm), (9, *glare), (19, *glare), (28, *calm)], base)
    key_clip(rig, "react_shocked", [
        (1, *calm),
        (6, {H: rot(X, -9), S: rot(X, -7), "arm.L": rot(Y, -24) @ rot(X, -14), "forearm.L": rot(X, -42),
             "forearm.R": rot(X, -8), "hand.R": rot(X, 14)}, {HI: (0, .022, .012)}),
        (12, {H: rot(X, -6), S: rot(X, -5), "arm.L": rot(Y, -20) @ rot(X, -11), "forearm.L": rot(X, -36),
              "forearm.R": rot(X, -5), "hand.R": rot(X, 9)}, {HI: (0, .018, .004)}),
        (22, *calm)], base)
    key_clip(rig, "react_saved", [
        (1, *calm),
        (9, {H: rot(X, 9), S: rot(X, 1.5), "forearm.R": rot(X, -14), "hand.R": rot(X, 12)}, {}),
        (17, {H: rot(X, -4), S: rot(X, -2), "forearm.R": rot(X, -17), "hand.R": rot(X, 15)}, {S: (0, 0, .004)}),
        (28, *calm)], base)
    lift, drink = sip_pose(base, 8, (-14, 142, 378)), sip_pose(base, 38, (0, 134, 358))
    key_clip(rig, "sip_chaya", [
        (1, *calm),
        (13, {**lift, H: rot(X, 3)}, {}),
        (19, {**drink, H: rot(X, -5), S: rot(X, -1.5)}, {}),
        (33, {**drink, H: rot(X, -7), S: rot(X, -2)}, {}),
        (39, {**lift, H: rot(X, 2)}, {}),
        (52, *calm)], base)
    key_clip(rig, "walk", walk_keys(), base)
    # leave the rig in the idle stance: this becomes the GLB's default node pose
    for pb in rig.pose.bones:
        rest = pb.bone.matrix_local.to_quaternion()
        pb.rotation_quaternion = rest.inverted() @ base.get(pb.name, ID) @ rest
        pb.location = (0, 0, 0)


# ---------------------------------------------------------------- export
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def quantize(path):
    """Repack vertex data as KHR_mesh_quantization, which three.js reads without a decoder."""
    raw = open(path, "rb").read()
    jl = struct.unpack("<I", raw[12:16])[0]
    g = json.loads(raw[20:20 + jl])
    blob = raw[28 + jl:]
    acc, views = g["accessors"], g["bufferViews"]

    def view(i, off, count, ct, nc):
        v = views[i]
        t = np.dtype(CT[ct])
        a = v.get("byteOffset", 0) + off
        st = v.get("byteStride", t.itemsize * nc)
        if st == t.itemsize * nc:
            return np.frombuffer(blob, t, count * nc, a).reshape(count, nc)
        return np.stack([np.frombuffer(blob, t, nc, a + st * k) for k in range(count)])

    def read(i):
        a = acc[i]
        nc = NC[a["type"]]
        d = (view(a["bufferView"], a.get("byteOffset", 0), a["count"], a["componentType"], nc).copy()
             if "bufferView" in a else np.zeros((a["count"], nc), CT[a["componentType"]]))
        if "sparse" in a:
            sp = a["sparse"]
            idx = view(sp["indices"]["bufferView"], sp["indices"].get("byteOffset", 0), sp["count"], sp["indices"]["componentType"], 1)
            d[idx[:, 0]] = view(sp["values"]["bufferView"], sp["values"].get("byteOffset", 0), sp["count"], a["componentType"], nc)
        return d
    out, nv, na = bytearray(), [], []

    def put(data, target=None, stride=None):
        while len(out) % 4:
            out.append(0)
        v = {"buffer": 0, "byteOffset": len(out), "byteLength": len(data)}
        if target:
            v["target"] = target
        if stride:
            v["byteStride"] = stride
        out.extend(data)
        nv.append(v)
        return len(nv) - 1

    def store(d, ct, kind, normalized=False, target=None, minmax=False, sparse=False):
        d = np.asarray(d, CT[ct])
        a = {"componentType": ct, "count": len(d), "type": kind}
        if normalized:
            a["normalized"] = True
        if minmax:
            a["min"], a["max"] = d.min(0).tolist(), d.max(0).tolist()
        size = d.dtype.itemsize * d.shape[1]
        pad = -size % 4 if target == 34962 else 0
        hit = np.nonzero(np.any(d != 0, 1))[0]
        if sparse and len(hit) < .7 * len(d):
            if not len(hit):
                hit = np.array([0])
            a["sparse"] = {"count": len(hit), "indices": {"bufferView": put(hit.astype(np.uint16 if len(d) < 65536 else np.uint32).tobytes()),
                                                         "componentType": 5123 if len(d) < 65536 else 5125},
                           "values": {"bufferView": put(d[hit].tobytes())}}
        elif pad:
            p = np.zeros((len(d), d.shape[1] + pad // d.dtype.itemsize), d.dtype)
            p[:, :d.shape[1]] = d
            a["bufferView"] = put(p.tobytes(), target, size + pad)
        else:
            a["bufferView"] = put(d.tobytes(), target)
        na.append(a)
        return len(na) - 1

    prims = [p for m in g["meshes"] for p in m["primitives"]]
    P = np.concatenate([read(p["attributes"]["POSITION"]) for p in prims])
    lo, hi = P.min(0), P.max(0)
    c, s = (lo + hi) / 2, float((hi - lo).max() / 2) * 1.0001
    for p in prims:
        at, new = p["attributes"], {}
        for k, i in at.items():
            d = read(i)
            norm = {5121: 255., 5123: 65535.}.get(acc[i]["componentType"], 1.) if acc[i].get("normalized") else 1.
            if k == "POSITION":
                new[k] = store(np.round((d - c) / s * 32767), 5122, "VEC3", True, 34962, True)
            elif k == "NORMAL":
                new[k] = store(np.round(d * 127), 5120, "VEC3", True, 34962)
            elif k == "COLOR_0":
                q = np.round(d[:, :3] / norm * 255)
                new[k] = store(np.hstack([q, np.full((len(q), 1), 255)]), 5121, "VEC4", True, 34962)
            elif k == "JOINTS_0":
                new[k] = store(d, 5121, "VEC4", False, 34962)
            elif k == "WEIGHTS_0":
                q = np.round(d / norm * 255)
                q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1)      # weights must sum to exactly 1
                new[k] = store(q, 5121, "VEC4", True, 34962)
            elif k == "TEXCOORD_0":
                new[k] = store(np.round(np.clip(d, 0, 1) * 65535), 5123, "VEC2", True, 34962)
        p["attributes"] = new
        for t in p.get("targets", []):
            t["POSITION"] = store(np.round(read(t["POSITION"]) / s * 32767), 5122, "VEC3", True, None, True, True)
            for k in [k for k in t if k != "POSITION"]:
                del t[k]
        p["indices"] = store(read(p["indices"]), 5123 if len(read(at["POSITION"])) < 65536 else 5125, "SCALAR", False, 34963)
    fold = np.eye(4)
    fold[:3, :3] *= s
    fold[:3, 3] = c
    for sk in g["skins"]:
        m = read(sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
        sk["inverseBindMatrices"] = store((m @ fold).transpose(0, 2, 1).reshape(-1, 16), 5126, "MAT4")
    cache = {}
    for an in g["animations"]:
        for sm in an["samplers"]:
            for k in ("input", "output"):
                i = sm[k]
                if i not in cache:
                    cache[i] = store(read(i), 5126, acc[i]["type"], minmax=k == "input")
                sm[k] = cache[i]
    for im in g.get("images", []):
        v = views[im["bufferView"]]
        im["bufferView"] = put(blob[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])
    while len(out) % 4:
        out.append(0)
    g["accessors"], g["bufferViews"], g["buffers"] = na, nv, [{"byteLength": len(out)}]
    for key in ("extensionsUsed", "extensionsRequired"):
        g[key] = sorted(set(g.get(key, [])) | {"KHR_mesh_quantization"})
    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    with open(path, "wb") as fh:
        fh.write(struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(out)))
        fh.write(struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(out), b"BIN\0") + out)


def main():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, "thankan-chettan-v2.blend"))
    bpy.context.scene.render.fps = FPS
    for ob in list(bpy.data.objects):
        if ob.type == "EMPTY":
            for ch in list(ob.children):
                ch.parent = None
            bpy.data.objects.remove(ob)
    decimate()
    add_chaya()
    add_morphs(add_mouth())
    rig = build_rig()
    skin_all(rig)
    join_by_material()
    animate(rig)
    bpy.context.scene.frame_set(0)
    glb = os.path.join(OUT, "thankan-chettan-rigged.glb")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(
        filepath=glb, export_format="GLB", export_yup=True, export_image_format="WEBP", export_vertex_color="MATERIAL",
        export_animations=True, export_animation_mode="NLA_TRACKS", export_anim_slide_to_zero=True,
        export_force_sampling=True, export_morph=True, export_morph_normal=False, export_rest_position_armature=False,
        export_skins=True, export_influence_nb=4)
    before = os.path.getsize(glb)
    quantize(glb)
    os.makedirs(os.path.dirname(APP_GLB), exist_ok=True)
    shutil.copyfile(glb, APP_GLB)
    print(f"SIZE {before} -> {os.path.getsize(glb)}")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=glb.replace(".glb", ".blend"), compress=True)


main()
