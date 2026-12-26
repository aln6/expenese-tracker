"""Build the detailed static Thankan Chettan model from references/character-sheet.png.

Run:  blender --background --python scripts/blender/build_mascot_v2.py [-- --renders DIR]

Everything is modelled in "sheet pixels" measured off the character sheet scaled to
2576x1449: x = sheetX(front view) - 535, f (forward) = sheetX(side view) - 1290 and
Y = sheet row (feet at 1308, top of hair at 146). `to_world` converts to metres (1.7 m tall,
facing -Y in Blender). Organic parts are signed distance fields meshed with OpenVDB; cloth,
collar and trims are parametric surfaces.
"""
import math
import os
from concurrent.futures import ThreadPoolExecutor

import bpy
import numpy as np
import openvdb as vdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets-source", "mascot-v2")
SCALE = 1.7 / 1162.0
FLOOR = 1308.0
rng = np.random.default_rng(7)


def to_world(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 1], FLOOR - p[..., 2]], -1) * SCALE


def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


SKIN, SKIN_DARK, BLUSH = srgb("#D08B5B"), srgb("#8A5034"), srgb("#C46A4A")
LIP, NAIL = srgb("#B5604C"), srgb("#DDA684")
HAIR, HAIR_LT, GREY = srgb("#26211F"), srgb("#544D49"), srgb("#A09D9A")
CLOTH, CRIMSON, ORANGE = srgb("#F4F1EC"), srgb("#9E1B08"), srgb("#E05319")
LEATHER, SOLE, INK = srgb("#6E503E"), srgb("#4E3B31"), srgb("#111111")


# ---------------------------------------------------------------- SDF toolkit
def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def catmull(pts, n):
    """Dense Catmull-Rom sampling of rows (any number of columns)."""
    p = np.asarray(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(p) - 3 - 1e-6, n):
        i = int(t)
        u = t - i
        a, b, c, d = p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2
                          + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


class Field:
    def __init__(self, lo, hi, vox):
        self.lo, self.vox = np.array(lo, float), vox
        self.ax = [np.arange(l, h + vox, vox, dtype=np.float32) for l, h in zip(lo, hi)]
        self.d = np.full([len(a) for a in self.ax], 1e3, np.float32)

    def view(self, lo=None, hi=None):
        if lo is None:
            s = (slice(None),) * 3
        else:
            s = tuple(slice(max(0, int((l - o) / self.vox)), max(1, int((h - o) / self.vox) + 2))
                      for l, h, o in zip(lo, hi, self.lo))
        x, f, y = (a[q] for a, q in zip(self.ax, s))
        return s, x[:, None, None], f[None, :, None], y[None, None, :]

    def apply(self, val, s, k, op):
        cur = self.d[s]
        self.d[s] = smin(cur, val, k) if op == "add" else smax(cur, -val, k)

    def ell(self, c, r, k=6, op="add", basis=None):
        m = max(r) + k + 6
        s, x, f, y = self.view([v - m for v in c], [v + m for v in c])
        p = [x - c[0], f - c[1], y - c[2]]
        if basis is not None:
            p = [p[0] * b[0] + p[1] * b[1] + p[2] * b[2] for b in basis]
        k0 = np.sqrt(sum((q / a) ** 2 for q, a in zip(p, r)))
        k1 = np.sqrt(sum((q / (a * a)) ** 2 for q, a in zip(p, r))) + 1e-6
        self.apply((k0 * (k0 - 1) / k1).astype(np.float32), s, k, op)

    def tube(self, pts, k=4, op="add", n=28, flat=None):
        """Tapered tube through rows (x, f, Y, radius)."""
        q = catmull(pts, n)
        q[:, 3] = np.maximum(q[:, 3], 0.3)
        m = q[:, 3].max() + k + 5
        s, x, f, y = self.view(q[:, :3].min(0) - m, q[:, :3].max(0) + m)
        val = np.full(np.broadcast_shapes(x.shape, f.shape, y.shape), 1e3, np.float32)
        ax = (x.ravel(), f.ravel(), y.ravel())
        for a, b in zip(q[:-1], q[1:]):
            # only cells near this segment can be affected by it
            lo, hi = np.minimum(a[:3], b[:3]) - m, np.maximum(a[:3], b[:3]) + m
            w = tuple(slice(*np.searchsorted(c, (l, h))) for c, l, h in zip(ax, lo, hi))
            ab = b[:3] - a[:3]
            L = float(ab @ ab) + 1e-9
            px, pf, py = x[w[0]] - a[0], f[:, w[1]] - a[1], y[:, :, w[2]] - a[2]
            t = np.clip((px * ab[0] + pf * ab[1] + py * ab[2]) / L, 0, 1)
            dist = np.sqrt((px - t * ab[0]) ** 2 + (pf - t * ab[1]) ** 2 + (py - t * ab[2]) ** 2)
            val[w] = np.minimum(val[w], dist - (a[3] + t * (b[3] - a[3])))
        self.apply(val.astype(np.float32), s, k, op)

    def loft(self, table, n=2.3, k=0, soft=5):
        """Rows: Y, half width, back f, front f, f of the widest point."""
        self.apply(self.loft_values(table, n, soft), (slice(None),) * 3, k, "add")

    def loft_values(self, table, n, soft):
        t = np.array(table, float)
        _, x, f, y = self.view()
        ys = y.ravel()
        cols = []
        for i in range(1, 5):
            v = np.interp(ys, t[:, 0], t[:, i])
            w = max(1, int(soft / self.vox))
            ker = np.hanning(2 * w + 3)
            pad = np.pad(v, w + 1, mode="edge")
            cols.append(np.convolve(pad, ker / ker.sum(), "valid").astype(np.float32)[None, None, :])
        w, b, fr, c = cols
        c = np.clip(c, b + 0.5, fr - 0.5)
        depth = np.where(f > c, fr - c, c - b)
        r = ((np.abs(x) / w) ** n + (np.abs(f - c) / depth) ** n) ** (1 / n)
        d = (r - 1) * np.minimum(w, depth)
        below = np.maximum(t[0, 0] - y, y - t[-1, 0])
        d = np.maximum(d, below).astype(np.float32)
        g = np.gradient(d, self.vox)
        return d / np.clip(np.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2), 0.6, 6)

    def surf(self, x, y):
        """Front-most surface f at (x, Y)."""
        i = int(round((x - self.lo[0]) / self.vox))
        j = int(round((y - self.lo[2]) / self.vox))
        col = self.d[i, :, j]
        inside = np.nonzero(col < 0)[0]
        if not len(inside):
            return None
        q = inside[-1]
        a, b = col[q], col[min(q + 1, len(col) - 1)]
        return self.lo[1] + self.vox * (q + a / (a - b) if b > a else q)

    def mesh(self, name, mat, color, tris, smooth=1):
        g = vdb.FloatGrid(4.0)
        g.copyFromArray(np.clip(self.d, -4, 4).astype(np.float32))
        pts, quads = g.convertToQuads(isovalue=0.0)
        p = np.asarray(pts) * self.vox + self.lo
        ob = make(name, p, np.asarray(quads).tolist(), mat)
        bpy.context.view_layer.objects.active = ob
        if smooth:
            m = ob.modifiers.new("s", "SMOOTH")
            m.factor, m.iterations = 0.5, smooth
        m = ob.modifiers.new("d", "DECIMATE")
        m.ratio = min(1.0, tris / (2.0 * len(quads)))
        apply_mods(ob)
        paint(ob, color)
        return ob


