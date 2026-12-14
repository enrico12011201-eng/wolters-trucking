# =====================================================================
#  Wolters Trucking – Anhänger in Blender bauen und rendern
#  Aufruf:  blender -b --factory-startup --python anhaenger.py -- <ausgabeordner> [tr p75 k18 kue18] [--check]
#  Rendert den Anhänger hinter dem LKW im Vorschau-Drehbild (thumb), mit derselben
#  Kamera wie trucks.py. Der LKW selbst ist dabei „Holdout“ (unsichtbar, verdeckt aber),
#  so passt das Bild genau über/unter das LKW-Bild im Spiel.
#  Ausgabe: <tid>_trailer.png, <tid>_trailer_paint.png, trailers.js (Lage im Bild)
#  --check: rendert zusätzlich den LKW im großen Bild (zum Prüfen der Ausrichtung)
# =====================================================================
import bpy, math, os, sys, json
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
_OUT = os.path.abspath(_argv[0] if _argv else 'out')
_TYPES = [a for a in _argv[1:] if not a.startswith('--')] or ['tr', 'p75', 'k18', 'kue18']
_CHECK = '--check' in _argv
# trucks.py nur laden (keine LKW-Typen angeben → es wird nichts gerendert)
sys.argv = [sys.argv[0], '--', _OUT]
exec(open(os.path.join(HERE, 'trucks.py'), encoding='utf-8').read())
from bpy_extras.object_utils import world_to_camera_view

THUMB = 31

def drawbar(x_from, x_to, z, w=0.45):
    """V-Deichsel vom Anhänger (x_from) zur Kupplung am LKW (x_to)"""
    L = x_from - x_to
    for s in (1, -1):
        a = math.atan2(s * w, L)
        rbox(((x_from + x_to) / 2, s * w / 2, z), (math.hypot(L, w), 0.09, 0.1), (0, 0, -a), M('dark'), 0.02)
    cyl(0.07, 0.25, (x_to + 0.08, 0, z), (0, math.pi / 2, 0), M('steel'), verts=20, bev=0.01)
    sph((x_to, 0, z), (0.09, 0.09, 0.09), M('steel'))

def tr_trailer(xr, pm):
    """Kleiner Kofferanhänger hinter dem Kleintransporter"""
    xf = xr - 1.05; x0 = xf - 2.7; w = 0.92
    box(x0, xf, -0.8, 0.8, 0.52, 0.66, M('dark'), 0.02)
    box(x0, xf, -w, w, 0.66, 2.1, pm, 0.06)
    stripe = mat('acc_#e8772e', '#e8772e', 0.1, 0.35, coat=0.5)
    for s in (1, -1):
        side(s, x0 + 0.12, xf - 0.12, 1.0, 1.16, stripe, w, t=0.012)
        y0, y1 = sorted((s * (w - 0.02), s * (w + 0.02)))
        for xc in (x0, xf):
            box(xc - 0.04, xc + 0.04, y0, y1, 0.66, 2.11, M('alu'), 0.01)
        box(x0, xf, y0, y1, 2.04, 2.11, M('alu'), 0.01)
    box(x0 - 0.03, x0 + 0.01, -w + 0.06, w - 0.06, 0.75, 2.0, pm, 0.01)
    for yy in (-0.45, 0.45):
        box(x0 - 0.06, x0 - 0.02, yy - 0.05, yy + 0.05, 1.2, 1.3, M('chrome'), 0.01)
    xm = (x0 + xf) / 2
    wheel(xm, 0.33, 0.8, width=0.24)
    fender(xm, 0.33, 0.98, inner=0.66)
    rear_set(x0, z=0.5, w=0.92, plate=True)
    drawbar(xf, xr + 0.1, 0.5, w=0.5)

