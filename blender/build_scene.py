"""Retro Desk v2 - scene build: modeling, materials, lighting, Cycles preview.

  blender -b --factory-startup -P build_scene.py -- [samples] [preview_name]

1 unit = 1 m, Z-up. Every mesh object ends with identity transforms (geometry is built in world space).
Collections: Static_Baked, Emissive, Screen, Lights, Camera.
"""
import sys, os, math, random
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pixelart as px  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(argv[0]) if argv else 128
PREVIEW_NAME = argv[1] if len(argv) > 1 else "02_cycles_preview"
TEX_DIR = os.path.join(HERE, "textures")
REN_DIR = os.path.join(HERE, "renders")
os.makedirs(TEX_DIR, exist_ok=True); os.makedirs(REN_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
rng = random.Random(7)
R = math.radians
DESK_Z = 0.75
WALL_Y = 0.80


def lin(h):
    h = h.lstrip('#')
    s = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in s) + (1.0,)


COLL = {}
for name in ("Static_Baked", "Emissive", "Screen", "Lights", "Camera"):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    COLL[name] = c

# =============================================================== textures (original pixel art)
def make_image(name, arr):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set((arr[::-1].astype(np.float32) / 255.0).ravel())
    img.filepath_raw = os.path.join(TEX_DIR, name + ".png")
    img.file_format = 'PNG'
    img.save()
    return img

IMG = {k: make_image(k, f()) for k, f in {
    "poster_moth_rider": px.poster_moth_rider, "poster_castle_byte": px.poster_castle_byte,
    "poster_neon_drift": px.poster_neon_drift, "poster_star_puff": px.poster_star_puff,
    "poster_pixel_pirates": px.poster_pixel_pirates, "crt_frame": px.crt_frame,
    "window_city": px.city, "clock_face": px.clock_face, "handheld_screen": px.handheld_screen,
    "cart_label": px.cart_label,
}.items()}

# =============================================================== materials (Principled BSDF only)
M = {}

def _bsdf(m):
    return m.node_tree.nodes.get("Principled BSDF")

def mat(key, color, rough=0.5, metal=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = _bsdf(m)
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = lin(emit)
        b.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = lin(emit or color)
    M[key] = m
    return m

def tex_mat(key, img, rough=0.7, strength=0.0):
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    b = _bsdf(m)
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    t.interpolation = 'Closest'
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    if strength > 0:
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = strength
    M[key] = m
    return m

for key, args in {
    "wall": ("#1a1430", 0.95), "beige": ("#d8ccb0", 0.4), "beige_dk": ("#b9ad92", 0.48),
    "grey": ("#6d6a72", 0.45), "dark": ("#2a2830", 0.5), "black": ("#151417", 0.35), "crt_inner": ("#08080a", 0.25),
    "cable": ("#121114", 0.35), "paper": ("#d8d0c0", 0.85), "tape": ("#e8e0c8", 0.6), "accent": ("#6a4ac0", 0.4),
    "led_green": ("#40ff60", 0.3), "led_amber": ("#ffb040", 0.3), "cube_orange": ("#ec8a1e", 0.35),
    "symbol": ("#4a2008", 0.5), "rivet": ("#3a1a08", 0.4), "stone": ("#7a5aa0", 0.55), "cup": ("#b08a5a", 0.75),
    "sleeve": ("#6a4a2a", 0.8), "lid": ("#eeeae0", 0.35), "handheld": ("#e0642a", 0.38), "pot": ("#c0603a", 0.7),
    "soil": ("#2a1a10", 0.95), "cactus": ("#4aa84a", 0.6), "cactus_dk": ("#2e7a3a", 0.6), "flower": ("#ff6aa8", 0.5),
    "flower_c": ("#ffd040", 0.5), "btn_mag": ("#e0408a", 0.35), "btn_cyan": ("#30c0e0", 0.35),
    "btn_yel": ("#f0c030", 0.35), "btn_lime": ("#80d040", 0.35), "floppy_a": ("#1a2a5a", 0.4),
    "floppy_b": ("#5a1a2a", 0.4), "pad": ("#2a2a2e", 0.8), "book_band": ("#b0905a", 0.4),
}.items():
    mat(key, *args)
mat("shelf", "#3e3e4a", 0.4, metal=0.5)
mat("metal", "#a0a0a8", 0.3, metal=1.0)
BOOK_KEYS = []
for i, c in enumerate(["#6b4a4a", "#3e5a7b", "#5b6b4a", "#8a6a3a", "#4a4a7b", "#6b4b7a", "#8a7a6a", "#3e6a6a", "#7a3a3a"]):
    mat(f"book_{i}", c, 0.7); BOOK_KEYS.append(f"book_{i}")
for k, c in px.PIP_PALETTE.items():
    mat(f"pip_{k}", c, 0.5)
for k, c in px.ROBOT_PALETTE.items():
    mat(f"robot_{k}", c, 0.45, metal=0.2 if k in "BbG" else 0.0)

# dark glossy desk: wave grain into the Principled base colour + clear coat for reflections (all baked)
wood = mat("wood_dark", "#2e1c12", 0.42, coat=0.6)
nt = wood.node_tree
wave = nt.nodes.new("ShaderNodeTexWave"); wave.bands_direction = 'X'
wave.inputs["Scale"].default_value = 2.5; wave.inputs["Distortion"].default_value = 6.0
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = lin("#1c100a"); ramp.color_ramp.elements[1].color = lin("#3e2416")
nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], _bsdf(wood).inputs["Base Color"])