# ---------------------------------------------------------------- mesh toolkit
def make(name, p, faces, mat, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_world(p).tolist(), [], faces)
    if uvs is not None:
        lay = me.uv_layers.new(name="UVMap")
        for l in me.loops:
            lay.data[l.index].uv = uvs[l.vertex_index]
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.select_set(False)
    me.shade_smooth()
    return ob


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    me.shade_smooth()


def sheet_coords(ob):
    v = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get("co", v)
    v = v.reshape(-1, 3) / SCALE
    return np.stack([v[:, 0], -v[:, 1], FLOOR - v[:, 2]], -1)


def paint(ob, color):
    p = sheet_coords(ob)
    c = color(p) if callable(color) else np.broadcast_to(color, (len(p), 3))
    a = ob.data.color_attributes.new("Col", "BYTE_COLOR", "POINT")
    a.data.foreach_set("color", np.hstack([np.clip(c, 0, 1), np.ones((len(p), 1))]).ravel())


def grid_faces(nu, nv, close_u=False):
    F = []
    for i in range(nu if close_u else nu - 1):
        for j in range(nv - 1):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j
            F.append((a, b, b + 1, a + 1))
    return F


def solid(ob, t, offset=1):
    m = ob.modifiers.new("t", "SOLIDIFY")
    m.thickness, m.offset = t * SCALE, offset
    apply_mods(ob)


def wire(name, pts, r, mat, color, closed=False, sides=8):
    """Constant or per-point radius tube with rounded-looking closed ends."""
    p = np.asarray(pts, float)
    r = np.broadcast_to(np.asarray(r, float), (len(p),))
    tan = (np.roll(p, -1, 0) - np.roll(p, 1, 0)) if closed else np.gradient(p, axis=0)
    tan /= np.linalg.norm(tan, axis=1)[:, None]
    ref = np.array([0.13, 0.97, 0.21])
    V = []
    for q, t, rad in zip(p, tan, r):
        u = np.cross(t, ref)
        u /= np.linalg.norm(u)
        w = np.cross(t, u)
        for a in np.linspace(0, 2 * math.pi, sides, endpoint=False):
            V.append(q + rad * (math.cos(a) * u + math.sin(a) * w))
    n = len(p)
    F = []
    for i in range(n if closed else n - 1):
        for j in range(sides):
            a, b = i * sides, ((i + 1) % n) * sides
            F.append((a + j, a + (j + 1) % sides, b + (j + 1) % sides, b + j))
    if not closed:
        F += [tuple(range(sides)), tuple((n - 1) * sides + j for j in range(sides))]
    ob = make(name, np.array(V), F, mat)
    paint(ob, color)
    return ob