def p75_trailer(xr, pm):
    """Tandem-Pritschenanhänger hinter dem 7,5-Tonner"""
    xf = xr - 1.2; x0 = xf - 4.6; w = 1.15
    for s in (1, -1):
        box(x0 + 0.2, xf - 0.1, s * 0.45 - 0.06, s * 0.45 + 0.06, 0.6, 0.95, M('dark'), 0.02)
    box(x0, xf, -w, w, 0.95, 1.12, M('dark'), 0.02)
    for s in (1, -1):
        y0, y1 = sorted((s * 1.08, s * 1.15))
        box(x0, xf, y0, y1, 1.12, 1.6, M('alu'), 0.015)
        for xp in (x0 + 1.15, x0 + 2.3, x0 + 3.45):
            box(xp - 0.025, xp + 0.025, y0 - s * 0.005, y1 + s * 0.01, 1.12, 1.6, M('steel'), 0.005)
        side(s, x0 + 0.1, xf - 0.1, 1.42, 1.54, pm, 1.15, t=0.012)
    box(xf - 0.1, xf, -w, w, 1.12, 1.75, pm, 0.02)                         # Stirnwand im Lack
    box(x0, x0 + 0.1, -w, w, 1.12, 1.6, M('alu'), 0.02)
    crate(x0 + 0.35, x0 + 1.5, -1.0, -0.05, 1.12, 2.0)
    crate(x0 + 0.35, x0 + 1.35, 0.05, 1.0, 1.12, 1.75)
    box(x0 + 1.75, xf - 0.4, -0.95, 0.95, 1.12, 1.25, M('wood2'), 0.01)
    box(x0 + 1.78, xf - 0.43, -0.92, 0.92, 1.25, 1.95, mat('folie', '#3d6fb6', 0, 0.3, coat=0.6), 0.1)
    strap = mat('gurt', '#f2b705', 0, 0.6)
    for xg in (x0 + 2.4, x0 + 3.4):
        box(xg - 0.05, xg + 0.05, -1.0, 1.0, 1.95, 1.98, strap, 0.01)
    for xw in (x0 + 1.75, x0 + 2.75):
        wheel(xw, 0.45, 0.85, width=0.5)
    mudflap(x0 + 1.1, 1.1, z1=0.68)
    rear_set(x0, z=0.55, w=1.1)
    drawbar(xf, xr + 0.12, 0.62, w=0.6)

def box_trailer(xr, box_color, band, band2, cool=False):
    """großer Koffer- oder Kühlanhänger (Hängerzug) hinter dem 18-Tonner"""
    xf = xr - 1.5; x0 = xf - 7.2
    for s in (1, -1):
        box(x0 + 0.2, xf - 0.1, s * 0.45 - 0.07, s * 0.45 + 0.07, 0.65, 1.05, M('dark'), 0.02)
    box_body(x0, xf, box_color, band, band2)
    if cool: reefer(xf, 2.9, 3.85)
    for xw in (x0 + 1.3, x0 + 2.45):
        wheel(xw, 0.5, 0.95, width=0.62)
    wheel(xf - 1.1, 0.5, 0.95, width=0.62)
    for s in (1, -1):
        y0, y1 = sorted((s * 1.16, s * 1.22))
        for z in (0.55, 0.85):
            box(x0 + 3.1, xf - 1.8, y0, y1, z, z + 0.1, M('alu'), 0.01)
    box(xf - 1.6, xf - 0.6, -0.7, 0.7, 1.0, 1.12, M('dark'), 0.02)        # Drehschemel
    mudflap(x0 + 0.6, 1.22)
    rear_set(x0, z=0.62, w=1.2)
    drawbar(xf - 0.6, xr + 0.12, 0.7, w=0.7)

def build_trailer(tid, xr):
    pm = bpy.data.materials.get('paint') or paint_mat('#e8772e')
    if tid == 'tr': tr_trailer(xr, pm)
    elif tid == 'p75': p75_trailer(xr, pm)
    elif tid == 'k18': box_trailer(xr, '#f4f5f6', '#1f3a5a', '#e8772e')
    elif tid == 'kue18': box_trailer(xr, '#f7f9fb', '#6ec6ff', '#18a3a3', cool=True)

def set_mats(objs, fn):
    for o in objs:
        for sl in o.material_slots: sl.material = fn(sl.material)

