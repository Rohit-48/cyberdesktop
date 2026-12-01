"""Phase 1.6-1.7 - join, unwrap, bake, verify, export.

Run headless (after build_scene.py has produced retro_desk.blend):
  blender -b --factory-startup -P bake_export.py -- [samples] [size]

Outputs (retro-desk/blender/export/):
  baked_room.jpg, baked_computer.jpg, baked_props.jpg   (sRGB, AgX look applied)
  room.glb      (geometry + UVs + material names, no images, no lights/cameras)
  camera.json   (Y-up position / quaternion / target / FOV)
  window_city.png, handheld_screen.png   (small textures for emissive meshes)
  ../renders/03_baked_check.png         (camera view rendered unlit from bakes only)
"""
import sys, os, math, json, shutil
import bpy, bmesh
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(argv[0]) if argv else 512
SIZE = int(argv[1]) if len(argv) > 1 else 2048
EXP = os.path.join(HERE, "export"); os.makedirs(EXP, exist_ok=True)
REN = os.path.join(HERE, "renders")

bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "retro_desk.blend"))
scene = bpy.context.scene
vl = bpy.context.view_layer
static = bpy.data.collections["Static_Baked"]
report = {}

# ----------------------------------------------------------------- groups
COMPUTER = {"pc_case", "crt_body", "crt_stand", "vcr", "console", "console_cartridge", "mascot_pip", "mascot_pedestal"}
ROOM_PREFIX = ("room_wall", "desk", "window_frame", "window_blinds", "poster_", "shelf_", "book_")

def group_of(name):
    if name in COMPUTER:
        return "bake_computer"
    if name.startswith(ROOM_PREFIX):
        return "bake_room"
    return "bake_props"

groups = {"bake_room": [], "bake_computer": [], "bake_props": []}
for ob in static.objects:
    if ob.type == 'MESH':
        groups[group_of(ob.name)].append(ob)
report["group_members"] = {g: len(v) for g, v in groups.items()}

def select_only(obs, active=None):
    for o in vl.objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    vl.objects.active = active or obs[0]

# UV importance per material (texel density multiplier before packing)
IMPORTANCE = {"wall": 0.35, "poster_": 3.2, "book_": 0.8, "shelf": 0.8, "crt_inner": 0.3,
              "cart_label": 2.5, "pip_": 1.3, "wood_dark": 0.9}

def importance(mat_name):
    for k, v in IMPORTANCE.items():
        if mat_name.startswith(k):
            return v
    return 1.0

bake_objs = {}
for gname, obs in groups.items():
    select_only(obs)
    bpy.ops.object.join()
    ob = vl.objects.active
    ob.name = gname; ob.data.name = gname
    # transforms are identity already; apply anyway to be explicit
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # keep the authored UVs (poster / label textures read them), add a fresh bake UV map
    while len(ob.data.uv_layers) > 1:
        ob.data.uv_layers.remove(ob.data.uv_layers[1])
    ob.data.uv_layers[0].name = "UVSource"
    ob.data.uv_layers.active = ob.data.uv_layers.new(name="UVMap")
    # single-user materials so each group owns its bake target node;
    # existing image textures are pinned to UVSource explicitly
    for slot in ob.material_slots:
        slot.material = slot.material.copy()
        slot.material.name = f"{gname}__{slot.material.name.rsplit('.', 1)[0]}"
        nt = slot.material.node_tree
        for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
            uvn = nt.nodes.new("ShaderNodeUVMap"); uvn.uv_map = "UVSource"
            nt.links.new(uvn.outputs["UV"], n.inputs["Vector"])
    bake_objs[gname] = ob

    select_only([ob])
    bpy.ops.object.mode_set(mode='EDIT')
    # "only model what the camera sees": drop faces that are back-facing from every
    # camera position the R3F orbit allows (camera always sits at y < -1.2, z ~ 1.0)
    bm = bmesh.from_edit_mesh(ob.data)
    hidden = [f for f in bm.faces
              if f.normal.y > 0.95 or (f.normal.z < -0.95 and f.calc_center_median().z < 0.98)]
    bmesh.ops.delete(bm, geom=hidden, context='FACES')
    bmesh.update_edit_mesh(ob.data)
    report.setdefault("culled_faces", {})[gname] = len(hidden)
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02,
                             area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    # scale islands by importance, then repack
    bm = bmesh.from_edit_mesh(ob.data)
    uv = bm.loops.layers.uv.active
    names = [s.material.name.split("__", 1)[1] for s in ob.material_slots]
    by_mat = {}
    for f in bm.faces:
        by_mat.setdefault(f.material_index, []).append(f)
    for mi, faces in by_mat.items():
        k = importance(names[mi])
        if k == 1.0:
            continue
        # scale all of this material's islands about their shared UV centroid
        loops = [l for f in faces for l in f.loops]
        c = sum((l[uv].uv for l in loops), Vector((0, 0))) / len(loops)
        for l in loops:
            l[uv].uv = c + (l[uv].uv - c) * k
    bmesh.update_edit_mesh(ob.data)
    scene.tool_settings.use_uv_select_sync = False
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, shape_method='CONCAVE',
                            margin_method='FRACTION', margin=0.005)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.data.calc_loop_triangles()
    report.setdefault("groups", {})[gname] = {"tris": len(ob.data.loop_triangles),
                                              "materials": len(ob.material_slots)}
    # UV overlap is verified separately by check_uvs.py (rasterised texel coverage)