def material(name, rough, vertex=True, image=None, alpha=1.0, color=None, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if color is not None:
        b.inputs["Base Color"].default_value = (*color, 1)
    if vertex:
        a = nt.nodes.new("ShaderNodeVertexColor")
        a.layer_name = "Col"
        src = a.outputs["Color"]
        if image:
            t = nt.nodes.new("ShaderNodeTexImage")
            t.image = image
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs["Factor"].default_value = 1
            nt.links.new(t.outputs["Color"], mix.inputs["A"])
            nt.links.new(src, mix.inputs["B"])
            src = mix.outputs["Result"]
        nt.links.new(src, b.inputs["Base Color"])
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    return m


def noise1(v, seed, size=4096):
    """Smooth periodic-ish 1D value noise in [-1, 1]."""
    tab = np.random.default_rng(seed).uniform(-1, 1, size)
    i = np.floor(v).astype(int)
    u = v - i
    u = u * u * (3 - 2 * u)
    return tab[i % size] * (1 - u) + tab[(i + 1) % size] * u


def gauss(v, s):
    return np.exp(-(v / s) ** 2)


def mix(a, b, t):
    t = np.clip(np.asarray(t), 0, 1)[..., None]
    return a * (1 - t) + b * t


# ---------------------------------------------------------------- head
def build_head(M):
    H = Field((-122, -122, 142), (122, 132, 500), 1.0)
    skull = [  # Y, half width, back, front, widest f
        (158, 6, -25, 10, -8), (163, 34, -45, 34, -8), (175, 58, -68, 54, -8), (190, 71, -82, 68, -8),
        (205, 78, -91, 79, -6), (222, 81, -97, 88, -4), (242, 82, -100, 94, -2), (262, 83, -99, 95, 0),
        (285, 84, -95, 92, 2), (310, 83, -86, 91, 6), (335, 81, -72, 92, 10), (352, 77, -50, 93, 16),
        (368, 70, -22, 93, 24), (382, 59, 0, 94, 32), (393, 46, 16, 92, 40), (401, 31, 32, 86, 50),
        (406, 15, 46, 74, 58), (408, 4, 54, 64, 59)]
    H.loft(skull, 2.35)
    skull_d = H.d.copy()
    H.tube([(0, -18, 320, 54), (0, -12, 380, 56), (0, -10, 430, 59), (0, -8, 492, 66)], k=14, n=12)
    for s in (-1, 1):
        H.ell((s * 47, 58, 326), (30, 30, 26), k=16)                     # cheek
        H.ell((s * 35, 78, 257), (26, 15, 9), k=12)                      # brow ridge
        H.ell((s * 35, 97, 284), (25, 15, 15), k=9, op="sub")            # socket
        # eyelids: shell sphere opened by an almond slit
        L = Field((s * 35 - 32, 20, 252), (s * 35 + 32, 90, 318), 1.0)
        _, x, f, y = L.view()
        sph = np.sqrt((x - s * 35) ** 2 + (f - 56) ** 2 + (y - 285) ** 2)
        u = (x - s * 35) / 20.5
        arc = 1 - u ** 2
        almond = np.maximum((284.5 - 7.0 * arc) - y, y - (285 + 7.5 * arc))
        almond = np.maximum(almond, 60 - f)
        ball = smax(sph - 25.3, -almond, 1.5).astype(np.float32)
        sl, *_ = H.view((s * 35 - 32, 20, 252), (s * 35 + 32, 90, 318))
        cur = H.d[sl]
        n = [min(a, b) for a, b in zip(cur.shape, ball.shape)]
        cut = tuple(slice(0, q) for q in n)
        al = np.broadcast_to(almond, ball.shape)[cut]
        cur[cut] = smax(smin(cur[cut], ball[cut], 4), -al, 1.5)
        H.ell((s * 35, 75, 304), (19, 7, 6), k=8)                        # eye bag
        H.ell((s * 17.5, 90, 324), (10, 11, 9.5), k=6)                   # nostril wing
        # ear, angled so its bowl faces forward and outward
        a = math.radians(36)
        nrm, back, up = (s * math.cos(a), math.sin(a), 0), (s * math.sin(a), -math.cos(a), 0.0), (0, 0, 1)
        E = (nrm, back, up)

        def at(o, b, yy):
            return tuple(np.array((s * 90, -27, yy)) + o * np.array(nrm) + b * np.array(back))
        H.ell(at(0, 3, 294), (9, 25, 27), k=5, basis=E)
        H.ell(at(0, -4, 322), (8, 15, 19), k=9, basis=E)
        H.ell(at(9, 3, 294), (10.5, 18, 20), k=3, op="sub", basis=E)
        H.ell(at(6, -4, 306), (10, 10, 14), k=3, op="sub", basis=E)
        H.tube([(*at(1, 9, 283), 2.4), (*at(1, 12, 296), 2.8), (*at(1, 7, 309), 2.6)], k=4, n=10)
        H.ell(at(6, -12, 303), (5, 5, 7), k=4, basis=E)                  # tragus
    H.tube([(0, 84, 268, 9), (0, 90, 285, 10.5), (0, 97, 302, 14)], k=12, n=10)
    H.ell((0, 103, 318), (19, 19.5, 17.5), k=9)
    for s in (-1, 1):
        H.ell((s * 9.5, 103, 335), (5.5, 7, 4.5), k=3, op="sub")
    H.ell((0, 84, 390), (25, 13, 13), k=14)                              # chin
    H.tube([(-20, 84, 361, 3), (-8, 92, 356, 5), (0, 92.5, 357, 4.6), (8, 92, 356, 5), (20, 84, 361, 3)], k=5)
    H.tube([(-20, 84, 361, 3), (-9, 91, 365, 5.4), (0, 92.5, 366, 6), (9, 91, 365, 5.4), (20, 84, 361, 3)], k=2)
    _, x, f, y = H.view()
    front = np.clip((f - 40) / 20, 0, 1)
    for y0, half, amp in ((216, 20, .7), (223.5, 30, 1.1), (232.5, 42, 1.1)):
        curve = y0 + 2.2 * np.cos(x / 11) * np.exp(-(x / 30) ** 2)
        H.d += (amp * gauss(y - curve, 1.7) * np.clip((half - np.abs(x)) / 12, 0, 1) * front).astype(np.float32)
    for s in (-1, 1):                                                    # frown lines, smile folds
        H.d += (1.3 * gauss(x - s * 9 - (y - 252) * .1 * s, 2) * gauss(y - 251, 8) * front).astype(np.float32)
        fold = s * (27 + (y - 318) * 0.75)
        H.d += (1.6 * gauss(x - fold, 3) * gauss(y - 330, 13) * front).astype(np.float32)

    def color(p):
        x, f, y = p.T
        c = np.broadcast_to(SKIN, p.shape).copy()
        ax = np.abs(x)
        c = mix(c, BLUSH, .55 * gauss(ax - 52, 22) * gauss(y - 322, 20) * (f > 0))
        c = mix(c, BLUSH, .6 * gauss(ax, 24) * gauss(y - 320, 16) * (f > 88))
        c = mix(c, BLUSH, .5 * (ax > 86) * gauss(y - 300, 45))
        c = mix(c, SKIN_DARK, .35 * gauss(ax - 35, 24) * gauss(y - 270, 9) * (f > 40))
        c = mix(c, SKIN_DARK, .3 * gauss(ax - 35, 17) * gauss(y - 299, 4) * (f > 40))
        c = mix(c, SKIN_DARK, .45 * np.clip((y - 400) / 18, 0, 1))
        c = mix(c, SKIN_DARK, .12 * np.clip((y - 345) / 20, 0, 1) * (f > 0))
        u = (ax - 35) / 20.5
        rim = np.maximum((284.5 - 7 * (1 - u * u)) - y, y - (285 + 7.5 * (1 - u * u)))
        c = mix(c, srgb("#3A2018"), .8 * gauss(rim - .5, 1.5) * (f > 58) * (y < 287) * (np.abs(u) < 1.1))
        c = mix(c, LIP, .85 * (ax < 19) * gauss(y - 361.5, 7.5) * (f > 86))
        return c
    yield H, skull_d
    H.mesh("Head", M["skin"], color, 20000)


def build_eyes(M):
    for s, tag in ((-1, "R"), (1, "L")):
        c = np.array((s * 35, 56, 285))
        for part, r, ang, col in (("Sclera", 22.6, 95, "#EDE9E4"), ("Iris", 22.9, 23, "#5A3018"),
                                  ("Pupil", 23.1, 11.5, "#0B0807"), ("Glint", 23.3, 4.8, "#FFFFFF")):
            # aim slightly toward the viewer's centre; glint sits up and to one side
            yaw, pitch = (0, 0) if part != "Glint" else (-0.13, 0.17)
            V, nu, nv = [], 32, 10 if part == "Sclera" else 5
            for i in range(nu):
                for j in range(nv):
                    t = math.radians(ang) * j / (nv - 1)
                    a = 2 * math.pi * i / nu
                    d = np.array((math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)))
                    d = np.array((d[0] + yaw, d[1], d[2] - pitch))
                    V.append(c + r * d / np.linalg.norm(d))
            ob = make(f"{part}.{tag}", np.array(V), grid_faces(nu, nv, True), M["eye"])
            paint(ob, srgb(col))


# ---------------------------------------------------------------- hair
AXO = np.array((0.0, 288.0))                          # strand axis origin (f, Y)
AXD = np.array((-0.58, 0.815))                          # pointing back and down


def strand_phase(x, f, y):
    along = (f - AXO[0]) * AXD[0] + (y - AXO[1]) * AXD[1]
    perp = -(f - AXO[0]) * AXD[1] * 1.0 + (y - AXO[1]) * AXD[0]
    return np.arctan2(x, perp), along


def hair_color(p):
    x, f, y = p.T
    phi, along = strand_phase(x, f, y)
    streak = noise1(phi * 46 + 900 + along * .02, 3) * .6 + noise1(phi * 90 + 900, 4) * .4
    c = mix(np.broadcast_to(HAIR, p.shape), HAIR_LT, .35 + .75 * streak)
    temple = gauss(y - 252, 26) * np.clip((f + 75) / 45, 0, 1) * (np.abs(x) > 55)
    c = mix(c, GREY, temple * np.clip(.62 + .7 * streak, 0, 1))
    return c


def sweep_phase(x, f, y):
    """Angle around the quiff; strands follow lines of constant phase from the parting outward."""
    return np.arctan2(214 - y, f - 2) + .30 * np.sin(x / 34 + .4) + .0016 * x


def poly_sdf(f, y, poly):
    P = np.array(poly, float)
    d = np.full(np.broadcast_shapes(f.shape, y.shape), 1e9)
    ins = np.zeros(d.shape, bool)
    for a, b in zip(P, np.roll(P, -1, 0)):
        e = b - a
        t = np.clip(((f - a[0]) * e[0] + (y - a[1]) * e[1]) / (e @ e), 0, 1)
        d = np.minimum(d, (f - a[0] - t * e[0]) ** 2 + (y - a[1] - t * e[1]) ** 2)
        cond = (a[1] > y) != (b[1] > y)
        ins ^= cond & (f < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] + 1e-9) + a[0])
    return np.where(ins, -1, 1) * np.sqrt(d)


