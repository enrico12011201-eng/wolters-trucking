# =====================================================================
#  Brummi-Kontor – LKW-Modelle in Blender bauen und rendern
#  Aufruf:  blender -b --factory-startup --python trucks.py -- <ausgabeordner> [typ ...] [--quick]
#  Erzeugt pro LKW-Typ:
#    <typ>_turn.png   Drehansicht (36 Bilder in einem 6x6-Raster)
#    <typ>_side.png   Seitenansicht ohne Räder (für die Szenen im Spiel)
#    <typ>_paint.png / <typ>_side_paint.png  nur der Lack (weiß, schattiert) zum Einfärben im Spiel
#  Im Manifest stehen außerdem die Logo-Flächen (Bildpunkte je Drehbild).
#  plus wheel.png (ein Rad), hero.png (Titelbild) und manifest.js
# =====================================================================
import bpy, math, os, sys, json
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
QUICK = '--quick' in argv
ONLY = [a for a in argv[1:] if not a.startswith('--')]
os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(OUT, '_tmp'); os.makedirs(TMP, exist_ok=True)

FRAMES, COLS = 36, 6
FW, FH = 400, 260
SIDE_W, SIDE_H, PXM, SIDE_CZ = 1800, 520, 100, 2.4

# ---------------------------------------------------------------- Grundlagen
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

MATS = {}
def mat(name, color, metal=0.0, rough=0.45, emit=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*lin(color), 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(color), 1)
        b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m
    return m

def M(key):
    return {
        'glass': lambda: mat('glass', '#1b2a38', 0.2, 0.08),
        'dark': lambda: mat('dark', '#2a2d33', 0.1, 0.6),
        'grille': lambda: mat('grille', '#15171a', 0.3, 0.4),
        'chrome': lambda: mat('chrome', '#d9dee3', 0.95, 0.18),
        'light': lambda: mat('light', '#fff6d8', 0, 0.2, 4.0),
        'rear': lambda: mat('rear', '#ff2a1a', 0, 0.3, 3.0),
        'orange_l': lambda: mat('orange_l', '#ffa020', 0, 0.3, 2.0),
        'tire': lambda: mat('tire', '#1d1e21', 0, 0.85),
        'hub': lambda: mat('hub', '#b8bec6', 0.7, 0.3),
        'hub2': lambda: mat('hub2', '#8d949c', 0.6, 0.35),
        'bolt': lambda: mat('bolt', '#2b2f35', 0.3, 0.5),
        'white': lambda: mat('white', '#eef1f4', 0, 0.35),
        'wood': lambda: mat('wood', '#a8743f', 0, 0.75),
        'wood2': lambda: mat('wood2', '#c99257', 0, 0.75),
        'alu': lambda: mat('alu', '#a9b2bb', 0.6, 0.35),
        'yellow': lambda: mat('yellow', '#f2b705', 0, 0.45),
    }[key]()

PARTS = []
PAINT = {'default': '#e8772e'}   # Lack: ein gemeinsames, helles Material, das im Spiel eingefärbt wird
LOGO_AREAS = []                  # (x-Mitte, z-Mitte, Größe, halbe Breite) – Logo auf beiden Seiten
CAB = {}                         # Ankerpunkte für LKW-Schmuck (Mütze, Scheinwerfer-Augen, Grill, Scheibe)
def paint_mat(default):
    PAINT['default'] = default
    return mat('paint', '#c4c9ce', 0.15, 0.3)
def logo_area(xc, zc, size, w):
    LOGO_AREAS.append((xc, zc, size, w))

def finish(o, m, bev=0.0, seg=3, smooth=True):
    if bev > 0:
        md = o.modifiers.new('Bevel', 'BEVEL'); md.width = bev; md.segments = seg; md.limit_method = 'ANGLE'
    o.data.materials.append(m)
    if smooth:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        except Exception:
            try: bpy.ops.object.shade_smooth()
            except Exception: pass
    PARTS.append(o)
    return o

def box(x0, x1, y0, y1, z0, z1, m, bev=0.04, name='Teil'):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.active_object; o.name = name
    o.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bev)

def rbox(center, size, roty, m, bev=0.03, name='Teil'):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.active_object; o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = (0, roty, 0)
    return finish(o, m, bev)

def cyl(r, depth, loc, rot, m, verts=40, bev=0.0, name='Teil'):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    return finish(o, m, bev)

def side(s, x0, x1, z0, z1, m, w, t=0.035, bev=0.01):
    """flaches Teil auf der linken (s=-1) oder rechten (s=+1) Seitenwand bei y=±w"""
    y0, y1 = (w - 0.01, w + t) if s > 0 else (-w - t, -w + 0.01)
    return box(x0, x1, y0, y1, z0, z1, m, bev)

WHEELS = []
def wheel(x, r, ys, width=0.42, name='Wheel'):
    WHEELS.append((x, r))
    for s in (1, -1):
        y = s * ys
        cyl(r, width, (x, y, r), (math.pi / 2, 0, 0), M('tire'), bev=min(0.08, r * 0.15), name=name)
        cyl(r * 0.6, width + 0.03, (x, y, r), (math.pi / 2, 0, 0), M('hub'), name=name)
        cyl(r * 0.2, width + 0.08, (x, y, r), (math.pi / 2, 0, 0), M('dark'), name=name)
        cyl(r * 0.5, width + 0.05, (x, y, r), (math.pi / 2, 0, 0), M('hub2'), name=name)
        for k in range(5):
            a = k * 2 * math.pi / 5
            cyl(r * 0.075, width + 0.1, (x + math.cos(a) * r * 0.34, y, r + math.sin(a) * r * 0.34),
                (math.pi / 2, 0, 0), M('bolt'), verts=12, name=name)