print("UV_REPORT", report)

# ----------------------------------------------------------------- bake
scene.render.engine = 'CYCLES'
cy = scene.cycles
cy.samples = SAMPLES
cy.use_adaptive_sampling = False
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    cy.device = 'GPU'
except Exception as e:  # noqa
    print("GPU setup failed, using CPU:", e)
bk = scene.render.bake
bk.margin = 16
bk.margin_type = 'EXTEND'
bk.use_clear = True
bk.target = 'IMAGE_TEXTURES'
bk.use_pass_direct = bk.use_pass_indirect = True
bk.use_pass_diffuse = bk.use_pass_glossy = bk.use_pass_transmission = bk.use_pass_emit = True
bk.view_from = 'ACTIVE_CAMERA'      # glossy seen from the hero camera, not from the surface normal

def denoise_and_save(img, path):
    """Compositor Denoise on the float bake, saved through the scene view transform (AgX)."""
    tree = bpy.data.node_groups.new("bake_denoise", 'CompositorNodeTree')
    tree.interface.new_socket(name="Image", in_out='OUTPUT', socket_type='NodeSocketColor')
    n_img = tree.nodes.new('CompositorNodeImage'); n_img.image = img
    n_dn = tree.nodes.new('CompositorNodeDenoise')
    for inp in n_dn.inputs:
        if inp.name.lower() == 'hdr':
            inp.default_value = True
    n_out = tree.nodes.new('NodeGroupOutput')
    tree.links.new(n_img.outputs['Image'], n_dn.inputs['Image'])
    tree.links.new(n_dn.outputs['Image'], n_out.inputs[0])
    old_engine = scene.render.engine
    scene.compositing_node_group = tree
    scene.render.use_compositing = True
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.render.resolution_x = scene.render.resolution_y = img.size[0]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 92
    bpy.ops.render.render()
    bpy.data.images['Render Result'].save_render(path, scene=scene)
    scene.compositing_node_group = None
    scene.render.use_compositing = False
    bpy.data.node_groups.remove(tree)
    scene.render.engine = old_engine

BAKE_NAMES = {"bake_room": "baked_room", "bake_computer": "baked_computer", "bake_props": "baked_props"}
for gname, ob in bake_objs.items():
    img = bpy.data.images.new(BAKE_NAMES[gname], SIZE, SIZE, alpha=False, float_buffer=True)
    for slot in ob.material_slots:
        nt = slot.material.node_tree
        for n in nt.nodes:
            n.select = False
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img; tn.select = True; nt.nodes.active = tn
    select_only([ob])
    scene.render.engine = 'CYCLES'
    bpy.ops.object.bake(type='COMBINED')
    out = os.path.join(EXP, BAKE_NAMES[gname] + ".jpg")
    denoise_and_save(img, out)
    print("BAKED", gname, out, os.path.getsize(out))