def build_hair(M, H, skull_d):
    C = Field((-122, -122, 142), (122, 132, 500), 1.0)
    C.loft([(155, 20, -40, 4, -14), (159, 44, -56, 30, -12), (166, 63, -69, 54, -10), (174, 77, -80, 68, -10),
            (184, 87, -91, 78, -10), (198, 94, -101, 85, -10), (215, 99, -109, 92, -10), (240, 101, -114, 100, -8),
            (262, 98, -113, 100, -8), (285, 91.5, -108, 97, -8), (305, 88.5, -101, 95, -12),
            (325, 80, -90, 92, -20), (340, 68, -82, 90, -30), (352, 52, -75, 80, -40), (357, 38, -68, 20, -45)], 2.2)
    _, x, f, y = C.view()
    line = [(120, 120), (120, 192), (66, 193), (50, 198), (36, 207), (28, 220), (29, 241), (13, 260), (9.5, 270),
            (9, 305), (-8, 306), (-10, 286), (-18, 270), (-40, 268), (-52, 285), (-44, 318), (-49, 338),
            (-60, 350), (-72, 358), (-140, 362), (-140, 120)]
    C.d = smax(C.d, poly_sdf(f, y, line).astype(np.float32), 7)
    phi, along = strand_phase(x, f, y)
    groove = 1.5 * noise1(phi * 13 + 700 + along * .006, 1) + .9 * noise1(phi * 30 + 700, 2)
    C.d += groove.astype(np.float32)
    C.d = np.maximum(C.d, -(skull_d + 5))
    # swept-over quiff: locks run from the parting (x = +58) up and across
    C.tube([(61, 86, 188, 4), (62, 50, 172, 4.5), (60, 8, 159, 3.5), (55, -22, 154, .5)], k=5, op="sub")
    low = np.array([(58, 56, 187, 6), (38, 73, 180, 12), (10, 80, 180, 14), (-20, 77, 181, 14),
                    (-47, 64, 189, 13), (-68, 45, 194, 11), (-84, 18, 204, 4)], float)
    high = np.array([(54, -14, 168, 7), (36, -6, 160, 12), (10, -4, 158, 13), (-18, -10, 160, 13),
                     (-46, -20, 168, 12.5), (-70, -30, 182, 10), (-80, -42, 206, 3)], float)
    Q = Field((-118, -80, 142), (80, 118, 232), 1.0)
    for i, t in enumerate(np.linspace(0, 1, 7)):
        q = low * (1 - t) + high * t
        crest = math.sin(math.pi * min(1, .18 + t * 1.05))
        q[1:5, 2] -= np.array((8, 12, 10, 5)) * crest
        q[1:5, 1] += 5 * crest
        q[:, 2] += 3.5 * np.sin(q[:, 0] / 20 + 2.4 * t)
        Q.tube(q, k=12, n=26)
    _, x, f, y = Q.view()
    ang = sweep_phase(x, f, y)
    Q.d += (1.9 * noise1(ang * 5.5 + 400, 21) + 1.0 * noise1(ang * 13 + 400, 22)).astype(np.float32)
    sl = tuple(slice(int(l - o), int(l - o) + n) for l, o, n in zip(Q.lo, C.lo, Q.d.shape))
    C.d[sl] = smin(C.d[sl], Q.d, 4)
    # the lock that dips onto the forehead
    C.tube([(34, 74, 180, 5), (18, 81, 187, 7), (3, 82, 191, 6), (-7, 82, 198, 1.5)], k=7)

    def color(p):
        c = hair_color(p)
        x_, f_, y_ = p.T
        ph = sweep_phase(x_, f_, y_)
        st = .65 * noise1(ph * 9 + 400, 23) + .35 * noise1(ph * 19 + 400, 24)
        qc = mix(np.broadcast_to(HAIR, p.shape), HAIR_LT, .35 + .7 * st)
        qc = mix(qc, GREY, np.clip(st * 2.8 - .2, 0, .9) * np.clip((f_ + 25) / 40, 0, 1))
        w = np.clip((212 - y_) / 10, 0, 1) * np.clip((f_ + 45) / 25, 0, 1) * np.clip((60 - x_) / 5, 0, 1) * np.clip((x_ + 92) / 10, 0, 1)
        c = mix(c, qc, w)
        return c

    # moustache and brows are bundles of tapered strands laid on the face
    F = Field((-80, 40, 235), (80, 130, 380), .8)
    for s in (-1, 1):
        for i, o in enumerate(np.linspace(-1, 1, 6)):
            mid = 1 - abs(o) * .25 + .12 * (-1) ** i
            pts = []
            for X, Y, half, r, lift in ((1, 345, 6, 5.4, 9), (14, 345, 9.5, 5.8, 10), (30, 349, 9.5, 5.4, 9),
                                        (45, 356, 6, 4.4, 7), (57, 360, 3, 3.2, 6), (65, 357, 1.2, 2.2, 5),
                                        (67.5, 348, .3, .7, 5)):
                yy = Y + o * half + (2.0 if o > 0 and 10 < X < 40 else 0)
                base = H.surf(s * min(X, 64), min(yy, 368)) or 60
                if X < 24:
                    base = 91 - X * .12
                pts.append((s * X, base + lift * mid - 3, yy, r))
            F.tube(pts, k=.7, n=36)
        for i, o in enumerate(np.linspace(-1, 1, 4)):
            pts = []
            for X, Y, half, r in ((12, 257, 3.4, 2.6), (25, 257, 3.6, 2.8), (40, 253.5, 3.6, 2.8),
                                  (52, 252, 3.0, 2.5), (61, 257, 1.6, 1.9), (67.5, 267, .2, .5)):
                pts.append((s * X, (H.surf(s * X, Y + o * half) or 70) + 1.6, Y + o * half, r))
            F.tube(pts, k=1.2, n=26)

    def fc(p):
        return mix(np.broadcast_to(srgb("#1C1917"), p.shape), HAIR_LT, .16 + .2 * gauss(p[:, 2] - 346, 6))
    yield
    C.mesh("Hair", M["hair"], color, 26000, smooth=1)
    F.mesh("MoustacheBrows", M["hair"], fc, 8000)


def build_glasses(M):
    wirec = srgb("#2A211D")
    for s, tag in ((-1, "R"), (1, "L")):
        ring, lens = [], [(s * 40.5, 97.5, 298.5)]
        for a in np.linspace(0, 2 * math.pi, 48, endpoint=False):
            X, Y = 40.5 + 26.5 * math.cos(a), 298.5 + 20.8 * math.sin(a)
            ring.append((s * X, 103.5 - .0036 * X * X - (Y - 298) * .06, Y))
        lens += ring
        wire(f"Frame.{tag}", ring, 1.55, M["metal"], wirec, closed=True)
        ob = make(f"Lens.{tag}", np.array(lens), [(0, i + 1, (i + 1) % 48 + 1) for i in range(48)], M["lens"])
        paint(ob, np.ones(3))
        arm = catmull([(s * 66.5, 88, 294), (s * 74, 86, 293), (s * 82, 74, 290), (s * 91, 30, 281),
                       (s * 95, -8, 273), (s * 94, -24, 270)], 24)
        wire(f"Temple.{tag}", arm, 1.5, M["metal"], wirec)
        wire(f"Hinge.{tag}", [(s * 66, 89, 294), (s * 73, 86.5, 293.5)], 2.6, M["metal"], wirec)
    wire("Bridge", catmull([(-14.5, 102.5, 297), (-8, 107, 292), (0, 108.5, 290.5), (8, 107, 292), (14.5, 102.5, 297)], 14),
         1.5, M["metal"], wirec)