def mudguard(x, r, w, z=None):
    for s in (1, -1):
        y0, y1 = (w - 0.45, w + 0.02) if s > 0 else (-w - 0.02, -w + 0.45)
        box(x - r - 0.12, x + r + 0.12, y0, y1, 2 * r + 0.05, 2 * r + 0.13, M('dark'), 0.03)

# ---------------------------------------------------------------- Bauteile
def cab(xf, color, accent, length=2.3, width=2.5, zbot=1.05, ztop=3.7, deflector=True):
    w = width / 2
    cm = paint_mat(color)
    zl = zbot + 0.24
    CAB.update(hat=(xf - length / 2, 0, ztop + (0.45 if deflector else 0.02)), l1=(xf + 0.07, 0.98, zl), l2=(xf + 0.07, -0.98, zl),
               gr=(xf + 0.06, 0, zbot + 0.68), ws=(xf + 0.05, 0, ztop - 0.95), mir=(xf - 0.17, w + 0.3, ztop - 0.75))
    am = mat('acc_' + accent, accent, 0.1, 0.4)
    box(xf - length, xf, -w, w, zbot, ztop, cm, 0.14)
    box(xf - 0.03, xf + 0.035, -w + 0.16, w - 0.16, ztop - 1.25, ztop - 0.22, M('glass'), 0.03)   # Frontscheibe
    for s in (1, -1):
        side(s, xf - 1.05, xf - 0.22, ztop - 1.15, ztop - 0.28, M('glass'), w)                     # Seitenfenster
        side(s, xf - length + 0.12, xf - 0.12, zbot + 0.55, zbot + 0.78, am, w)                     # Zierstreifen
        y0, y1 = (w + 0.05, w + 0.3) if s > 0 else (-w - 0.3, -w - 0.05)
        box(xf - 0.25, xf - 0.1, y0, y1, ztop - 1.15, ztop - 0.35, M('dark'), 0.03)                 # Spiegel
        box(xf - 1.9, xf - 1.1, s * (w - 0.3) - 0.3, s * (w - 0.3) + 0.3, zbot - 0.45, zbot - 0.05, M('dark'), 0.03)  # Trittstufe
    box(xf - 0.02, xf + 0.05, -0.85, 0.85, zbot + 0.3, zbot + 1.05, M('grille'), 0.02)              # Kühlergrill
    for s in (1, -1):
        box(xf, xf + 0.06, s * 0.98 - 0.22, s * 0.98 + 0.22, zbot + 0.12, zbot + 0.36, M('light'), 0.02)
        box(xf, xf + 0.06, s * 1.15 - 0.06, s * 1.15 + 0.06, zbot + 0.12, zbot + 0.36, M('orange_l'), 0.01)
    box(xf - 0.12, xf + 0.16, -w, w, zbot - 0.32, zbot + 0.1, M('dark'), 0.05)                      # Stoßstange
    if deflector:
        box(xf - length + 0.15, xf - 0.45, -w + 0.12, w - 0.12, ztop - 0.05, ztop + 0.45, cm, 0.2)  # Dachspoiler
    for s in (-0.6, 0, 0.6):
        box(xf - 0.32, xf - 0.18, s - 0.08, s + 0.08, ztop - 0.02, ztop + 0.08, M('orange_l'), 0.01)

def tractor(xf, color, accent, door_logo=False):
    cab(xf, color, accent, length=2.4, zbot=1.15, ztop=3.75)
    if door_logo: logo_area(xf - 1.68, 2.72, 0.95, 1.25)
    box(xf - 6.2, xf - 0.1, -0.55, 0.55, 0.7, 1.12, M('dark'), 0.02)                               # Rahmen
    for s in (1, -1):
        cyl(0.36, 1.25, (xf - 3.25, s * 1.0, 0.95), (0, math.pi / 2, 0), M('chrome'), bev=0.05)     # Tank
    box(xf - 5.2, xf - 3.9, -0.9, 0.9, 1.12, 1.25, M('dark'), 0.02)                                 # Sattelplatte
    wheel(xf - 1.3, 0.52, 1.05)
    wheel(xf - 4.6, 0.52, 0.95, width=0.62)
    mudguard(xf - 4.6, 0.52, 1.25)

def trailer_frame(x0, x1, zt=1.35):
    box(x0, x1, -0.6, 0.6, zt - 0.38, zt, M('dark'), 0.02)
    for xw in (x0 + 3.7, x0 + 2.4, x0 + 1.1):
        wheel(xw, 0.52, 0.95, width=0.62)
    for s in (1, -1):
        side(s, x0 + 4.6, x1 - 4.8, 0.75, 1.0, M('alu'), 1.2, t=0.06)                               # Seitenschutz
        box(x1 - 2.0, x1 - 1.85, s * 0.8 - 0.07, s * 0.8 + 0.07, 0.25, zt - 0.38, M('dark'), 0.02)  # Stützen
    box(x0 - 0.08, x0 + 0.1, -1.2, 1.2, 0.85, 1.0, M('dark'), 0.02)                                 # Unterfahrschutz
    for s in (1, -1):
        box(x0 - 0.1, x0, s * 1.0 - 0.18, s * 1.0 + 0.18, zt + 0.05, zt + 0.25, M('rear'), 0.01)

