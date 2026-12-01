"""Rasterise each bake group's UV triangles and count texels covered more than once.

  blender -b retro_desk_baked.blend -P check_uvs.py -- [res]
Also writes renders/uv_<group>.png (UV layout, overlap texels in red).
"""
import sys, os
import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RES = int(argv[0]) if argv else 1024
HERE = os.path.dirname(os.path.abspath(__file__))
out = {}
for name in ("bake_room", "bake_computer", "bake_props"):
    me = bpy.data.objects[name].data
    me.calc_loop_triangles()
    uvl = me.uv_layers.active.data
    cover = np.zeros((RES, RES), np.uint16)
    for tri in me.loop_triangles:
        p = np.array([uvl[i].uv[:] for i in tri.loops]) * RES
        x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, RES), min(y1, RES)
        if x1 <= x0 or y1 <= y0:
            continue
        ys, xs = np.mgrid[y0:y1, x0:x1] + 0.5
        (ax, ay), (bx, by), (cx, cy) = p
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-12:
            continue
        w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
        w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
        w2 = 1 - w0 - w1
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        cover[y0:y1, x0:x1] += inside.astype(np.uint16)
    used = int((cover > 0).sum()); over = int((cover > 1).sum())
    out[name] = {"used_pct": round(100 * used / RES / RES, 1), "overlap_texels": over,
                 "overlap_pct_of_used": round(100 * over / max(used, 1), 3)}
    img = np.zeros((RES, RES, 4), np.float32); img[..., 3] = 1
    img[cover == 1] = (0.35, 0.35, 0.45, 1); img[cover > 1] = (1, 0, 0, 1)
    im = bpy.data.images.new("uv_" + name, RES, RES)
    im.pixels.foreach_set(img.ravel())
    im.filepath_raw = os.path.join(HERE, "renders", f"uv_{name}.png"); im.file_format = 'PNG'; im.save()
print("UV_CHECK", out)