# ---------------------------------------------------------------- clothes
def build_shirt(M):
    T = Field((-275, -145, 380), (275, 150, 870), 2.0)
    T.loft([(392, 42, -80, 30, -20), (402, 62, -92, 44, -22), (415, 90, -103, 55, -26), (430, 122, -112, 64, -28),
            (446, 142, -120, 71, -28), (470, 151, -127, 80, -26), (505, 150, -132, 92, -22), (550, 147, -133, 103, -16),
            (600, 146, -130, 113, -10), (650, 146, -126, 126, -4), (700, 148, -126, 134, 0), (750, 151, -130, 135, 0),
            (800, 154, -133, 134, 0), (870, 157, -135, 136, 0)], 2.35, soft=18)
    body = T.d.copy()
    _, x, f, y = T.view()
    ax = np.abs(x)
    a, b = np.array((-0.0 + 130, -45, 478)), np.array((212, -60, 606))
    e = (b - a) / np.linalg.norm(b - a)
    L = np.linalg.norm(b - a)
    px, pf, py = ax - a[0], f - a[1], y - a[2]
    t = px * e[0] + pf * e[1] + py * e[2]
    rad = np.sqrt(np.maximum(px ** 2 + pf ** 2 + py ** 2 - t ** 2, 0))
    rs = 50 + 3.5 * np.clip(t / L, 0, 1) + 1.2 * np.sin(t * .11 + pf * .05) * np.clip(t / L, 0, 1)
    ball = np.sqrt(px ** 2 + pf ** 2 + py ** 2) - 50
    sleeve = np.where(t < 0, ball, rad - rs)
    sleeve = np.maximum(sleeve, t - L)
    T.d = smin(body, sleeve.astype(np.float32), 34)
    T.base = T.d.copy()
    seam = gauss(body - sleeve, 3.0) * (y > 420)
    T.d += (.9 * seam + .8 * gauss(t - (L - 14), 1.8) * (ax > 170)).astype(np.float32)
    T.d = smax(T.d, -np.maximum(rad - rs + 6.5, (L - 46) - t).astype(np.float32), 1)        # open cuff
    # cloth folds
    front = f > 0
    fold = (2.9 * np.sin((y - 1.1 * ax) * .085 + 1) * gauss(ax - 118, 34) * gauss(y - 545, 60)
            + 2.8 * np.sin((y + .55 * ax) * .10) * gauss(y - 765, 48) * np.clip(ax / 60, 0, 1)
            + 2.4 * np.sin((y - .5 * x) * .06 + 2) * gauss(y - 650, 80) * np.clip((-f - 30) / 50, 0, 1))
    T.d += fold.astype(np.float32)
    T.d -= (1.8 * np.clip((14 - ax) / 2.5, 0, 1) * front).astype(np.float32)                  # placket
    T.d += (1.0 * gauss(y - 474 - .0004 * x * x, 1.8) * (f < -60) * (ax < 150)).astype(np.float32)  # yoke
    # V neck and shirt-tail hem
    vee = np.maximum(ax - np.clip((476 - y) * 1.12, 0, 60), 5 - f)
    T.d = smax(T.d, -vee.astype(np.float32), 2)
    neck = np.maximum(np.sqrt(x ** 2 + (f + 14) ** 2) - 71, y - (393 + (f + 80) * .33))   # room for the collar
    T.d = smax(T.d, -neck.astype(np.float32), 1)
    hem = 860 - 36 * np.clip((ax - 40) / 112, 0, 1) ** 1.6
    T.d = np.maximum(T.d, (y - hem).astype(np.float32) * .9)
    T.d += (.9 * gauss(hem - y - 9, 1.8)).astype(np.float32)
    split = np.maximum(np.abs(x + 9) - (y - 822) * .13, 60 - f)
    T.d = smax(T.d, -split.astype(np.float32), 1)
    cavity = np.maximum(body + 6, (hem - 30) - y)
    T.d = np.maximum(T.d, -cavity.astype(np.float32))
    yield T
    T.mesh("Shirt", M["cloth"], CLOTH, 16000, smooth=2)


def patch(name, T, outline, lift, mat, color, nx=13, thick=2.0):
    """Quad patch conforming to the shirt front. outline(u) -> (x, yTop, yBottom)."""
    ny = 8
    V = []
    for i in range(nx):
        X, y0, y1 = outline(i / (nx - 1))
        for j in range(ny):
            Y = y0 + (y1 - y0) * j / (ny - 1)
            V.append((X, smooth_surf(T, X, Y) + lift, Y))
    ob = make(name, np.array(V), grid_faces(nx, ny), mat)
    # make sure faces look forward before thickening
    if ob.data.polygons[0].normal.y > 0:
        ob.data.flip_normals()
    solid(ob, thick, 1)
    paint(ob, color)
    return ob


def smooth_surf(T, X, Y):
    v = [T.surf(X + a, Y + b) for a in (-6, 0, 6) for b in (-6, 0, 6)]
    return float(np.mean([q for q in v if q is not None]))


def build_shirt_details(M, T):
    patch("Pocket", T, lambda u: (38 + 85 * u, 554, 609 + 21 * (1 - abs(2 * u - 1))), .4, M["cloth"],
          CLOTH * .97, thick=2.4)
    patch("PocketTrimTop", T, lambda u: (37.5 + 86 * u, 531, 543), .4, M["cloth"], CRIMSON, thick=3.4)
    patch("PocketTrimLow", T, lambda u: (37.5 + 86 * u, 543, 555), .4, M["cloth"], ORANGE, thick=3.4)
    f0 = smooth_surf(T, 58, 530)
    wire("Pen", [(59, f0 + 7, 508), (59, f0 + 7, 510), (58.5, f0 + 7, 530), (58, f0 + 7.5, 552), (58, f0 + 7.5, 555)],
         [1.5, 3.6, 3.8, 3.6, 1.5], M["pen"], INK, sides=12)
    wire("PenClip", [(59, f0 + 11, 512), (58.8, f0 + 12, 520), (58.2, f0 + 11.6, 543)], 1.2, M["metal"], srgb("#55585C"))
    for i, Y in enumerate((492, 560, 628, 696, 766)):
        fz = smooth_surf(T, 0, Y)
        slope = (smooth_surf(T, 0, Y + 8) - smooth_surf(T, 0, Y - 8)) / 16
        V, prof = [], ((0, 1.4), (3.2, 1.4), (4.2, 2.6), (5.6, 2.4), (6.2, 1.0), (6.2, -1.5))
        for k in range(20):
            a = 2 * math.pi * k / 20
            for r, h in prof:
                dy = r * math.sin(a)
                V.append((r * math.cos(a), fz + 1.2 + h + slope * dy, Y + dy))
        ob = make(f"Button.{i + 1}", np.array(V), grid_faces(20, len(prof), True), M["button"])
        paint(ob, srgb("#E4DFD6"))