for k in ("poster_moth_rider", "poster_castle_byte", "poster_neon_drift", "poster_star_puff", "poster_pixel_pirates"):
    tex_mat(k, IMG[k], 0.75)
tex_mat("cart_label", IMG["cart_label"], 0.5)

mat("emit_lamp_bulb", "#ffb060", 0.4, emit="#ffa040", strength=40)
mat("emit_sign_neon", "#40d8ff", 0.3, emit="#40d8ff", strength=16)
mat("emit_sign_neon_pink", "#ff40c0", 0.3, emit="#ff40c0", strength=12)
mat("emit_glow_cube", "#ffb000", 0.4, emit="#ffa000", strength=2.2)
mat("emit_cloud", "#ffffff", 0.6, emit="#eef6ff", strength=1.4)
mat("emit_cloud_shade", "#b8d8ff", 0.6, emit="#a8ccff", strength=1.0)
tex_mat("emit_window_city", IMG["window_city"], 0.9, strength=6)
tex_mat("emit_clock_digits", IMG["clock_face"], 0.3, strength=7)
tex_mat("emit_handheld_screen", IMG["handheld_screen"], 0.3, strength=3)
tex_mat("emit_crt_screen", IMG["crt_frame"], 0.15, strength=2.6)

# =============================================================== mesh builder
def mtx(c=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    r = rot if isinstance(rot, Matrix) else Euler(rot).to_matrix()
    return Matrix.Translation(Vector(c)) @ r.to_4x4() @ Matrix.Diagonal((*scale, 1.0))

def _faces(verts):
    return {f for v in verts for f in v.link_faces}

VOX = {
    (1, 0, 0): [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)],
    (-1, 0, 0): [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)],
    (0, 1, 0): [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)],
    (0, -1, 0): [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)],
    (0, 0, 1): [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
    (0, 0, -1): [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)],
}


class Prop:
    def __init__(self, name, coll="Static_Baked", bevel=0.0, smooth=None, xform=None):
        self.name, self.coll, self.bevel, self.smooth = name, coll, bevel, smooth
        self.X = xform or Matrix.Identity(4)
        self.bm = bmesh.new()
        self.bm.loops.layers.uv.verify()
        self.mats, self.weld = [], False

    def mi(self, key):
        m = M[key]
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _tag(self, verts, key):
        i = self.mi(key)
        for f in _faces(verts):
            f.material_index = i
        return verts

    def box(self, c, size, key, rot=(0, 0, 0), X=None):
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=(X or self.X) @ mtx(c, rot, size), calc_uvs=True)
        return self._tag(r['verts'], key)

    def cyl(self, c, r, h, key, rot=(0, 0, 0), r2=None, seg=24, caps=True, X=None):
        res = bmesh.ops.create_cone(self.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r,
                                    radius2=r if r2 is None else r2, depth=h,
                                    matrix=(X or self.X) @ mtx(c, rot), calc_uvs=True)
        return self._tag(res['verts'], key)

    def cyl_between(self, p1, p2, r, key, seg=16):
        p1, p2 = Vector(p1), Vector(p2)
        d = p2 - p1
        q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
        return self.cyl((p1 + p2) / 2, r, d.length, key, rot=q, seg=seg)

    def sphere(self, c, r, key, u=16, v=8):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=u, v_segments=v, radius=r,
                                        matrix=self.X @ mtx(c), calc_uvs=True)
        return self._tag(res['verts'], key)

    def quad(self, c, w, h, key, rot=(R(90), 0, 0), segs=(1, 1), X=None):
        res = bmesh.ops.create_grid(self.bm, x_segments=segs[0], y_segments=segs[1], size=0.5,
                                    matrix=(X or self.X) @ mtx(c, rot, (w, h, 1)), calc_uvs=True)
        return self._tag(res['verts'], key)

    def torus_arc(self, c, R_, r, a0, a1, key, segs=24, rings=10):
        W = self.X @ mtx(c)
        grid = []
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * i / segs
            grid.append([self.bm.verts.new(W @ Vector(((R_ + r * math.cos(b)) * math.cos(a), r * math.sin(b),
                                                        (R_ + r * math.cos(b)) * math.sin(a))))
                         for b in (2 * math.pi * j / rings for j in range(rings))])
        idx = self.mi(key)
        for i in range(segs):
            for j in range(rings):
                self.bm.faces.new((grid[i][j], grid[i][(j + 1) % rings], grid[i + 1][(j + 1) % rings],
                                   grid[i + 1][j])).material_index = idx

    def voxels(self, occ, v, origin=(0, 0, 0), rot=(0, 0, 0)):
        W = self.X @ mtx(origin, rot)
        for (i, j, k), key in occ.items():
            idx = self.mi(key)
            for d, corners in VOX.items():
                if (i + d[0], j + d[1], k + d[2]) in occ:
                    continue
                f = self.bm.faces.new([self.bm.verts.new(W @ Vector(((i + a) * v, (j + b) * v, (k + c) * v)))
                                       for (a, b, c) in corners])
                f.material_index = idx
        self.weld = True

    def pixel_symbol(self, rows, X_face, px_size, depth, key):
        n, h = len(rows[0]), len(rows)
        for r, row in enumerate(rows):
            for c, ch in enumerate(row):
                if ch == '#':
                    self.box(((c - (n - 1) / 2) * px_size, -depth / 2, ((h - 1) / 2 - r) * px_size),
                             (px_size, depth, px_size), key, X=X_face)

    def finish(self):
        if self.weld:
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-6)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me)
        COLL[self.coll].objects.link(ob)
        if self.bevel > 0:
            add_bevel(ob, self.bevel)
            apply_modifiers(ob)
        if self.smooth:
            smooth_by_angle(ob.data, self.smooth)
        return ob