# ----------------------------------------------------------------- swap to single baked material
for gname, ob in bake_objs.items():
    ob.data.uv_layers.remove(ob.data.uv_layers["UVSource"])   # export exactly one UV map
    m = bpy.data.materials.new(BAKE_NAMES[gname])
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    tn = m.node_tree.nodes.new("ShaderNodeTexImage")
    tn.image = bpy.data.images.load(os.path.join(EXP, BAKE_NAMES[gname] + ".jpg"))
    tn.image.colorspace_settings.name = 'sRGB'
    m.node_tree.links.new(tn.outputs["Color"], bsdf.inputs["Base Color"])
    m.node_tree.nodes.active = tn
    ob.data.materials.clear()
    ob.data.materials.append(m)
    ob.data.polygons.foreach_set("material_index", [0] * len(ob.data.polygons))

# ----------------------------------------------------------------- verification render (unlit, like meshBasicMaterial)
scene.render.engine = 'BLENDER_WORKBENCH'
sh = scene.display.shading
sh.light = 'FLAT'
sh.color_type = 'TEXTURE'
sh.show_shadows = False
sh.show_cavity = False
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.render.resolution_x, scene.render.resolution_y = 1600, 900
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = os.path.join(REN, "03_baked_check.png")
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "retro_desk_baked.blend"))

# ----------------------------------------------------------------- export room.glb
export_obs = list(bake_objs.values()) + [o for o in bpy.data.collections["Emissive"].objects if o.type == 'MESH'] \
    + [o for o in bpy.data.collections["Screen"].objects if o.type == 'MESH']
select_only(export_obs)
kw = dict(filepath=os.path.join(EXP, "room.glb"), export_format='GLB', use_selection=True,
          export_texcoords=True, export_normals=False, export_tangents=False,
          export_cameras=False, export_lights=False, export_yup=True, export_apply=True,
          export_materials='EXPORT', export_image_format='NONE')
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NONE')
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
report["export_objects"] = sorted(o.name for o in export_obs)

for name in ("window_city", "handheld_screen", "crt_frame"):
    shutil.copy(os.path.join(HERE, "textures", name + ".png"), os.path.join(EXP, name + ".png"))

# ----------------------------------------------------------------- camera.json (Blender Z-up -> glTF/three Y-up)
cam = scene.camera
C = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))      # (x, y, z) -> (x, z, -y)
to_y = lambda v: list(C @ Vector(v))
rot = (C @ cam.matrix_world.to_3x3()).to_quaternion()
target_b = Vector(cam["target"])                       # look-at point stored by build_scene.py
cd = cam.data
aspect = 16 / 9
vfov = 2 * math.atan((cd.sensor_width / aspect) / 2 / cd.lens)
hfov = 2 * math.atan(cd.sensor_width / 2 / cd.lens)
cam_json = {
    "position": [round(x, 5) for x in to_y(cam.location)],
    "quaternion": [round(rot.x, 6), round(rot.y, 6), round(rot.z, 6), round(rot.w, 6)],
    "target": [round(x, 5) for x in to_y(target_b)],
    "fov": round(math.degrees(vfov), 4),
    "fovHorizontal": round(math.degrees(hfov), 4),
    "aspect": aspect, "near": cd.clip_start, "far": cd.clip_end,
    "focalLengthMm": cd.lens, "sensorWidthMm": cd.sensor_width,
    "note": "Y-up (three.js). fov is vertical degrees for a 16:9 frame (three.js PerspectiveCamera.fov).",
}
with open(os.path.join(EXP, "camera.json"), "w") as fh:
    json.dump(cam_json, fh, indent=2)
report["camera"] = cam_json
print("EXPORT_REPORT", json.dumps(report))