def push_out(T, V, gap, nv):
    """Move a (rows x nv) sheet outward until it clears the shirt by `gap`, keeping it smooth."""
    d = T.base
    g = np.gradient(d, T.vox)
    P0 = np.array(V, float)
    P = P0.copy()

    def sample(vol, q):
        i = np.clip(np.floor(q).astype(int), 0, np.array(vol.shape) - 2)
        u = q - i
        out = 0
        for c in np.ndindex(2, 2, 2):
            w = np.prod(np.where(c, u, 1 - u), 1)
            out = out + w * vol[i[:, 0] + c[0], i[:, 1] + c[1], i[:, 2] + c[2]]
        return out
    for _ in range(10):
        q = (P - T.lo) / T.vox
        n = np.stack([sample(k, q) for k in g], -1)
        n /= np.linalg.norm(n, axis=1)[:, None] + 1e-6
        P += n * np.clip(gap - sample(d, q), 0, 3)[:, None]
        D = np.pad((P - P0).reshape(-1, nv, 3), ((1, 1), (1, 1), (0, 0)), mode="edge")
        D = (2 * D[1:-1, 1:-1] + D[:-2, 1:-1] + D[2:, 1:-1] + D[1:-1, :-2] + D[1:-1, 2:]) / 6
        P = P0 + D.reshape(-1, 3)
    return P


def tuck_under(ob, cover, gap):
    """Sink vertices of `ob` that sit closer than `gap` to `cover` so nothing pokes through."""
    P, C = sheet_coords(ob), sheet_coords(cover)
    n = np.empty(len(P) * 3)
    ob.data.vertices.foreach_get("normal", n)
    n = n.reshape(-1, 3) * (1, -1, -1)
    near = np.nonzero(P[:, 2] < 480)[0]
    for i in near:
        d = np.sqrt(((C - P[i]) ** 2).sum(1).min())
        P[i] -= n[i] * max(0, gap - d)
    ob.data.vertices.foreach_set("co", to_world(P).ravel())
    ob.data.update()


def build_collar(M, T):
    top = [(0, -77, 366), (32, -70, 367), (54, -48, 373), (62, -20, 385), (60, 12, 403), (54, 38, 419), (47, 60, 432)]
    bot = [(0, -99, 394), (44, -92, 396), (76, -64, 401), (90, -30, 412), (92, 8, 430), (89, 38, 449), (80, 63, 466)]
    n, nv = 33, 10
    t, b = catmull(top, n), catmull(bot, n)
    flip = np.array((-1, 1, 1))
    t = np.vstack([t[::-1] * flip, t[1:]])
    b = np.vstack([b[::-1] * flip, b[1:]])
    V = []
    for p, q in zip(t, b):
        out = np.array((p[0] + q[0], p[1] + q[1] + 40, 0.0))
        out /= np.linalg.norm(out) + 1e-6
        for v in np.linspace(0, 1, nv):
            V.append(p * (1 - v) + q * v + out * 3 * math.sin(math.pi * v) + np.array((0, 0, -3 * math.sin(math.pi * v))))
    ob = make("Collar", push_out(T, V, np.tile(np.interp(np.linspace(0, 1, nv), (0, .3, 1), (-4, 5, 6)), len(t)), nv), grid_faces(len(t), nv), M["cloth"])
    solid(ob, 3.4, 0)
    paint(ob, CLOTH)
    V = []                                                               # inner stand
    for p in t:
        c = np.array((0, -14, 0))
        inn = np.array((p[0], p[1], 0)) - c
        inn /= np.linalg.norm(inn)
        for v in np.linspace(0, 1, 5):
            V.append(p + np.array((0, 0, 44 * v)) + inn * (-3 - 4 * v))
    ob = make("CollarStand", np.array(V), grid_faces(len(t), 5), M["cloth"])
    solid(ob, 2.6, 0)
    paint(ob, CLOTH * .95)


def cloth_texture():
    """Mundu wrap texture: u runs along the wrapped length, v up from the hem."""
    W, Hh = 2048, 1024
    u = np.arange(W)[None, :] / W * WRAP_LEN
    v = np.arange(Hh)[:, None] / Hh * 400.0
    r = np.random.default_rng(5)
    img = np.broadcast_to(np.array((244, 241, 236)) / 255.0, (Hh, W, 3)).copy()
    weave = r.normal(0, .004, (Hh, 1, 1)) + r.normal(0, .004, (1, W, 1))
    cr, og = np.array((158, 27, 8)) / 255.0, np.array((224, 83, 25)) / 255.0
    uu, vv = np.broadcast_to(u, (Hh, W)), np.broadcast_to(v, (Hh, W))

    def band(mask, col, a=.92):
        img[mask] = img[mask] * (1 - a) + col * a
    band((vv > 12) & (vv < 21.5), og)
    band((vv >= 21.5) & (vv < 32), cr)
    e = WRAP_LEN - uu                                                    # distance from the free edge
    band((e > 27) & (e < 29.5), og)
    band((e > 37) & (e < 42), og)
    band((e >= 42) & (e < 50), cr)
    img = np.clip(img + weave, 0, 1)
    im = bpy.data.images.new("mundu_weave", W, Hh)
    im.pixels.foreach_set(np.dstack([img, np.ones((Hh, W))]).astype(np.float32).ravel())
    im.pack()
    return im


WRAP_LEN = 1100.0


def drape(x, front, Y):
    """Diagonal folds falling from the waist tuck: (displacement, valley shading)."""
    x, Y = np.asarray(x, float), np.asarray(Y, float)
    d, sh = np.zeros(np.broadcast(x, Y).shape), np.zeros(np.broadcast(x, Y).shape)
    env = np.clip((Y - 850) / 50, 0, 1) * np.clip((1205 - Y) / 190, 0, 1)
    for on, slope, x0, amp, wid in ((1, .12, -50, 6, 11), (1, .36, -48, 7.5, 13), (1, .68, -46, 7, 15), (1, 1.15, -44, 6, 17),
                                    (0, -.24, -8, 5, 17), (0, .24, 8, 5, 17), (0, 0, 0, 3, 20)):
        side = front if on else ~np.asarray(front)
        q = (x - x0 - (Y - 850) * slope) / (wid * (1 + (Y - 850) / 500))
        ridge = np.where(q > 0, np.exp(-(q * 1.25) ** 2), np.exp(-(q * .62) ** 2))      # sharper on one side
        d += side * env * amp * ridge
        sh += side * env * .13 * np.exp(-((q - 1.25) / .75) ** 2)
    return d, np.clip(sh, 0, .22)