# ---------------------------------------------------------------- LKW-Typen
def build_tr():
    white = paint_mat('#eef1f4'); stripe = mat('acc_#e8772e', '#e8772e', 0.1, 0.4)
    CAB.update(hat=(1.0, 0, 2.57), l1=(3.0, 0.72, 1.15), l2=(3.0, -0.72, 1.15), gr=(3.0, 0, 0.95), ws=(2.3, 0, 1.75), mir=(1.52, 1.25, 1.9))
    logo_area(-1.0, 1.9, 0.95, 1.0)
    box(-2.95, 1.75, -1.0, 1.0, 0.45, 2.55, white, 0.22)
    box(1.45, 2.95, -0.98, 0.98, 0.45, 1.5, white, 0.24)
    a = math.atan2(1.05, 0.85)
    rbox((2.15, 0, 1.97), (1.4, 1.9, 0.14), a, white, 0.05)
    n = (math.sin(a), 0, math.cos(a))
    rbox((2.15 + n[0] * 0.06, 0, 1.97 + n[2] * 0.06), (1.15, 1.7, 0.04), a, M('glass'), 0.02)
    box(1.6, 2.2, -0.97, 0.97, 1.4, 1.88, white, 0.05)
    box(1.6, 1.95, -0.97, 0.97, 1.4, 2.22, white, 0.05)
    for s in (1, -1):
        side(s, 0.85, 1.65, 1.55, 2.3, M('glass'), 1.0)
        side(s, -2.85, 1.4, 1.0, 1.22, stripe, 1.0)
        side(s, -2.85, 1.4, 1.27, 1.33, stripe, 1.0)
        y0, y1 = (1.02, 1.25) if s > 0 else (-1.25, -1.02)
        box(1.45, 1.6, y0, y1, 1.7, 2.1, M('dark'), 0.03)
        box(2.94, 2.99, s * 0.72 - 0.2, s * 0.72 + 0.2, 1.05, 1.25, M('light'), 0.02)
        box(-2.99, -2.94, s * 0.85 - 0.1, s * 0.85 + 0.1, 1.5, 2.0, M('rear'), 0.01)
    box(2.93, 2.99, -0.45, 0.45, 0.75, 1.15, M('grille'), 0.02)
    box(2.75, 3.05, -1.0, 1.0, 0.35, 0.65, M('dark'), 0.06)
    box(-3.05, -2.85, -1.0, 1.0, 0.35, 0.6, M('dark'), 0.05)
    box(-2.97, -2.95, -0.02, 0.02, 0.6, 2.45, M('dark'), 0)
    wheel(1.95, 0.36, 0.82, width=0.3)
    wheel(-1.85, 0.36, 0.82, width=0.3)

def build_p75():
    cab(3.5, '#2f7fd1', '#f2f2f2', length=2.0, width=2.3, zbot=0.95, ztop=3.2, deflector=False)
    logo_area(2.0, 2.4, 0.75, 1.15)
    box(-3.6, 3.4, -0.5, 0.5, 0.55, 0.95, M('dark'), 0.02)
    box(-3.65, 1.4, -1.15, 1.15, 0.95, 1.12, M('dark'), 0.02)
    for s in (1, -1):
        y0, y1 = (1.08, 1.15) if s > 0 else (-1.15, -1.08)
        box(-3.65, 1.4, y0, y1, 1.12, 1.6, M('alu'), 0.02)
        box(-3.7, -3.6, s * 0.8 - 0.1, s * 0.8 + 0.1, 1.15, 1.35, M('rear'), 0.01)
    box(1.3, 1.42, -1.15, 1.15, 1.12, 2.0, M('alu'), 0.02)
    box(-3.65, -3.55, -1.15, 1.15, 1.12, 1.6, M('alu'), 0.02)
    box(-3.25, -2.15, -1.0, -0.02, 1.12, 2.05, M('wood'), 0.04)
    box(-3.25, -2.25, 0.05, 1.0, 1.12, 1.85, M('wood2'), 0.04)
    box(-1.95, -0.65, -0.95, 0.95, 1.12, 2.25, M('wood'), 0.04)
    box(-0.45, 1.05, -0.95, 0.25, 1.12, 1.75, M('wood2'), 0.04)
    box(-0.45, 1.05, 0.35, 1.0, 1.12, 1.45, mat('blue_cargo', '#3d6fb6', 0, 0.5), 0.04)
    wheel(2.45, 0.45, 0.9, width=0.36)
    wheel(-2.1, 0.45, 0.85, width=0.55)
    mudguard(-2.1, 0.45, 1.1)

def box_body(x0, x1, color, band, band2, w=1.27, z0=1.15, z1=3.95):
    bm = mat('body_' + color, color, 0.05, 0.35)
    box(x0, x1, -w, w, z0, z1, bm, 0.08)
    for s in (1, -1):
        side(s, x0 + 0.15, x1 - 0.15, z0 + 0.35, z0 + 0.75, mat('band_' + band, band, 0.1, 0.4), w)
        side(s, x0 + 0.15, x1 - 0.15, z0 + 0.82, z0 + 0.92, mat('band_' + band2, band2, 0.1, 0.4), w)
    box(x0 - 0.04, x0 + 0.02, -w + 0.08, w - 0.08, z0 + 0.06, z1 - 0.06, mat('door_' + color, color, 0.05, 0.5), 0.02)
    box(x0 - 0.06, x0 - 0.03, -0.02, 0.02, z0 + 0.1, z1 - 0.1, M('dark'), 0)
    for s in (1, -1):
        box(x0 - 0.08, x0, s * 1.0 - 0.15, s * 1.0 + 0.15, z0 + 0.05, z0 + 0.3, M('rear'), 0.01)

def reefer(xf, z0, z1):
    box(xf - 0.05, xf + 0.42, -0.95, 0.95, z0, z1, mat('reefer', '#8f99a3', 0.4, 0.4), 0.06)
    box(xf + 0.41, xf + 0.45, -0.75, 0.75, z0 + 0.15, z1 - 0.15, M('grille'), 0.02)