def render_trailer(tid):
    sc = setup()
    root, xmin, xmax = build(tid)
    truck_parts = list(PARTS) + list(bau.CUTTERS)
    length = xmax - xmin
    # Anhänger bauen (eigene Teile-Liste)
    TR = []; bau.TARGET[0] = TR
    WHEELS.clear()
    build_trailer(tid, xmin)
    for o in TR: o.parent = root
    bau.TARGET[0] = PARTS
    root.location.x = -(xmin + xmax) / 2
    root.rotation_euler.z = 2 * math.pi * THUMB / FRAMES
    cam = make_cam(sc)
    turn_cam(sc, cam, length)
    bpy.context.view_layer.update()
    # Wie groß muss das Bild werden? Ecken des Anhängers im Original-Bild
    xs, ys = [], []
    for o in TR:
        for c in o.bound_box:
            v = world_to_camera_view(sc, cam, o.matrix_world @ Vector(c))
            xs.append(v.x * FW); ys.append((1 - v.y) * FH)
    pad = lambda v: int(max(0, v)) + 12
    pl, pr, pt, pb = pad(-min(xs)), pad(max(xs) - FW), pad(-min(ys)), pad(max(ys) - FH)
    W2, H2 = FW + pl + pr, FH + pt + pb
    sens = cam.data.sensor_width
    cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = sens * W2 / FW
    big = max(W2, H2)
    cam.data.shift_x = -((pl + FW / 2) - W2 / 2) / big
    cam.data.shift_y = ((pt + FH / 2) - H2 / 2) / big
    sc.render.resolution_x, sc.render.resolution_y = W2, H2
    ho = holdout_mat()
    saved = {o.name: [s.material for s in o.material_slots] for o in truck_parts + TR}
    def restore():
        for o in truck_parts + TR:
            for s, m in zip(o.material_slots, saved[o.name]): s.material = m
    if _CHECK:
        sc.render.filepath = os.path.join(TMP, f'{tid}_trailer_check.png'); bpy.ops.render.render(write_still=True)
    # 1) Anhänger, LKW verdeckt nur
    set_mats(truck_parts, lambda m: ho)
    p1 = os.path.join(TMP, f'{tid}_trailer_full.png'); sc.render.filepath = p1; bpy.ops.render.render(write_still=True)
    # 2) nur der Lack des Anhängers
    set_mats(TR, lambda m: m if m and m.name == 'paint' else ho)
    p2 = os.path.join(TMP, f'{tid}_trailer_pfull.png'); sc.render.filepath = p2; bpy.ops.render.render(write_still=True)
    restore()
    a, b = load_px(p1), load_px(p2)
    al = np.maximum(a[..., 3], b[..., 3])
    rows, cols = np.where(al > 0.004)
    y0, y1, x0, x1 = max(0, rows.min() - 2), min(H2, rows.max() + 3), max(0, cols.min() - 2), min(W2, cols.max() + 3)
    save_png(a[y0:y1, x0:x1], os.path.join(OUT, f'{tid}_trailer.png'))
    save_png(b[y0:y1, x0:x1], os.path.join(OUT, f'{tid}_trailer_paint.png'))
    return {'x': int(x0 - pl), 'y': int(y0 - pt), 'w': int(x1 - x0), 'h': int(y1 - y0), 'frame': THUMB,
            'check': [pl, pt] if _CHECK else None}

res = {}
jp = os.path.join(OUT, 'trailers.json')
if os.path.exists(jp): res = json.load(open(jp))
for tid in _TYPES:
    res[tid] = render_trailer(tid)
    print('ANHAENGER FERTIG', tid, res[tid], flush=True)
json.dump(res, open(jp, 'w'), indent=1)
with open(os.path.join(OUT, 'trailers.js'), 'w', encoding='utf-8') as f:
    f.write('// automatisch erzeugt von blender/anhaenger.py\nconst TRAILER_ART = ' + json.dumps(res) + ';\n')
print('ALLE ANHAENGER FERTIG', flush=True)