def build_mundu(M):
    nu, nv = 180, 34
    t = np.array([(800, 144, -112, 114), (860, 150, -115, 116), (930, 153, -114, 115), (1050, 155.5, -110, 114),
                  (1140, 158, -114, 111), (1240, 158, -115, 109)], float)
    # start under the flap, wrap once and finish on top at x = -93 on the front
    end = math.atan2(-93, 100)
    th = np.linspace(end + 2 * math.pi + .75, end, nu)
    V, UV = [], []
    arc = 0
    prev = None
    rows = []
    for i, a in enumerate(th):
        s = i / (nu - 1)
        lift = 1.0 + 5.0 * np.clip((s - .55) / .4, 0, 1)
        x0, f0 = math.sin(a), math.cos(a)
        ref = np.array((x0 * 156, f0 * 112))
        if prev is not None:
            arc += np.linalg.norm(ref - prev)
        prev = ref
        rows.append((a, s, lift, arc))
    total = arc
    for a, s, lift, arc in rows:
        near = total - arc
        hem = 1228 + 13 * np.clip(1 - near / 170, 0, 1) - 6 * abs(math.sin(a)) ** 4
        for j in range(nv):
            v = j / (nv - 1)
            Y = 805 + (hem - 805) * v
            w, b, fr = (np.interp(Y, t[:, 0], t[:, k]) for k in (1, 2, 3))
            c, n = 0.0, 2.45
            sx, sf = math.sin(a), math.cos(a)
            dep = fr if sf > 0 else -b
            r = ((abs(sx) / w) ** n + (abs(sf) / dep) ** n) ** (-1 / n)
            x, f = r * sx, r * sf + c
            dr = float(drape(x, sf > 0, Y)[0])
            dr += 1.1 * math.sin(a * 7 + 1) * v
            k = 1 + (lift + dr) / r
            V.append((x * k, f * k, Y))
            UV.append(((WRAP_LEN - near) / WRAP_LEN, (hem - Y) / 400.0 * .999 + .0005))
    ob = make("Mundu", np.array(V), grid_faces(nu, nv), M["mundu"], UV)
    c = ob.data.polygons[len(ob.data.polygons) // 2]
    if c.normal.x * c.center.x + c.normal.y * c.center.y < 0:
        ob.data.flip_normals()
    solid(ob, 2.0, -1)
    paint(ob, lambda p: (1 - drape(p[:, 0], p[:, 1] > 0, p[:, 2])[1])[:, None] * np.ones(3)
          - np.array((0, .3, .6)) * .06 * drape(p[:, 0], p[:, 1] > 0, p[:, 2])[1][:, None])


# ---------------------------------------------------------------- limbs
def build_arm(M):
    A = Field((-365, -115, 570), (-160, 65, 912), 1.25)
    A.tube([(-196, -58, 575, 38), (-209, -63, 610, 38.5), (-232, -60, 645, 39.5), (-258, -50, 690, 37.5),
            (-281, -36, 730, 30), (-300, -24, 757, 25), (-309, -18, 775, 23.5), (-316, -14, 792, 22)], k=2, n=24)
    A.ell((-232, -78, 645), (22, 20, 22), k=16)                          # elbow
    u = np.array((-29, 8, 62.0))
    u /= np.linalg.norm(u)
    fw = np.array((0, 1, 0)) - u * u[1]
    fw /= np.linalg.norm(fw)
    B = (np.cross(u, fw), fw, u)
    A.ell((-326, -9, 812), (17.5, 37, 39), k=12, basis=B)                # palm
    A.ell((-333, -6, 829), (14, 37, 21), k=8, basis=B)
    fingers = ((-34, -31, -28, 885, 8.8), (-13, -9, -5, 899, 9.8), (9, 13, 16, 903, 10.0), (29, 33, 34, 893, 9.8))
    tips = []
    for f0, f1, f2, end, r in fingers:
        m = 838 + (end - 838) * .5
        A.tube([(-332, f0, 828, r + 1), (-342, f0 + 1, 844, r + .4), (-345, f1, m + 3, r + .3),
                (-341, (f1 + f2) / 2, (m + end) / 2 + 2, r - .5), (-334, f2, end - r + 1, r - 1.4)], k=2.2, n=16)
        tips.append((-334 - r + 1.2, f2, end - r - 1))
    A.tube([(-314, 8, 785, 15), (-302, 26, 803, 13.5), (-292, 39, 822, 11.2), (-287, 47, 841, 9.6)], k=7, n=14)
    nails = [np.array(t) for t in tips] + [np.array((-286, 57.5, 840))]
    for q in nails[:4]:
        A.ell(tuple(q + (0.6, 0, 0)), (2.2, 6, 7.5), k=1.0)
    A.ell(tuple(nails[4] + (0, -1.6, 0)), (6.4, 2.6, 8), k=1.0)

    def color(p):
        c = np.broadcast_to(SKIN, p.shape).copy()
        x, f, y = p.T
        c = mix(c, SKIN_DARK, .28 * np.clip((640 - y) / 40, 0, 1))
        c = mix(c, BLUSH, .3 * gauss(y - 845, 10) + .25 * np.clip((y - 870) / 25, 0, 1))
        c = mix(c, BLUSH, .3 * gauss(y - 645, 22) * (f < -75))
        for i, q in enumerate(nails):
            d = (p - q) / (np.array((3.4, 6, 7.5)) if i < 4 else np.array((6.4, 3.2, 8)))
            c = mix(c, NAIL, .85 * (np.sum(d * d, 1) < 1.05))
        return c
    yield
    ob = A.mesh("Arm.R", M["skin"], color, 6500)
    mirror(ob, "Arm.L")


def mirror(ob, name):
    me = ob.data.copy()
    v = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", v)
    v[0::3] *= -1
    me.vertices.foreach_set("co", v)
    me.flip_normals()
    o = bpy.data.objects.new(name, me)
    me.name = name
    bpy.context.scene.collection.objects.link(o)


def build_foot(M):
    """Local frame: x toward the big toe, f forward; then toed out 14 degrees."""
    lo, hi = (-60, -60, 1130), (60, 145, 1312)
    ft = Field(lo, hi, 1.25)
    ft.tube([(6, -4, 1125, 31), (6, -5, 1215, 30), (4, -6, 1250, 29), (2, -8, 1264, 28)], k=2, n=12)
    ft.ell((1, -18, 1270), (27, 29, 23), k=10)
    ft.tube([(4, 0, 1258, 27), (3, 32, 1265, 25), (0, 66, 1276, 19), (0, 92, 1282, 13)], k=12, n=14)
    ft.ell((-4, 78, 1282), (37, 32, 14), k=10)
    toes = ((22, 92, 23, 121, 13.2), (3, 96, 2, 119, 9.8), (-12, 93, -15, 114, 9.2), (-25, 88, -29, 107, 8.6),
            (-36, 80, -40, 97, 8))
    for x0, f0, x1, f1, r in toes:
        ft.tube([(x0, f0, 1281, r * .95), ((x0 + x1) / 2, (f0 + f1) / 2, 1279, r), (x1, f1, 1291.5 - r, r)], k=2.0, n=8)
    ft.d = np.maximum(ft.d, ft.view()[3] - 1294)
    bare = ft.d.copy()

    def color(p):
        c = mix(np.broadcast_to(SKIN, p.shape), SKIN_DARK, .5 * np.clip((1262 - p[:, 2]) / 40, 0, 1))
        c = mix(c, BLUSH, .35 * np.clip((p[:, 1] - 95) / 20, 0, 1))
        for x0, f0, x1, f1, r in toes:
            d = (p - np.array((x1, f1 + r * .55, 1291.5 - r * 1.75))) / np.array((r * .62, r * .55, r * .5))
            c = mix(c, NAIL, .85 * (np.sum(d * d, 1) < 1))
        return c
    parts = [ft.mesh("Foot.R", M["skin"], color, 4500)]

    S = Field(lo, hi, 1.25)                                              # straps hug the foot
    _, x, f, y = S.view()
    foot = np.maximum(bare, y - 1297)
    n1 = np.array((.80, .60))
    d1 = np.abs((f - 24) * n1[0] + (y - 1262) * n1[1]) - 15.5
    edge = 87 + 10 * gauss(x - 12.5, 5) - .012 * (x - 5) ** 2 + (1268 - y) * .35
    d2 = np.maximum(f - edge, (edge - 27 - .25 * np.maximum(1290 - y, 0)) - f)
    s1 = smax(foot - 4.6, d1, 1.5)
    s2 = smax(foot - 4.0, d2 * .9, 1.5)
    s1 += .9 * gauss(d1 + 3.5, 1.3)
    s2 += .8 * gauss(d2 + 3.5, 1.3)
    along = (f - 24) * -.60 + (y - 1262) * .80                           # raised buckle pad, outer side
    pad = np.maximum(np.abs(along - 2) - 13, d1 + 4.5)
    s1 -= 1.8 * np.clip(-pad / 1.5, 0, 1) * (x < -8)
    d = np.minimum(s1, s2)
    S.d = np.maximum(np.maximum(d, -(foot + 1.5)), 1215 - y).astype(np.float32)
    parts.append(S.mesh("Straps.R", M["leather"], LEATHER, 3500))

    out = catmull([(0, -50), (24, -42), (29, -12), (31, 25), (39, 70), (40, 110), (26, 136), (0, 138), (-26, 127),
                   (-46, 98), (-45, 62), (-31, 22), (-28, -12), (-24, -42), (0, -50)], 57)[:-1]
    prof = ((.90, 1289), (.985, 1289), (1.0, 1290.5), (1.0, 1306), (.985, 1308), (.0, 1308))
    c0 = np.array((0, 44))
    V = [(*(c0 + (p - c0) * k), Y) for p in out for k, Y in ((0, 1291.5),) + prof]
    ob = make("Sole.R", np.array(V), grid_faces(len(out), len(prof) + 1, True), M["leather"])
    paint(ob, SOLE)
    parts.append(ob)
    a = math.radians(-14)
    for ob in parts:                                                     # place and mirror
        p = sheet_coords(ob)
        x, f = p[:, 0], p[:, 1]
        q = np.stack([x * math.cos(a) + f * math.sin(a) - 92, -x * math.sin(a) + f * math.cos(a) - 32, p[:, 2]], -1)
        ob.data.vertices.foreach_set("co", to_world(q).ravel())
        ob.data.update()
        mirror(ob, ob.name.replace(".R", ".L"))


# ---------------------------------------------------------------- finish
def bake_ao(strength=.68, rays=28, dist=60 * SCALE):
    """Multiply soft ambient occlusion into the vertex colours."""
    obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    V, F, n = [], [], 0
    for o in obs:
        if o.name.startswith("Lens"):
            continue
        V += [v.co.copy() for v in o.data.vertices]
        F += [tuple(i + n for i in p.vertices) for p in o.data.polygons]
        n = len(V)
    tree = BVHTree.FromPolygons(V, F)
    g = (1 + 5 ** .5) / 2
    dirs = [Vector((math.cos(2 * math.pi * i / g) * math.sqrt(1 - z * z), math.sin(2 * math.pi * i / g) * math.sqrt(1 - z * z), z))
            for i in range(rays) for z in [1 - (i + .5) / rays]]
    for o in obs:
        if o.name.startswith(("Lens", "Glint", "Iris", "Pupil")):
            continue
        me = o.data
        occ = np.empty(len(me.vertices))
        for i, v in enumerate(me.vertices):
            q = v.normal.to_track_quat("Z", "Y")
            start = v.co + v.normal * (1.2 * SCALE)
            tot = w = 0.0
            for d in dirs:
                hit = tree.ray_cast(start, q @ d, dist)
                w += d.z
                if hit[0] is not None:
                    tot += d.z * (1 - hit[3] / dist)
            occ[i] = tot / w
        e = np.empty(len(me.edges) * 2, int)
        me.edges.foreach_get("vertices", e)
        e = e.reshape(-1, 2)
        for _ in range(2):
            acc, cnt = occ.copy(), np.ones(len(occ))
            np.add.at(acc, e[:, 0], occ[e[:, 1]])
            np.add.at(acc, e[:, 1], occ[e[:, 0]])
            np.add.at(cnt, e[:, 0], 1)
            np.add.at(cnt, e[:, 1], 1)
            occ = acc / cnt
        a = me.color_attributes["Col"]
        c = np.empty(len(me.vertices) * 4)
        a.data.foreach_get("color", c)
        c = c.reshape(-1, 4)
        # tint occlusion warm so skin and cloth do not go muddy
        c[:, :3] *= 1 - strength * occ[:, None] * np.array((.85, 1.0, 1.08))
        a.data.foreach_set("color", np.clip(c, 0, 1).ravel())


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(OUT, exist_ok=True)
    M = {
        "skin": material("Skin", .52), "hair": material("Hair", .55), "eye": material("Eye", .12),
        "cloth": material("Cloth", .85), "button": material("Button", .4), "leather": material("Leather", .6),
        "pen": material("Pen", .25), "metal": material("Metal", .35, metal=.4),
        "lens": material("Lens", .05, vertex=False, alpha=.05, color=(.6, .7, .8)),
        "mundu": material("Mundu", .85, image=cloth_texture()),
    }
    # field maths runs in threads (NumPy releases the GIL); Blender data only on the main thread
    def head_then_hair():
        g = build_head(M)
        H, skull = next(g)
        h = build_hair(M, H, skull)
        next(h)
        return g, h
    with ThreadPoolExecutor(3) as pool:
        hh = pool.submit(head_then_hair)
        shirt, arm = build_shirt(M), build_arm(M)
        ts, ta = pool.submit(next, shirt), pool.submit(next, arm)
        build_eyes(M)
        build_glasses(M)
        build_mundu(M)
        T = ts.result()
        ta.result()
        gens = [*hh.result(), shirt, arm]
    for g in gens:
        next(g, None)
    build_shirt_details(M, T)
    build_collar(M, T)
    tuck_under(bpy.data.objects["Shirt"], bpy.data.objects["Collar"], 5.5)
    build_foot(M)
    bake_ao()
    root = bpy.data.objects.new("ThankanChettan", None)
    bpy.context.scene.collection.objects.link(root)
    tris = 0
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            o.parent = root
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print("TRIS", tris, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in root.children})
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "thankan-chettan-v2.glb"), export_format="GLB",
                              export_yup=True, export_image_format="WEBP", export_vertex_color="MATERIAL")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "thankan-chettan-v2.blend"), compress=True)


main()