def sprite_voxels(rows, palette_prefix, depth, front_only=('K',), fill='C'):
    """Extrude a pixel sprite into voxels; front-only colours (eyes) only on the front layer."""
    occ = {}
    for r, row in enumerate(rows):
        for col, ch in enumerate(row):
            if ch == '.':
                continue
            for j in range(depth):
                k = ch if (ch not in front_only or j == 0) else fill
                occ[(col - len(row) // 2, j - depth // 2, len(rows) - 1 - r)] = f"{palette_prefix}{k}"
    return occ


def add_bevel(ob, width, segments=2, angle=35):
    mod = ob.modifiers.new("Bevel", 'BEVEL')
    mod.width, mod.segments, mod.limit_method, mod.angle_limit = width, segments, 'ANGLE', R(angle)
    mod.use_clamp_overlap = True


def apply_modifiers(ob):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    new = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    ob.modifiers.clear(); ob.data = new
    if old.users == 0:
        bpy.data.meshes.remove(old)
    new.name = ob.name


def smooth_by_angle(me, angle):
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if hasattr(me, "set_sharp_from_angle"):
        me.set_sharp_from_angle(angle=R(angle))


def curve_to_mesh(ob, coll, smooth=50):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    me.transform(ob.matrix_world)
    name, data = ob.name, ob.data
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(data)
    me.name = name
    new = bpy.data.objects.new(name, me)
    COLL[coll].objects.link(new)
    smooth_by_angle(me, smooth)
    return new


def cable(name, pts, r=0.004):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = '3D', r, 1, 6, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new(name, cu)
    COLL["Static_Baked"].objects.link(ob)
    cu.materials.append(M["cable"])
    return curve_to_mesh(ob, "Static_Baked")


V = Vector
D = lambda x, y, z=0.0: V((x, y, DESK_Z + z))  # noqa: E731  point relative to the desk top

# =============================================================== ROOM
p = Prop("room_wall"); p.quad((0, WALL_Y, 1.35), 3.2, 1.8, "wall"); p.finish()
p = Prop("desk", bevel=0.006)
p.box(D(0, 0.30, -0.02), (1.9, 1.0, 0.04), "wood_dark")
p.box(D(0, -0.19, -0.075), (1.9, 0.02, 0.07), "wood_dark")
p.finish()

# window top-right with blinds; city plane is emissive
p = Prop("window_frame", bevel=0.003)
for c, s in [((0.90, WALL_Y - 0.015, 1.97), (0.66, 0.03, 0.035)), ((0.90, WALL_Y - 0.015, 1.52), (0.66, 0.03, 0.035)),
             ((0.585, WALL_Y - 0.015, 1.745), (0.035, 0.03, 0.47)), ((0.90, WALL_Y - 0.03, 1.50), (0.70, 0.06, 0.02)),
             ((0.90, WALL_Y - 0.012, 1.745), (0.012, 0.02, 0.42))]:
    p.box(c, s, "black")
p.finish()
p = Prop("window_blinds")
for i in range(7):
    p.box((0.90, WALL_Y - 0.04, 1.56 + i * 0.062), (0.62, 0.02, 0.0025), "grey", rot=(R(-72), 0, 0))
p.finish()
p = Prop("window_city", coll="Emissive"); p.quad((0.90, WALL_Y + 0.04, 1.745), 0.66, 0.46, "emit_window_city"); p.finish()


def poster(name, key, c, w, tilt=0.0):
    h = w * 132 / 96
    p = Prop(name)
    X = mtx(c, (0, R(tilt), 0))
    p.quad((0, 0, 0), w, h, key, X=X)
    for sx in (-1, 1):
        p.box((sx * (w / 2 - 0.015), -0.002, h / 2 - 0.008), (0.035, 0.002, 0.012), "tape", rot=(0, R(sx * 35), 0), X=X)
    p.finish()

poster("poster_star_puff", "poster_star_puff", (-0.86, WALL_Y - 0.004, 1.34), 0.22, 2)
poster("poster_moth_rider", "poster_moth_rider", (-0.48, WALL_Y - 0.004, 1.40), 0.27, -1.5)
poster("poster_castle_byte", "poster_castle_byte", (-0.16, WALL_Y - 0.004, 1.50), 0.24, 1)
poster("poster_neon_drift", "poster_neon_drift", (0.34, WALL_Y - 0.004, 1.47), 0.20, -2)
poster("poster_pixel_pirates", "poster_pixel_pirates", (0.36, WALL_Y - 0.004, 1.19), 0.16, 1.5)

# =============================================================== SHELVES + BOOKS
def shelf(name, x0, x1, height, levels):
    p = Prop(name, bevel=0.003)
    w, cx = x1 - x0, (x0 + x1) / 2
    for z in levels:
        p.box(D(cx, 0.63, z + 0.01), (w, 0.28, 0.02), "shelf")
    for x in (x0, x1):
        p.box(D(x, 0.63, height / 2), (0.02, 0.28, height), "shelf")
    p.box(D(cx, 0.765, height / 2), (w, 0.01, height), "dark")
    p.finish()

shelf("shelf_left", -0.92, -0.42, 0.27, (0.0, 0.26))
shelf("shelf_right", 0.44, 0.94, 0.56, (0.0, 0.27, 0.54))

bp = Prop("book_template", bevel=0.0025)
bp.box((0, 0, 0.11), (0.03, 0.17, 0.22), BOOK_KEYS[0])
for z in (0.03, 0.19):
    bp.box((0, -0.0855, z), (0.031, 0.002, 0.008), "book_band")
tmpl = bp.finish()
COLL["Static_Baked"].objects.unlink(tmpl)
BOOK_ME = tmpl.data
bpy.data.objects.remove(tmpl)


def add_book(name, loc, sx, sz, rot, key):
    me = BOOK_ME.copy(); me.name = name
    me.materials[0] = M[key]
    me.transform(mtx(loc, rot, (sx, rng.uniform(0.9, 1.0), sz)))
    COLL["Static_Baked"].objects.link(bpy.data.objects.new(name, me))


def fill_books(prefix, x0, x1, z0, y=0.64, scale=1.0, lean=True):
    x, i = x0, 0
    while True:
        sx, sz = rng.uniform(0.7, 1.5), rng.uniform(0.78, 1.0) * scale
        w = 0.03 * sx
        if x + w > x1 - (0.05 if lean else 0.0):
            break
        add_book(f"{prefix}_{i:02d}", (x + w / 2, y, z0), sx, sz, (0, 0, R(rng.uniform(-2, 2))), rng.choice(BOOK_KEYS))
        x += w + rng.uniform(0, 0.004); i += 1
    if lean:
        add_book(f"{prefix}_{i:02d}", (x + 0.03, y, z0 + 0.004), 1.0, 0.85 * scale, (0, R(18), 0), rng.choice(BOOK_KEYS))

fill_books("book_left", -0.905, -0.435, DESK_Z + 0.02, scale=1.05)
fill_books("book_right_a", 0.455, 0.925, DESK_Z + 0.02, scale=1.05)
fill_books("book_right_b", 0.455, 0.80, DESK_Z + 0.29, scale=1.05)
zb = DESK_Z + 0.29
for i, (h, key) in enumerate([(0.035, BOOK_KEYS[1]), (0.025, BOOK_KEYS[5]), (0.03, BOOK_KEYS[2])]):
    add_book(f"book_stack_{i}", (0.925, 0.63, zb + h / 2), h / 0.03, 0.55, (0, R(-90), R(rng.uniform(-4, 4))), key)
    zb += h

# =============================================================== PC + CRT + VCR (hero)
PC_TOP = DESK_Z + 0.15
p = Prop("pc_case", bevel=0.005, smooth=35)
p.box(D(0, 0.42, 0.075), (0.54, 0.44, 0.15), "beige")
for z in (0.105, 0.055):
    p.box(D(0.13, 0.198, z), (0.18, 0.006, 0.036), "beige_dk")
    p.box(D(0.13, 0.194, z), (0.13, 0.004, 0.006), "black")
    p.box(D(0.195, 0.194, z - 0.011), (0.012, 0.004, 0.006), "grey")
p.box(D(-0.19, 0.196, 0.085), (0.032, 0.01, 0.032), "beige_dk")
p.box(D(-0.135, 0.197, 0.10), (0.008, 0.004, 0.004), "led_green")
p.box(D(-0.12, 0.197, 0.10), (0.008, 0.004, 0.004), "led_amber")
for i in range(7):
    p.box(D(-0.08 + i * 0.012, 0.198, 0.045), (0.005, 0.004, 0.05), "dark")
p.finish()

p = Prop("crt_stand", bevel=0.003, smooth=40)
p.cyl(V((0, 0.44, PC_TOP + 0.008)), 0.14, 0.016, "beige_dk", seg=32)
p.finish()

CRT_W, CRT_H = 0.47, 0.41
CRT_ZC = PC_TOP + 0.016 + CRT_H / 2
FRONT_Y = 0.24
p = Prop("crt_body", bevel=0.007, smooth=35)
vs = p.box((0, FRONT_Y + 0.07, CRT_ZC), (CRT_W, 0.14, CRT_H), "beige")
p.bm.normal_update()
front = [f for f in _faces(vs) if f.normal.y < -0.9][0]
bmesh.ops.inset_region(p.bm, faces=[front], thickness=0.034, depth=0.0)
for v in front.verts:
    v.co.z += 0.015
bmesh.ops.inset_region(p.bm, faces=[front], thickness=0.013, depth=-0.024)
front.material_index = p.mi("crt_inner")
b = p.bm
fw, fh, bw, bh, y0, y1 = CRT_W - 0.04, CRT_H - 0.06, 0.28, 0.24, FRONT_Y + 0.14, 0.70
zc = CRT_ZC - 0.01
corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
fv = [b.verts.new((sx * fw / 2, y0, zc + sz * fh / 2)) for sx, sz in corners]
bv = [b.verts.new((sx * bw / 2, y1, zc + sz * bh / 2 + 0.03)) for sx, sz in corners]
idx = p.mi("beige_dk")
for i in range(4):
    j = (i + 1) % 4
    b.faces.new((fv[i], bv[i], bv[j], fv[j])).material_index = idx
b.faces.new(list(reversed(bv))).material_index = idx
chin = CRT_ZC - CRT_H / 2 + 0.024
p.box((0.18, FRONT_Y - 0.002, chin), (0.03, 0.006, 0.014), "beige_dk")
p.box((0.14, FRONT_Y - 0.002, chin), (0.007, 0.004, 0.004), "led_green")
p.box((-0.16, FRONT_Y - 0.002, chin), (0.07, 0.003, 0.012), "grey")
for i in range(6):  # side vents
    p.box((CRT_W / 2 + 0.001, FRONT_Y + 0.09, CRT_ZC + 0.12 - i * 0.02), (0.004, 0.06, 0.006), "beige_dk")
p.finish()

SCR_W, SCR_H = 0.345, 0.302  # 256:224
SCR_C = V((0, FRONT_Y + 0.020, CRT_ZC + 0.015))
p = Prop("crt_screen", coll="Screen", smooth=60)
vs = p.quad(SCR_C, SCR_W, SCR_H, "emit_crt_screen", segs=(16, 14))
for v in vs:
    nx = (v.co.x - SCR_C.x) / (SCR_W / 2); nz = (v.co.z - SCR_C.z) / (SCR_H / 2)
    v.co.y -= 0.012 * (1 - 0.5 * (nx * nx + nz * nz))
p.finish()

VCR_Z = CRT_Z0 = PC_TOP + 0.016 + CRT_H
p = Prop("vcr", bevel=0.004, smooth=35)
p.box((0, 0.43, VCR_Z + 0.035), (0.40, 0.27, 0.07), "grey")
p.box((-0.05, 0.294, VCR_Z + 0.042), (0.17, 0.004, 0.018), "black")
p.box((0.11, 0.294, VCR_Z + 0.04), (0.07, 0.004, 0.02), "crt_inner")
for i in range(4):
    p.box((0.07 + i * 0.022, 0.294, VCR_Z + 0.016), (0.016, 0.006, 0.008), "dark")
p.finish()

# =============================================================== CONSOLE + CONTROLLERS + DISKS
CON = D(0.02, 0.03)
p = Prop("console", bevel=0.006, smooth=35)
p.box(CON + V((0, 0, 0.03)), (0.30, 0.20, 0.06), "beige")
p.box(CON + V((0, 0.02, 0.0625)), (0.22, 0.11, 0.006), "dark")
p.box(CON + V((0, 0.04, 0.066)), (0.14, 0.025, 0.004), "black")
p.box(CON + V((0, -0.1015, 0.035)), (0.30, 0.004, 0.008), "accent")
for x in (-0.08, 0.08):
    p.box(CON + V((x, -0.102, 0.016)), (0.03, 0.006, 0.014), "black")
p.box(CON + V((-0.09, -0.03, 0.067)), (0.03, 0.014, 0.008), "accent")
p.box(CON + V((0.09, -0.03, 0.067)), (0.03, 0.014, 0.008), "grey")
p.finish()
p = Prop("console_cartridge", bevel=0.003)
p.box(CON + V((0, 0.04, 0.105)), (0.12, 0.018, 0.08), "handheld")
for i in range(5):
    p.box(CON + V((-0.04 + i * 0.02, 0.04, 0.146)), (0.008, 0.019, 0.002), "symbol")
p.quad(CON + V((0, 0.0305, 0.108)), 0.09, 0.0525, "cart_label")
p.finish()


def controller(name, c, yaw, body):
    X = mtx(c, (0, 0, R(yaw)))
    p = Prop(name, bevel=0.004, smooth=40, xform=X)
    p.box((0, 0, 0.012), (0.09, 0.065, 0.024), body)
    for sx in (-1, 1):
        p.cyl((sx * 0.045, 0, 0.012), 0.0325, 0.024, body, seg=24)
        p.box((sx * 0.045, 0.028, 0.02), (0.04, 0.012, 0.012), "dark")
    p.box((-0.045, 0, 0.0265), (0.03, 0.009, 0.005), "black")
    p.box((-0.045, 0, 0.0265), (0.009, 0.03, 0.005), "black")
    for dx, dy, k in [(0, 0.012, "btn_mag"), (0.012, 0, "btn_cyan"), (0, -0.012, "btn_yel"), (-0.012, 0, "btn_lime")]:
        p.cyl((0.045 + dx, dy, 0.0265), 0.0055, 0.006, k, seg=12)
    for sx in (-1, 1):
        p.box((sx * 0.009, -0.004, 0.0245), (0.012, 0.004, 0.003), "dark", rot=(0, 0, R(30)))
    p.finish()
    return X

XL = controller("controller_left", D(-0.20, -0.10), 12, "grey")
XR = controller("controller_right", D(0.27, -0.08), -15, "beige")
PORT_L, PORT_R = CON + V((-0.08, -0.106, 0.016)), CON + V((0.08, -0.106, 0.016))
cable("cable_controller_left", [XL @ V((0, 0.035, 0.012)), XL @ V((0.02, 0.07, 0.004)), D(-0.15, -0.03, 0.004),
                                D(-0.12, -0.11, 0.004), D(-0.06, -0.12, 0.004), PORT_L])
cable("cable_controller_right", [XR @ V((0, 0.035, 0.012)), XR @ V((-0.03, 0.07, 0.004)), D(0.22, -0.02, 0.004),
                                 D(0.19, -0.11, 0.004), D(0.13, -0.12, 0.004), PORT_R])
cable("cable_crt", [D(0.20, 0.62, 0.17), D(0.30, 0.66, 0.08), D(0.33, 0.70, 0.004), D(0.42, 0.74, 0.004)])
cable("cable_pc", [D(-0.24, 0.60, 0.04), D(-0.32, 0.66, 0.004), D(-0.38, 0.74, 0.004)])

for i, (c, yaw, key) in enumerate([(D(-0.40, -0.12, 0.0025), 12, "floppy_a"), (D(-0.39, -0.125, 0.0055), -6, "floppy_b")]):
    X = mtx(c, (0, 0, R(yaw)))
    p = Prop(f"floppy_{i}", bevel=0.0008, xform=X)
    p.box((0, 0, 0), (0.09, 0.093, 0.003), key)
    p.box((0, 0.012, 0.0016), (0.07, 0.05, 0.0004), "paper")
    p.box((0, -0.035, 0.0016), (0.04, 0.022, 0.0005), "metal")
    p.finish()
p = Prop("paper_sheet"); p.quad(D(-0.40, -0.10, 0.0008), 0.21, 0.29, "paper", rot=(0, 0, R(-78))); p.finish()

# =============================================================== DESK LAMP (left, warm key)
LB = D(-0.66, 0.30)
E = D(-0.72, 0.36, 0.38)
H = D(-0.53, 0.30, 0.52)
AIM = D(-0.20, 0.06)
DIR = (AIM - H).normalized()
QD = V((0, 0, 1)).rotation_difference(DIR).to_matrix()
p = Prop("lamp_body", bevel=0.003, smooth=40)
p.cyl(LB + V((0, 0, 0.0125)), 0.08, 0.025, "black", seg=32)
p.cyl_between(LB + V((0, 0, 0.02)), E, 0.009, "black")
p.cyl_between(E, H, 0.008, "black")
p.sphere(LB + V((0, 0, 0.03)), 0.016, "dark")
p.sphere(E, 0.016, "dark")
p.cyl_between(H - DIR * 0.035, H + DIR * 0.005, 0.038, "black", seg=24)
p.finish()
p = Prop("lamp_shade", smooth=50)
p.cyl(H + DIR * 0.07, 0.036, 0.13, "black", rot=QD, r2=0.09, seg=32, caps=False)
ob = p.finish()
sol = ob.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness, sol.offset = 0.003, 1.0
add_bevel(ob, 0.001)
apply_modifiers(ob); smooth_by_angle(ob.data, 50)
p = Prop("lamp_bulb", coll="Emissive", smooth=80)
p.sphere(H + DIR * 0.08, 0.03, "emit_lamp_bulb", u=20, v=10)
p.finish()
cable("cable_lamp", [LB + V((0, 0.08, 0.004)), LB + V((0.05, 0.2, 0.004)), D(-0.50, 0.46, 0.004)])

# =============================================================== LEFT: clock + robot on shelf, big bolt cube, Pip
SHELF_TOP = 0.28
CLK = D(-0.78, 0.62, SHELF_TOP + 0.04)
p = Prop("clock_body", bevel=0.006, smooth=40)
p.box(CLK, (0.18, 0.06, 0.07), "black")
p.box(CLK + V((0, -0.031, 0)), (0.16, 0.004, 0.056), "crt_inner")
p.finish()
p = Prop("clock_digits", coll="Emissive"); p.quad(CLK + V((0, -0.0335, 0)), 0.152, 0.043, "emit_clock_digits"); p.finish()

p = Prop("robot_bit")
p.voxels(sprite_voxels(px.ROBOT, "robot_", 4, front_only=('K',), fill='C'), 0.011,
         origin=D(-0.56, 0.60, SHELF_TOP + 0.002), rot=(0, 0, R(-20)))
p.finish()

GC = D(-0.60, 0.13, 0.09)
p = Prop("glow_cube_big", bevel=0.008, smooth=35)
p.box(GC, (0.18, 0.18, 0.18), "cube_orange")
for sx in (-1, 1):
    for sz in (-1, 1):
        p.box(GC + V((sx * 0.07, -0.091, sz * 0.07)), (0.012, 0.004, 0.012), "rivet")
        p.box(GC + V((0.091, sx * 0.07, sz * 0.07)), (0.004, 0.012, 0.012), "rivet")
p.pixel_symbol(px.BOLT, mtx(GC + V((0, -0.09, 0))), 0.016, 0.006, "symbol")
p.pixel_symbol(px.BOLT, mtx(GC + V((0.09, 0, 0)), (0, 0, R(90))), 0.016, 0.006, "symbol")
p.finish()

# Pip mid-jump on a two-block stone stack beside the monitor
p = Prop("mascot_pedestal", bevel=0.003)
for i, z in enumerate((0.04, 0.12)):
    c = D(-0.36, 0.32, z)
    p.box(c, (0.08, 0.08, 0.08), "stone")
    p.box(c + V((0, -0.0405, 0)), (0.08, 0.002, 0.004), "dark")
    p.box(c + V((0.01 if i else -0.01, -0.0405, 0.02)), (0.004, 0.002, 0.036), "dark")
p.finish()
p = Prop("mascot_pip")
p.voxels(sprite_voxels(px.PIP_JUMP, "pip_", 4), 0.0105, origin=D(-0.34, 0.32, 0.20), rot=(0, 0, R(16)))
p.finish()

# =============================================================== FLOATING: glow cubes + pixel clouds (emissive)
def small_cube(name, c, size, rot):
    X = mtx(c, rot)
    p = Prop(name, coll="Emissive", bevel=size * 0.06, xform=X)
    p.box((0, 0, 0), (size, size, size), "emit_glow_cube")
    p.pixel_symbol(px.BOLT, X @ mtx((0, -size / 2, 0)), size / 11, size * 0.05, "symbol")
    p.finish()

small_cube("glow_cube_small_a", D(0.31, 0.22, 0.30), 0.065, (R(12), R(18), R(24)))
small_cube("glow_cube_small_b", D(0.42, 0.34, 0.50), 0.055, (R(-8), R(22), R(-18)))
small_cube("glow_cube_small_c", D(-0.24, 0.30, 0.50), 0.05, (R(6), R(-14), R(10)))


def cloud(name, c, flip=False):
    occ = {}
    rows = [r[::-1] for r in px.CLOUD] if flip else px.CLOUD
    for r, row in enumerate(rows):
        for col, ch in enumerate(row):
            if ch == '.':
                continue
            for j in range(3):
                occ[(col - len(row) // 2, j - 1, len(rows) - 1 - r)] = "emit_cloud" if ch == 'W' else "emit_cloud_shade"
    p = Prop(name, coll="Emissive")
    p.voxels(occ, 0.014, origin=c)
    p.finish()

cloud("pixel_cloud_a", D(-0.33, 0.42, 0.60))
cloud("pixel_cloud_b", D(0.36, 0.44, 0.50), flip=True)

# =============================================================== RIGHT: neon, cup, plant, handheld
SGN = V((0.70, WALL_Y - 0.03, 1.445))
p = Prop("sign_backplate", bevel=0.002)
p.box(SGN + V((0, 0.008, 0)), (0.50, 0.008, 0.13), "dark")
for sx in (-1, 1):
    for sz in (-1, 1):
        p.cyl(SGN + V((sx * 0.23, 0.016, sz * 0.05)), 0.005, 0.02, "metal", rot=(R(90), 0, 0), seg=10)
p.finish()
txt = bpy.data.curves.new("sign_neon", type='FONT')
txt.body = "HACKATHON"; txt.size = 0.07; txt.align_x = 'CENTER'; txt.align_y = 'CENTER'
txt.extrude = 0.001; txt.bevel_depth = 0.0025; txt.bevel_resolution = 1; txt.resolution_u = 3
txt.materials.append(M["emit_sign_neon"])
o = bpy.data.objects.new("sign_neon", txt)
o.matrix_world = mtx(SGN + V((0, -0.004, 0)), (R(90), 0, 0))
COLL["Emissive"].objects.link(o)
curve_to_mesh(o, "Emissive")
cu = bpy.data.curves.new("sign_neon_frame", 'CURVE')
cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = '3D', 0.0025, 1, 4
sp = cu.splines.new('BEZIER'); w2, h2, ch = 0.235, 0.058, 0.02
pts = [(-w2 + ch, h2), (w2 - ch, h2), (w2, h2 - ch), (w2, -h2 + ch), (w2 - ch, -h2), (-w2 + ch, -h2), (-w2, -h2 + ch), (-w2, h2 - ch)]
sp.bezier_points.add(len(pts) - 1)
for bp_, (x, z) in zip(sp.bezier_points, pts):
    bp_.co = SGN + V((x, -0.004, z)); bp_.handle_left_type = bp_.handle_right_type = 'AUTO'
sp.use_cyclic_u = True
cu.materials.append(M["emit_sign_neon_pink"])
o = bpy.data.objects.new("sign_neon_frame", cu); COLL["Emissive"].objects.link(o)
curve_to_mesh(o, "Emissive")

XH = mtx(D(0.66, 0.04, 0.005), (R(-12), 0, R(-8)))
p = Prop("handheld_body", bevel=0.007, smooth=35, xform=XH)
p.box((0, 0, 0.07), (0.085, 0.022, 0.14), "handheld")
p.box((0, -0.0115, 0.098), (0.068, 0.002, 0.06), "dark")
p.box((-0.022, -0.012, 0.04), (0.024, 0.004, 0.008), "black")
p.box((-0.022, -0.012, 0.04), (0.008, 0.004, 0.024), "black")
for dx, dz in [(0.016, 0.036), (0.028, 0.046)]:
    p.cyl((dx, -0.012, dz), 0.0055, 0.004, "btn_mag", rot=(R(90), 0, 0), seg=12)
for i in range(3):
    p.box((0.018 + i * 0.007, -0.0115, 0.012), (0.002, 0.002, 0.014), "dark", rot=(0, R(30), 0))
p.finish()
p = Prop("handheld_screen", coll="Emissive", xform=XH); p.quad((0, -0.0127, 0.1), 0.052, 0.0433, "emit_handheld_screen"); p.finish()

CUP = D(0.48, 0.06)
p = Prop("coffee_cup", smooth=40)
p.cyl(CUP + V((0, 0, 0.065)), 0.040, 0.13, "cup", r2=0.048, seg=32)
p.cyl(CUP + V((0, 0, 0.07)), 0.0445, 0.045, "sleeve", r2=0.0472, seg=32)
p.cyl(CUP + V((0, 0, 0.136)), 0.0505, 0.012, "lid", seg=32)
p.cyl(CUP + V((0, 0, 0.146)), 0.046, 0.008, "lid", r2=0.04, seg=32)
p.finish()

POT = D(0.30, 0.12)
p = Prop("plant_pot", smooth=40, bevel=0.002)
p.cyl(POT + V((0, 0, 0.035)), 0.03, 0.07, "pot", r2=0.037, seg=24)
p.cyl(POT + V((0, 0, 0.074)), 0.041, 0.014, "pot", seg=24)
p.cyl(POT + V((0, 0, 0.078)), 0.035, 0.008, "soil", seg=24)
p.finish()
occ = {(i, j, k): ("cactus" if (i + j + k) % 3 else "cactus_dk") for k in range(8) for i in (-1, 0, 1) for j in (-1, 0, 1)}
for v in [(-2, 0, 3), (-3, 0, 3), (-3, 0, 4), (-3, 0, 5), (2, 0, 4), (3, 0, 4), (3, 0, 5), (3, 0, 6)]:
    occ[v] = "cactus"
for v in [(0, 0, 8), (1, 0, 8), (-1, 0, 8), (0, 1, 8), (0, -1, 8)]:
    occ[v] = "flower"
occ[(0, 0, 9)] = "flower_c"
p = Prop("plant_cactus"); p.voxels(occ, 0.012, origin=POT + V((-0.006, -0.006, 0.08)), rot=(0, 0, R(20))); p.finish()

# =============================================================== LEFT FRONT: headphones
XHP = mtx(D(-0.50, -0.01), (0, 0, R(28)))
p = Prop("headphones", smooth=40, xform=XHP)
p.torus_arc((0, 0, 0.05), 0.095, 0.011, 0, math.pi, "black")
for sx in (-1, 1):
    p.cyl((sx * 0.095, 0, 0.05), 0.048, 0.034, "black", rot=(0, R(90), 0), seg=28)
    p.cyl((sx * 0.072, 0, 0.05), 0.042, 0.014, "pad", rot=(0, R(90), 0), seg=28)
    p.cyl((sx * 0.113, 0, 0.05), 0.026, 0.004, "metal", rot=(0, R(90), 0), seg=20)
p.finish()
cable("cable_headphones", [XHP @ V((-0.11, 0, 0.02)), XHP @ V((-0.16, 0.08, 0.004)), D(-0.40, 0.16, 0.004),
                           D(-0.30, 0.19, 0.004), D(-0.25, 0.20, 0.004)])

# =============================================================== LIGHTS
def light(name, kind, loc, aim, energy, color, **kw):
    ld = bpy.data.lights.new(name, kind)
    ld.energy, ld.color = energy, color
    for k, v in kw.items():
        setattr(ld, k, v)
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = (V(aim) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
    COLL["Lights"].objects.link(ob)

K2700 = (1.0, 0.47, 0.17)  # ~2700 K, linear, normalised
light("light_key_lamp", 'SPOT', H + DIR * 0.06, H + DIR, 120, K2700, spot_size=R(105), spot_blend=0.55,
      shadow_soft_size=0.03)
light("light_key_lamp_glow", 'POINT', H + DIR * 0.10, AIM, 6, K2700, shadow_soft_size=0.04)
light("light_fill_window", 'AREA', (1.10, 0.30, 1.75), (0.0, 0.25, 0.95), 45, (0.32, 0.36, 1.0), size=0.9)
light("light_rim_left", 'AREA', (-0.95, 0.10, 1.65), (-0.2, 0.6, 1.0), 22, (0.55, 0.30, 1.0), size=0.7)
light("light_screen_glow", 'AREA', (SCR_C.x, SCR_C.y - 0.04, SCR_C.z), (0, -1.0, DESK_Z), 14, (0.65, 0.82, 1.0),
      size=0.3)

world = bpy.data.worlds.new("World"); scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = lin("#1a1030")
bg.inputs["Strength"].default_value = 0.22

# =============================================================== CAMERA
CAM_TARGET = V((0.0, 0.36, 1.08))
cam_d = bpy.data.cameras.new("camera_main")
cam_d.lens, cam_d.sensor_fit, cam_d.sensor_width = 40, 'HORIZONTAL', 36
cam_d.clip_start, cam_d.clip_end = 0.05, 20
cam = bpy.data.objects.new("camera_main", cam_d)
cam.location = V((0.0, -1.62, 1.0))
cam.rotation_euler = (CAM_TARGET - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam["target"] = list(CAM_TARGET)
COLL["Camera"].objects.link(cam)
scene.camera = cam

# =============================================================== stats + checks
dg = bpy.context.evaluated_depsgraph_get(); dg.update()
stats = {}
for cname, c in COLL.items():
    n = 0
    for ob in c.objects:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            n += len(ob.data.loop_triangles)
            assert ob.matrix_world == Matrix.Identity(4), ob.name
    stats[cname] = n
print("SCENE_TRIS", stats, "TOTAL", sum(stats.values()))

# =============================================================== Cycles preview (+ compositor bloom, preview only)
r = scene.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y = 1600, 900
cy = scene.cycles
cy.samples, cy.use_denoising, cy.use_adaptive_sampling = SAMPLES, True, True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    cy.device = 'GPU'
except Exception as e:  # noqa
    print("GPU setup failed:", e)
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'Medium High Contrast'
scene.view_settings.exposure = -0.2

tree = bpy.data.node_groups.new("preview_bloom", 'CompositorNodeTree')
tree.interface.new_socket(name="Image", in_out='OUTPUT', socket_type='NodeSocketColor')
rl = tree.nodes.new('CompositorNodeRLayers')
gl = tree.nodes.new('CompositorNodeGlare')
gl.inputs['Type'].default_value = 'Bloom'
gl.inputs['Threshold'].default_value = 1.0
gl.inputs['Strength'].default_value = 0.6
gl.inputs['Size'].default_value = 0.7
out = tree.nodes.new('NodeGroupOutput')
tree.links.new(rl.outputs['Image'], gl.inputs['Image'])
tree.links.new(gl.outputs['Image'], out.inputs[0])
scene.compositing_node_group = tree
r.use_compositing = True
r.filepath = os.path.join(REN_DIR, PREVIEW_NAME + ".png")
bpy.ops.render.render(write_still=True)
# the bake must not inherit preview-only compositing
scene.compositing_node_group = None
r.use_compositing = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "retro_desk.blend"))
print("SCENE_DONE", r.filepath)