def build_k18(color='#e8772e', box_color='#f4f5f6', band='#1f3a5a', band2='#e8772e', cool=False):
    cab(4.75, color, '#ffffff' if color != '#ffffff' else '#1f3a5a', length=2.3, zbot=1.05, ztop=3.55, deflector=False)
    box(-4.75, 4.6, -0.55, 0.55, 0.65, 1.05, M('dark'), 0.02)
    box_body(-4.75, 2.25, box_color, band, band2)
    logo_area(-1.25, 3.0, 1.6, 1.27)
    if cool: reefer(2.25, 2.9, 3.85)
    for s in (1, -1):
        side(s, -3.0, 1.5, 0.75, 0.98, M('alu'), 1.2, t=0.06)
    wheel(3.45, 0.5, 1.02)
    wheel(-2.6, 0.5, 0.95, width=0.62)
    mudguard(-2.6, 0.5, 1.25)

def build_kue18():
    build_k18(color='#18a3a3', box_color='#f7f9fb', band='#6ec6ff', band2='#18a3a3', cool=True)

def build_sz():
    tractor(8.3, '#c0392b', '#f2f2f2')
    trailer_frame(-8.3, TF)
    tarp = mat('tarp', '#5d7486', 0, 0.8); strap = mat('strap', '#3b4b58', 0, 0.7)
    box(-8.3, TF, -1.27, 1.27, 1.35, 4.0, tarp, 0.12)
    logo_area(-1.6, 2.75, 2.0, 1.27)
    x = -8.0
    while x < TF - 0.2:
        for s in (1, -1): side(s, x, x + 0.07, 1.4, 3.92, strap, 1.27, t=0.03, bev=0)
        x += 1.15
    for s in (1, -1): side(s, -8.25, TF - 0.05, 1.35, 1.5, M('alu'), 1.27, t=0.04)

def build_kuesz():
    tractor(8.3, '#1f3a5a', '#e8772e')
    trailer_frame(-8.3, TF)
    box_body(-8.3, TF, '#f6f7f8', '#e8772e', '#1f3a5a', z0=1.35, z1=4.0)
    logo_area(-1.6, 3.15, 1.55, 1.27)
    reefer(TF, 2.45, 3.85)

def build_tank():
    tractor(8.3, '#2f8a4a', '#f2f2f2')
    trailer_frame(-8.3, TF)
    tank = mat('tank', '#cfd6dc', 0.9, 0.22)
    cyl(1.2, 12.6, (-1.65, 0, 2.55), (0, math.pi / 2, 0), tank, verts=48)
    logo_area(-5.0, 2.55, 1.1, 1.2)
    for xe in (-7.95, 4.65):
        bpy.ops.object.select_all(action='DESELECT')
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.2, location=(xe, 0, 2.55))
        o = bpy.context.active_object; o.scale = (0.32, 1, 1); finish(o, tank)
    for xr in (-6.5, -3.5, -0.5, 2.5):
        cyl(1.23, 0.1, (xr, 0, 2.55), (0, math.pi / 2, 0), M('dark'), verts=48)
    box(-6.5, 2.5, -0.32, 0.32, 3.72, 3.8, M('alu'), 0.02)
    for xd in (-4.5, -1.5, 1.2):
        cyl(0.3, 0.2, (xd, 0, 3.78), (0, 0, 0), M('alu'))
    box(-8.45, -8.38, -0.38, 0.38, 1.55, 1.95, mat('adr', '#ff7a00', 0, 0.4), 0.01)
    for s in (1, -1):
        y0, y1 = (1.17, 1.21) if s > 0 else (-1.21, -1.17)
        box(-0.4, 0.4, y0, y1, 2.2, 2.6, mat('adr', '#ff7a00', 0, 0.4), 0.01)
    box(-8.3, TF, -1.0, 1.0, 1.3, 1.45, M('dark'), 0.02)

def build_tief():
    tractor(8.3, '#6b4fa0', '#f2f2f2', door_logo=True)
    red = mat('lowbed', '#8a2b2b', 0.2, 0.5)
    box(2.4, 5.0, -1.25, 1.25, 1.2, 1.6, red, 0.04)
    rbox((1.95, 0, 1.15), (1.1, 2.5, 0.35), math.radians(-28), red, 0.03)
    box(-5.2, 1.6, -1.4, 1.4, 0.65, 0.95, red, 0.03)
    box(-8.3, -5.1, -1.25, 1.25, 0.95, 1.3, red, 0.04)
    for xw in (-6.1, -7.4):
        wheel(xw, 0.45, 0.95, width=0.6)
    for s in (1, -1):
        box(-8.38, -8.3, s * 1.0 - 0.15, s * 1.0 + 0.15, 1.05, 1.25, M('rear'), 0.01)
    # Bagger als Ladung
    yl = M('yellow')
    for s in (1, -1):
        box(-4.6, 0.6, s * 0.95 - 0.38, s * 0.95 + 0.38, 0.95, 1.6, M('tire'), 0.25)
    box(-3.7, -0.1, -1.15, 1.15, 1.6, 2.55, yl, 0.1)
    box(-4.1, -3.4, -1.1, 1.1, 1.7, 2.6, M('dark'), 0.08)
    box(-1.7, -0.2, 0.05, 1.12, 2.55, 3.85, yl, 0.08)
    box(-0.25, -0.18, 0.15, 1.02, 2.75, 3.7, M('glass'), 0.01)
    box(-1.6, -0.3, 1.11, 1.14, 2.8, 3.7, M('glass'), 0.01)
    rbox((0.75, -0.45, 3.15), (3.0, 0.45, 0.5), math.radians(-22), yl, 0.06)
    rbox((2.05, -0.45, 2.3), (1.9, 0.35, 0.4), math.radians(75), yl, 0.05)
    box(1.95, 2.85, -0.85, -0.05, 0.98, 1.6, M('dark'), 0.06)

TF = 5.15  # Vorderkante Auflieger
BUILDERS = {'tr': build_tr, 'p75': build_p75, 'k18': build_k18, 'kue18': build_kue18,
            'sz': build_sz, 'kuesz': build_kuesz, 'tank': build_tank, 'tief': build_tief}

# ---------------------------------------------------------------- Szene
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try: sc.view_settings.view_transform = 'Standard'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 16 if QUICK else 48
    except Exception: pass
    w = bpy.data.worlds.new('Welt'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (0.62, 0.68, 0.78, 1); bg.inputs['Strength'].default_value = 0.55
    sun = bpy.data.objects.new('Sonne', bpy.data.lights.new('Sonne', 'SUN'))
    sun.data.energy = 2.6; sun.data.angle = math.radians(8)
    sun.rotation_euler = (math.radians(48), 0, math.radians(-35))
    sc.collection.objects.link(sun)
    fill = bpy.data.objects.new('Fill', bpy.data.lights.new('Fill', 'SUN'))
    fill.data.energy = 0.7; fill.rotation_euler = (math.radians(65), 0, math.radians(150))
    sc.collection.objects.link(fill)
    return sc

def make_cam(sc, ortho=False):
    cam = bpy.data.objects.new('Kamera', bpy.data.cameras.new('Kamera'))
    sc.collection.objects.link(cam); sc.camera = cam
    if ortho: cam.data.type = 'ORTHO'
    else: cam.data.lens = 50
    return cam

def look_at(obj, target):
    from mathutils import Vector
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def build(tid):
    PARTS.clear(); WHEELS.clear(); LOGO_AREAS.clear(); CAB.clear()
    BUILDERS[tid]()
    root = bpy.data.objects.new('LKW_' + tid, None)
    bpy.context.scene.collection.objects.link(root)
    for p in PARTS: p.parent = root
    xs = []
    for p in PARTS:
        for c in p.bound_box:
            xs.append((p.matrix_world @ __import__('mathutils').Vector(c)).x)
    return root, min(xs), max(xs)

def save_sheet(paths, out_path):
    rows = math.ceil(len(paths) / COLS)
    sheet = np.zeros((rows * FH, COLS * FW, 4), dtype=np.float32)
    for i, p in enumerate(paths):
        img = bpy.data.images.load(p)
        a = np.array(img.pixels[:], dtype=np.float32).reshape(FH, FW, 4)[::-1]
        r, c = divmod(i, COLS)
        sheet[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW] = a
        bpy.data.images.remove(img)
    out = bpy.data.images.new('sheet', COLS * FW, rows * FH, alpha=True)
    out.pixels.foreach_set(sheet[::-1].ravel())
    out.filepath_raw = out_path; out.file_format = 'PNG'; out.save()
    bpy.data.images.remove(out)

def render_type(tid):
    sc = setup()
    root, xmin, xmax = build(tid)
    length = xmax - xmin
    root.location.x = -(xmin + xmax) / 2
    # --- Seitenansicht (ohne Räder)
    cam = make_cam(sc, ortho=True)
    cam.data.ortho_scale = SIDE_W / PXM
    cam.location = (0, -40, SIDE_CZ); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = SIDE_W, SIDE_H
    for p in PARTS:
        if p.name.startswith('Wheel'): p.hide_render = True
    sc.render.filepath = os.path.join(OUT, f'{tid}_side.png')
    bpy.ops.render.render(write_still=True)
    paint_only(True)
    sc.render.filepath = os.path.join(OUT, f'{tid}_side_paint.png')
    bpy.ops.render.render(write_still=True)
    paint_only(False)
    for p in PARTS: p.hide_render = False
    off = root.location.x
    def side_px(x, z): return [round(SIDE_W / 2 + (x + off) * PXM, 1), round(SIDE_H / 2 + (SIDE_CZ - z) * PXM, 1)]
    side_logo = None
    if LOGO_AREAS:
        xc, zc, sz, w = LOGO_AREAS[0]; h = sz / 2      # Seite −y, von außen gesehen zeigt „rechts“ nach +x
        side_logo = side_px(xc - h, zc + h) + side_px(xc + h, zc + h) + side_px(xc - h, zc - h)
    side = {'w': SIDE_W, 'h': SIDE_H, 'pxm': PXM, 'groundY': SIDE_H / 2 + SIDE_CZ * PXM,
            'x0': round(SIDE_W / 2 + (xmin + off) * PXM), 'x1': round(SIDE_W / 2 + (xmax + off) * PXM),
            'wheels': [{'x': round(SIDE_W / 2 + (x + off) * PXM, 1), 'y': round(SIDE_H / 2 + (SIDE_CZ - r) * PXM, 1), 'r': round(r * PXM, 1)} for x, r in WHEELS], 'logo': side_logo}
    # --- Drehansicht
    sc.render.resolution_x, sc.render.resolution_y = FW, FH
    cam.data.type = 'PERSP'; cam.data.lens = 50
    dist = 1.75 * length + 1.5
    el = math.radians(17)
    cam.location = (0, -dist * math.cos(el), dist * math.sin(el) + 1.6)
    look_at(cam, (0, 0, 1.7))
    paths, ppaths, logos = [], [], []
    n = 4 if QUICK else FRAMES
    for i in range(n):
        root.rotation_euler.z = 2 * math.pi * i / FRAMES
        bpy.context.view_layer.update()
        p = os.path.join(TMP, f'{tid}_{i:02d}.png')
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        paths.append(p)
        paint_only(True)
        pp = os.path.join(TMP, f'{tid}_{i:02d}_paint.png')
        sc.render.filepath = pp
        bpy.ops.render.render(write_still=True)
        ppaths.append(pp)
        paint_only(False)
        logos.append(logo_quad(sc, cam, root))
    save_sheet(paths, os.path.join(OUT, f'{tid}_turn.png'))
    save_sheet(ppaths, os.path.join(OUT, f'{tid}_paint.png'))
    return {'frames': FRAMES, 'cols': COLS, 'fw': FW, 'fh': FH, 'thumb': 31, 'length': round(length, 2), 'side': side,
            'paint': PAINT['default'], 'logo': logos}

# Nur-Lack-Durchgang: alles andere wird „Holdout“ (verdeckt, aber unsichtbar)
HOLD = {}
def holdout_mat():
    m = bpy.data.materials.get('holdout')
    if m: return m
    m = bpy.data.materials.new('holdout')
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nd)
    out = [nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL'][0]
    h = nt.nodes.new('ShaderNodeHoldout')
    nt.links.new(h.outputs[0], out.inputs['Surface'])
    HOLD['m'] = m
    return m
SAVED = {}
def paint_only(on):
    hm = holdout_mat()
    for o in PARTS:
        if on:
            SAVED[o.name] = [s.material for s in o.material_slots]
            for s in o.material_slots:
                if not s.material or s.material.name != 'paint': s.material = hm
        else:
            for s, m in zip(o.material_slots, SAVED.get(o.name, [])): s.material = m
    if not on: SAVED.clear()

def logo_quad(sc, cam, root):
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    if not LOGO_AREAS: return None
    xc, zc, sz, w = LOGO_AREAS[0]; h = sz / 2
    M = root.matrix_world
    best = None
    for s in (1, -1):
        c = M @ Vector((xc, s * (w + 0.02), zc))
        nrm = (M.to_3x3() @ Vector((0, s, 0))).normalized()
        facing = nrm.dot((cam.location - c).normalized())
        if facing < 0.12: continue
        right = -s     # von außen gesehen: Seite +y → rechts = −x, Seite −y → rechts = +x
        pts = []
        for dx, dz in ((-h, h), (h, h), (-h, -h)):
            v = world_to_camera_view(sc, cam, M @ Vector((xc + right * dx, s * (w + 0.02), zc + dz)))
            pts += [round(v.x * FW, 1), round((1 - v.y) * FH, 1)]
        if not best or facing > best[0]: best = (facing, pts)
    return best[1] if best else None

def render_wheel():
    sc = setup()
    PARTS.clear(); WHEELS.clear()
    wheel(0, 0.5, 0.0)
    for p in PARTS:
        if p.location.y > 0: p.hide_render = True
    cam = make_cam(sc, ortho=True); cam.data.ortho_scale = 1.04
    cam.location = (0, -10, 0.5); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x = sc.render.resolution_y = 256
    sc.render.filepath = os.path.join(OUT, 'wheel.png')
    bpy.ops.render.render(write_still=True)

def render_hero():
    sc = setup()
    placed = [('sz', (0.5, 2.5), -28), ('k18', (-11.5, -4.5), -28), ('tr', (9.5, -7.5), -28)]
    for tid, (x, y), rot in placed:
        root, xmin, xmax = build(tid)
        root.location = (x - (xmin + xmax) / 2 * math.cos(math.radians(rot)), y, 0)
        root.rotation_euler.z = math.radians(rot)
    cam = make_cam(sc); cam.data.lens = 35
    cam.location = (0, -36, 10.5); look_at(cam, (-0.5, -2, 1.4))
    sc.render.resolution_x, sc.render.resolution_y = (800, 320) if QUICK else (1600, 640)
    sc.render.filepath = os.path.join(OUT, 'hero.png')
    bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- Titelbild (Szene)
def emit_mat(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nd)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*lin(color), 1); e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], [nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
    return m

def sky_mat():
    m = bpy.data.materials.new('Himmel'); m.use_nodes = True
    nt = m.node_tree
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nd)
    out = [nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL'][0]
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB'); em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs['Surface'])
    em.inputs['Strength'].default_value = 1.0
    cr = ramp.color_ramp
    stops = [(0.49, '#fff0c2'), (0.505, '#ffd27f'), (0.53, '#ffab5e'), (0.58, '#f78b6b'), (0.66, '#b986b8'), (0.78, '#5f8fd6'), (1.0, '#2a5aa8')]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*lin(stops[0][1]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*lin(stops[-1][1]), 1)
    for p, c in stops[1:-1]:
        el = cr.elements.new(p); el.color = (*lin(c), 1)
    return m

def only_camera(o):
    for a in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter'):
        try: setattr(o, a, False)
        except Exception: pass

def prim(kind, loc, scale, m, rot=(0, 0, 0), **kw):
    if kind == 'cube': kw.setdefault('size', 1)   # Würfel 1 m groß, dann ist scale = echte Maße
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.scale = scale; o.data.materials.append(m)
    return o

def render_title():
    import random
    from mathutils import Vector
    rnd = random.Random(7)
    sc = setup()
    sc.render.film_transparent = False
    try: sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'Medium High Contrast'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 16 if QUICK else 64
    except Exception: pass
    # Licht: tiefe Abendsonne von links hinten, warme Aufhellung von vorn
    for o in list(sc.collection.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    w = sc.world.node_tree.nodes.get('Background')
    w.inputs['Color'].default_value = (*lin('#ffd9b0'), 1); w.inputs['Strength'].default_value = 0.45
    sunpos = Vector((-1000, -170, 270))   # Licht: ca. 15° hoch, leicht links hinter der Kolonne
    discpos = Vector((-1000, -95, 92))  # sichtbare Sonnenscheibe tief am Horizont
    sun = bpy.data.objects.new('Sonne', bpy.data.lights.new('Sonne', 'SUN'))
    sun.data.energy = 4.5; sun.data.color = lin('#ffd29a'); sun.data.angle = math.radians(3)
    sun.rotation_euler = (Vector((0, 0, 0)) - sunpos).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(sun)
    fill = bpy.data.objects.new('Fill', bpy.data.lights.new('Fill', 'AREA'))
    fill.data.energy = 9000; fill.data.size = 14; fill.data.color = lin('#ffe8cf')
    fill.location = (30, -16, 9); fill.rotation_euler = (Vector((-4, 0, 1.5)) - fill.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(fill)
    # Himmel, Sonne, Wolken
    sky = prim('uv_sphere', (0, 0, 0), (1500, 1500, 1500), sky_mat(), segments=48, ring_count=24)
    bpy.ops.object.shade_smooth(); only_camera(sky)
    sd = prim('uv_sphere', tuple(discpos * 1.25), (40, 40, 40), emit_mat('Sonnenscheibe', '#ffe9a8', 3), segments=32, ring_count=16); only_camera(sd)
    cloud_m = emit_mat('Wolke', '#ffe0c4', 1.0)
    cloud_m2 = emit_mat('Wolke2', '#ffc09a', 1.0)
    for i in range(14):
        ang = math.radians(rnd.uniform(140, 235)); dist = rnd.uniform(700, 1100)
        cx, cy, cz = math.cos(ang) * dist, math.sin(ang) * dist, rnd.uniform(140, 330)
        for k in range(rnd.randint(3, 5)):
            o = prim('uv_sphere', (cx + rnd.uniform(-60, 60), cy + rnd.uniform(-60, 60), cz + rnd.uniform(-8, 10)),
                     (rnd.uniform(40, 90), rnd.uniform(40, 90), rnd.uniform(9, 16)), cloud_m if cz > 220 else cloud_m2, segments=24, ring_count=12)
            bpy.ops.object.shade_smooth(); only_camera(o)
    # Boden, Hügel
    grass = mat('gras', '#6a9a3c', 0, 0.9)
    prim('plane', (0, 0, 0), (1400, 1400, 1), grass)
    for i in range(16):
        ang = math.radians(rnd.uniform(130, 250)); dist = rnd.uniform(380, 820)
        x, y = math.cos(ang) * dist, math.sin(ang) * dist
        if abs(y) < 60 and x < 0: y += 140 * (1 if rnd.random() < 0.5 else -1)
        far = (dist - 380) / 440
        col = ['#5f8f3a', '#6e9845', '#7c9f5a', '#8aa77a'][min(3, int(far * 4))]
        o = prim('uv_sphere', (x, y, -20), (rnd.uniform(120, 260), rnd.uniform(90, 200), rnd.uniform(45, 85)), mat('huegel%d' % i, col, 0, 0.95), segments=32, ring_count=16)
        bpy.ops.object.shade_smooth()
    # Autobahn (Fahrtrichtung +x, rechts fahren = Spur y = -2)
    asph = mat('asphalt', '#3b3e44', 0, 0.75); stripe = mat('streifen', '#f2f2ee', 0, 0.5)
    prim('cube', (-300, 5, 0.02), (700, 21, 0.04), asph)
    prim('cube', (-300, -6.2, 0.03), (700, 2.6, 0.06), mat('bankett', '#8d8a7c', 0, 0.9))
    for y in (-3.85, 3.85, 6.15, 13.85):
        prim('cube', (-300, y, 0.05), (700, 0.18, 0.02), stripe)
    for y in (0.0, 10.0):
        for k in range(46):
            prim('cube', (40 - k * 15, y, 0.05), (6, 0.15, 0.02), stripe)
    # Leitplanken
    alu = M('alu')
    for y in (5.0,):
        prim('cube', (-300, y, 0.65), (700, 0.08, 0.32), alu)
        for k in range(70):
            prim('cube', (40 - k * 4, y, 0.35), (0.1, 0.1, 0.7), M('dark'))
    # Bäume
    leaf = [mat('laub1', '#3f7a35', 0, 0.85), mat('laub2', '#4d8a3a', 0, 0.85), mat('laub3', '#2f6a3a', 0, 0.85)]
    trunk = mat('stamm', '#6b4a2b', 0, 0.9)
    n = 0
    while n < 170:
        x = rnd.uniform(-420, 60); y = rnd.uniform(-90, 110)
        if -12 < y < 22: continue
        if x > -25 and -40 < y < 0: continue
        hgt = rnd.uniform(6, 12)
        prim('cylinder', (x, y, hgt * 0.15), (0.3, 0.3, hgt * 0.15), trunk, vertices=8)
        if rnd.random() < 0.55:
            prim('cone', (x, y, hgt * 0.62), (hgt * 0.28, hgt * 0.28, hgt * 0.5), rnd.choice(leaf), vertices=10)
        else:
            o = prim('ico_sphere', (x, y, hgt * 0.6), (hgt * 0.34, hgt * 0.34, hgt * 0.4), rnd.choice(leaf), subdivisions=2)
        n += 1
    # Büsche und Blumen im Vordergrund links
    bush = [mat('busch1', '#4f8a3a', 0, 0.9), mat('busch2', '#5e9a42', 0, 0.9)]
    flow = [mat('blume1', '#f2c94c', 0, 0.6), mat('blume2', '#e86a5a', 0, 0.6), mat('blume3', '#f4f4f4', 0, 0.6)]
    for i in range(26):
        x = rnd.uniform(-70, -14); y = rnd.uniform(-42, -13)
        r = rnd.uniform(0.8, 2.2)
        prim('ico_sphere', (x, y, r * 0.5), (r, r * 1.1, r * 0.75), rnd.choice(bush), subdivisions=2)
    for i in range(160):
        x = rnd.uniform(-30, 14); y = rnd.uniform(-30, -10.5)
        prim('ico_sphere', (x, y, 0.18), (0.16, 0.16, 0.16), rnd.choice(flow), subdivisions=1)
    # Windräder auf den Hügeln
    wm = mat('windrad', '#f4f4f2', 0, 0.4)
    for (x, y, z) in ((-520, -180, 40), (-610, -120, 52), (-470, 210, 30), (-700, 120, 60)):
        prim('cylinder', (x, y, z + 35), (1.4, 1.4, 35), wm, vertices=16)
        prim('cube', (x + 1.5, y, z + 71), (4, 1.8, 1.8), wm)
        for b in range(3):
            a = math.radians(rnd.uniform(0, 120) + b * 120)
            o = prim('cube', (x + 4, y + math.cos(a) * 7, z + 71 + math.sin(a) * 7), (0.4, 1.0, 14), wm)
            o.rotation_euler = (a - math.pi / 2, 0, 0)
    # LKW-Kolonne mit echten Farben
    convoy = [('sz', 0, -2, '#e8772e'), ('k18', -24, -2, '#2f7fd1'), ('kuesz', -44, -2, '#c0392b'), ('tank', -76, -2, '#2f8a4a'), ('tr', -40, 10, '#f2b705', True)]
    for item in convoy:
        tid, xf, y, col = item[:4]; back = len(item) > 4
        root, xmin, xmax = build(tid)
        pm = mat('lack_' + tid, col, 0.25, 0.28)
        for p in PARTS:
            for sl in p.material_slots:
                if sl.material and sl.material.name == 'paint': sl.material = pm
        if back:
            root.rotation_euler.z = math.pi; root.location = (xf + xmax, y, 0)
        else:
            root.location = (xf - xmax, y, 0)
        if tid == 'sz':
            for s in (1, -1):
                sp = bpy.data.objects.new('Scheinwerfer', bpy.data.lights.new('Scheinwerfer', 'SPOT'))
                sp.data.energy = 900; sp.data.color = lin('#fff1cc'); sp.data.spot_size = math.radians(55); sp.data.spot_blend = 0.6
                sp.location = (xf + 0.3, y + s * 0.95, 1.2); sp.rotation_euler = (0, math.radians(100), 0)
                sc.collection.objects.link(sp)
    # Kamera: tief am Fahrbahnrand, die Kolonne kommt auf uns zu
    cam = make_cam(sc); cam.data.lens = 28; cam.data.clip_end = 6000
    cam.location = (19, -8.2, 2.4); look_at(cam, (-14, -6.5, 5.0))
    sc.render.resolution_x, sc.render.resolution_y = (960, 400) if QUICK else (1920, 800)
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.color_mode = 'RGB'
    try: sc.render.image_settings.quality = 88
    except Exception: pass
    sc.render.filepath = os.path.join(OUT, 'title.jpg')
    bpy.ops.render.render(write_still=True)

# Nur Ankerpunkte für den LKW-Schmuck berechnen (ohne zu rendern): pro Drehbild
#  h = [x, y, Pixel pro Meter] der Dachmitte, e = Scheinwerfer, g = Grill, w = Scheibe (nur wenn die Front zur Kamera zeigt)
def deco_type(tid):
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    sc = setup()
    root, xmin, xmax = build(tid)
    length = xmax - xmin
    root.location.x = -(xmin + xmax) / 2
    sc.render.resolution_x, sc.render.resolution_y = FW, FH
    cam = make_cam(sc, ortho=False)
    cam.data.type = 'PERSP'; cam.data.lens = 50
    dist = 1.75 * length + 1.5
    el = math.radians(17)
    cam.location = (0, -dist * math.cos(el), dist * math.sin(el) + 1.6)
    look_at(cam, (0, 0, 1.7))
    def px(M, p):
        v = world_to_camera_view(sc, cam, M @ Vector(p))
        return [round(v.x * FW, 1), round((1 - v.y) * FH, 1)]
    frames = []
    for i in range(FRAMES):
        root.rotation_euler.z = 2 * math.pi * i / FRAMES
        bpy.context.view_layer.update()
        M = root.matrix_world
        hp = px(M, CAB['hat']); up = px(M, (CAB['hat'][0], CAB['hat'][1], CAB['hat'][2] + 1))
        fr = {'h': hp + [round(math.hypot(up[0] - hp[0], up[1] - hp[1]), 1)]}
        c = M @ Vector(CAB['gr']); nrm = (M.to_3x3() @ Vector((1, 0, 0))).normalized()
        facing = nrm.dot((cam.location - c).normalized())
        if facing > 0.15:
            fr['e'] = [px(M, CAB['l1']), px(M, CAB['l2'])]; fr['g'] = px(M, CAB['gr']); fr['w'] = px(M, CAB['ws'])
        frames.append(fr)
    off = root.location.x
    side = [round(SIDE_W / 2 + (CAB['hat'][0] + off) * PXM, 1), round(SIDE_H / 2 + (SIDE_CZ - CAB['hat'][2]) * PXM, 1), PXM]
    return frames, side

manifest_path = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
types = ONLY or list(BUILDERS)
for tid in [t for t in types if t in BUILDERS]:
    manifest[tid] = render_type(tid)
    print('FERTIG', tid, flush=True)
if not ONLY or 'wheel' in ONLY: render_wheel()
if not ONLY or 'hero' in ONLY: render_hero()
if 'title' in ONLY: render_title()
if 'deco' in ONLY:
    for tid in BUILDERS:
        if tid not in manifest: continue
        manifest[tid]['deco'], manifest[tid]['side']['hat'] = deco_type(tid)
        print('SCHMUCK', tid, flush=True)
json.dump(manifest, open(manifest_path, 'w'), indent=1)
with open(os.path.join(OUT, 'manifest.js'), 'w', encoding='utf-8') as f:
    f.write('// automatisch erzeugt von blender/trucks.py\nconst TRUCK_ART = ' + json.dumps(manifest) + ';\n')
print('ALLES FERTIG', flush=True)
