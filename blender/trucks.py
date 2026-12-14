# =====================================================================
#  Wolters Trucking – LKW-Modelle in Blender bauen und rendern (Version 2)
#  Aufruf:  blender -b --factory-startup --python trucks.py -- <ausgabeordner> [was ...] [--quick]
#    was = LKW-Typen (tr p75 k18 …)  → Drehansicht, Lack-Maske, Seitenansicht
#          deco [typen]              → Schmuck-Ebenen (3D) für alle Drehbilder + Seitenansicht
#          icons                     → kleine Bilder der Schmuckstücke fürs Auswahlfenster
#          wheel / hero / title      → Rad, Zeitungsbild, Titelbild
#          merge                     → Teilergebnisse zu manifest.json / manifest.js zusammenfügen
#  Jeder Lauf schreibt seine Daten nach <out>/_frag, „merge“ baut daraus das Manifest.
# =====================================================================
import bpy, math, os, sys, json
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bau
from bau import *
import deko

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
QUICK = '--quick' in argv
ARGS = [a for a in argv[1:] if not a.startswith('--')]
os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(OUT, '_tmp'); os.makedirs(TMP, exist_ok=True)
FRAG = os.path.join(OUT, '_frag'); os.makedirs(FRAG, exist_ok=True)
DECO_DIR = os.path.join(OUT, 'deco'); os.makedirs(DECO_DIR, exist_ok=True)

FRAMES, COLS = 36, 6
FW, FH = 400, 260
# Testhilfen: --frames=31,33  nur diese Drehbilder;  --scale=2  doppelt so groß
FSEL = next(([int(x) for x in a.split('=')[1].split(',')] for a in argv if a.startswith('--frames=')), None)
SCALE = next((float(a.split('=')[1]) for a in argv if a.startswith('--scale=')), 1)
FW, FH = int(FW * SCALE), int(FH * SCALE)
KSEL = next((a.split('=')[1].split(',') for a in argv if a.startswith('--keys=')), None)
def frame_list(): return FSEL if FSEL else (list(range(4)) if QUICK else list(range(FRAMES)))
SIDE_W, SIDE_H, PXM, SIDE_CZ = 1800, 520, 100, 2.4

PARTS = bau.PARTS
PAINT = {'default': '#e8772e'}   # Lack: ein gemeinsames, helles Material, das im Spiel eingefärbt wird
LOGO_AREAS = []                  # (x-Mitte, z-Mitte, Größe, halbe Breite) – Logo auf beiden Seiten
CAB = {}                         # Ankerpunkte für den Schmuck
WHEELS = []

def paint_mat(default):
    PAINT['default'] = default
    return mat('paint', '#c4c9ce', 0.15, 0.28, coat=0.6)
def logo_area(xc, zc, size, w):
    LOGO_AREAS.append((xc, zc, size, w))

def side(s, x0, x1, z0, z1, m, w, t=0.035, bev=0.01):
    """flaches Teil auf der linken (s=+1) oder rechten (s=-1) Seitenwand bei y=±w"""
    y0, y1 = (w - 0.01, w + t) if s > 0 else (-w - t, -w + 0.01)
    return box(x0, x1, y0, y1, z0, z1, m, bev)

# ---------------------------------------------------------------- Räder
def wheel(x, r, ys, width=0.42, name='Wheel'):
    WHEELS.append((x, r))
    for s in (1, -1):
        y = s * ys; yo = y + s * (width / 2)
        cyl(r, width, (x, y, r), (math.pi / 2, 0, 0), M('tire'), verts=56, bev=r * 0.2, seg=4, name=name)
        cyl(r * 0.63, 0.06, (x, yo - s * 0.05, r), (math.pi / 2, 0, 0), M('rim'), verts=48, bev=0.01, name=name)
        cyl(r * 0.5, 0.07, (x, yo - s * 0.06, r), (math.pi / 2, 0, 0), M('steel'), verts=48, name=name)
        for k in range(8):
            a = k * 2 * math.pi / 8 + 0.2
            cyl(r * 0.07, 0.08, (x + math.cos(a) * r * 0.42, yo - s * 0.05, r + math.sin(a) * r * 0.42), (math.pi / 2, 0, 0), M('tire'), verts=12, name=name)
        cyl(r * 0.24, 0.1, (x, yo - s * 0.04, r), (math.pi / 2, 0, 0), M('steel'), verts=32, bev=0.01, name=name)
        for k in range(10):
            a = k * 2 * math.pi / 10
            cyl(r * 0.03, 0.12, (x + math.cos(a) * r * 0.17, yo - s * 0.04, r + math.sin(a) * r * 0.17), (math.pi / 2, 0, 0), M('bolt'), verts=6, name=name)
        cyl(r * 0.09, 0.14, (x, yo - s * 0.04, r), (math.pi / 2, 0, 0), M('chrome'), verts=24, name=name)

def fender(x, r, w, inner=0.62, m=None):
    for s in (1, -1):
        y0, y1 = sorted((s * inner, s * w))
        arc_prism(x, r, r + 0.07, r + 0.14, 0, 180, y0, y1, m or M('plastic'))

def mudflap(x, w, inner=0.65, z1=0.75):
    for s in (1, -1):
        y0, y1 = sorted((s * inner, s * w))
        box(x - 0.025, x + 0.025, y0, y1, 0.18, z1, M('plastic'), 0.01)

def rear_set(x0, z=0.62, w=1.12, plate=True):
    """Unterfahrschutz, Rückleuchten, Kennzeichen am Heck (x0 = Hinterkante)"""
    box(x0 - 0.12, x0 + 0.04, -w + 0.05, w - 0.05, z - 0.18, z - 0.02, M('dark'), 0.02)
    for s in (1, -1):
        box(x0 + 0.02, x0 + 0.3, s * 0.75 - 0.06, s * 0.75 + 0.06, z - 0.1, z + 0.45, M('dark'), 0.01)
        y0, y1 = sorted((s * 0.55, s * (w - 0.02)))
        box(x0 - 0.14, x0 - 0.02, y0, y1, z, z + 0.2, M('plastic'), 0.02)
        for k, (a, b, mm) in enumerate(((0.58, 0.8, 'rear'), (0.82, 0.94, 'orange_l'), (0.96, 1.05, 'lens'))):
            ya, yb = sorted((s * a, s * min(b, w - 0.05)))
            box(x0 - 0.16, x0 - 0.13, ya, yb, z + 0.04, z + 0.16, M(mm), 0.01)
    if plate:
        box(x0 - 0.16, x0 - 0.13, -0.26, 0.26, z + 0.02, z + 0.14, M('plate'), 0.01)
        box(x0 - 0.17, x0 - 0.155, -0.26, -0.21, z + 0.02, z + 0.14, M('euro'), 0.0)

# ---------------------------------------------------------------- Fahrerhaus
def cab(xf, color, accent, L=2.4, W=2.5, zbot=1.15, ztop=3.75, roof=None, wheel_x=None):
    """Frontlenker-Fahrerhaus. roof='high' = Hochdach"""
    w = W / 2
    pm = paint_mat(color)
    am = mat('acc_' + accent, accent, 0.1, 0.35, coat=0.5)
    zb = zbot + 1.15                                       # Brüstung: hier beginnt die Frontscheibe
    xs = lambda z: xf + 0.03 - (z - zb) * 0.19 / (ztop - 0.06 - zb)   # Scheibenschräge
    shell = prism([(xf - L, zbot), (xf, zbot), (xf + 0.03, zb), (xf - 0.16, ztop - 0.06), (xf - 0.36, ztop), (xf - L, ztop)],
                  -w, w, pm, bev=0.12, seg=4, name='Kabine')
    cut(shell, (xf - 1.45, xf + 0.6, -w + 0.1, w - 0.1, zb, ztop - 0.15), M('interior'))         # Innenraum + Frontscheibe
    cut(shell, (xf - 1.28, xf - 0.3, -w - 0.2, w + 0.2, zb + 0.08, ztop - 0.32), M('interior'))  # Seitenfenster
    # Frontscheibe
    z0, z1 = zb, ztop - 0.15
    prism([(xs(z0) - 0.035, z0), (xs(z0) - 0.005, z0), (xs(z1) - 0.005, z1), (xs(z1) - 0.035, z1)], -w + 0.1, w - 0.1, M('glass'), name='Scheibe')
    for s in (1, -1):
        y0, y1 = sorted((s * (w - 0.07), s * (w - 0.04)))
        box(xf - 1.28, xf - 0.3, y0, y1, zb + 0.08, ztop - 0.32, M('sglass'), 0, name='Seitenscheibe')
    # Innenraum: Armaturenbrett, Lenkrad, Sitze
    box(xf - 0.62, xs(zb + 0.18) - 0.04, -w + 0.11, w - 0.11, zb - 0.02, zb + 0.16, M('interior'), 0.05)
    torus(0.22, 0.03, (xf - 0.7, w * 0.45, zb + 0.42), (0, math.radians(-62), 0), M('plastic'))
    for s in (1, -1):
        box(xf - 1.42, xf - 1.22, s * w * 0.45 - 0.27, s * w * 0.45 + 0.27, zb - 0.02, zb + 0.75, M('seat'), 0.08)
        box(xf - 1.40, xf - 1.26, s * w * 0.45 - 0.15, s * w * 0.45 + 0.15, zb + 0.8, zb + 1.02, M('seat'), 0.05)
    # Sonnenblende, Scheibenwischer
    box(xf - 0.42, xf + 0.04, -w + 0.06, w - 0.06, ztop - 0.13, ztop - 0.03, pm, 0.03)
    for s in (0.5, -0.38):
        rbox((xs(zb + 0.07) + 0.02, s * w, zb + 0.07), (0.025, w * 0.8, 0.025), (math.radians(8), 0, 0), M('plastic'), 0.005)
    # Kühlergrill mit Chromleisten
    box(xf - 0.03, xf + 0.035, -0.82, 0.82, zbot + 0.46, zb - 0.1, M('grille'), 0.03)
    for k in range(4):
        z = zbot + 0.56 + k * 0.15
        box(xf + 0.02, xf + 0.055, -0.78, 0.78, z, z + 0.045, M('chrome'), 0.012)
    # Scheinwerfer + Blinker
    for s in (1, -1):
        ya, yb = sorted((s * (w - 0.6), s * (w - 0.08)))
        box(xf - 0.06, xf + 0.06, ya, yb, zbot + 0.07, zbot + 0.41, M('plastic'), 0.05)
        ya, yb = sorted((s * (w - 0.55), s * (w - 0.27)))
        box(xf + 0.04, xf + 0.075, ya, yb, zbot + 0.12, zbot + 0.36, M('light'), 0.025)
        ya, yb = sorted((s * (w - 0.24), s * (w - 0.12)))
        box(xf + 0.04, xf + 0.07, ya, yb, zbot + 0.14, zbot + 0.34, M('orange_l'), 0.015)
    # Stoßstange, Nebelscheinwerfer, Kennzeichen
    box(xf - 0.25, xf + 0.15, -w - 0.01, w + 0.01, zbot - 0.42, zbot + 0.05, M('plastic'), 0.07)
    for s in (1, -1):
        cyl(0.075, 0.05, (xf + 0.15, s * (w - 0.38), zbot - 0.2), (0, math.pi / 2, 0), M('lens'), verts=24)
    box(xf + 0.15, xf + 0.17, -0.27, 0.27, zbot - 0.36, zbot - 0.22, M('plate'), 0.005)
    box(xf + 0.165, xf + 0.18, -0.27, -0.215, zbot - 0.36, zbot - 0.22, M('euro'), 0.0)
    # Türen: Fugen, Griff, Spiegel, Einstieg, Zierstreifen
    for s in (1, -1):
        yo = s * (w + 0.004); ya, yb = sorted((yo, yo + s * 0.006))
        for (x0, x1, z0_, z1_) in ((xf - 1.35, xf - 1.335, zbot + 0.05, ztop - 0.22), (xf - 0.24, xf - 0.225, zbot + 0.05, ztop - 0.22),
                                   (xf - 1.35, xf - 0.225, zbot + 0.05, zbot + 0.065)):
            box(x0, x1, ya, yb, z0_, z1_, M('grille'), 0)
        ya, yb = sorted((s * w, s * (w + 0.035)))
        box(xf - 1.22, xf - 1.02, ya, yb, zbot + 0.98, zbot + 1.03, M('chrome'), 0.01)
        ya, yb = sorted((s * (w + 0.005), s * (w + 0.012)))
        box(xf - L + 0.12, xf - 0.26, ya, yb, zbot + 0.62, zbot + 0.72, am, 0.0)
        # Spiegel am Arm
        ya, yb = sorted((s * (w - 0.05), s * (w + 0.3)))
        box(xf - 0.33, xf - 0.27, ya, yb, ztop - 0.62, ztop - 0.57, M('plastic'), 0.01)
        box(xf - 0.33, xf - 0.27, ya, yb, zb - 0.05, zb, M('plastic'), 0.01)
        ya, yb = sorted((s * (w + 0.2), s * (w + 0.4)))
        box(xf - 0.38, xf - 0.24, ya, yb, zb - 0.2, ztop - 0.5, M('plastic'), 0.04)
        box(xf - 0.395, xf - 0.38, ya, yb, zb - 0.15, ztop - 0.55, M('chrome'), 0.0)
        # Einstieg vor dem Vorderrad
        ya, yb = sorted((s * (w - 0.42), s * (w + 0.0)))
        box(xf - 0.68, xf - 0.26, ya, yb, zbot - 0.9, zbot, M('plastic'), 0.04)
        for z in (zbot - 0.45, zbot - 0.82):
            ya, yb = sorted((s * (w - 0.36), s * (w + 0.03)))
            box(xf - 0.64, xf - 0.3, ya, yb, z, z + 0.04, M('alu'), 0.01)
    # Dach
    if roof == 'high':
        hz = ztop + 0.6
        prism([(xf - L + 0.01, ztop - 0.05), (xf - 0.42, ztop - 0.05), (xf - 1.0, hz), (xf - L + 0.01, hz)], -w + 0.03, w - 0.03, pm, bev=0.16, seg=4, name='Hochdach')
        mx = xf - 0.98; mz = hz
        CAB.update(hat=(xf - (L + 1.0) / 2 - 0.05, 0, hz), roofw=W - 0.2)
    else:
        mx = xf - 0.4; mz = ztop
        CAB.update(hat=(xf - L / 2 - 0.15, 0, ztop), roofw=W - 0.25)
    for k in range(5):
        yy = (k - 2) * 0.3
        box(mx - 0.08, mx + 0.04, yy - 0.06, yy + 0.06, mz - 0.01, mz + 0.06, M('orange_l'), 0.01)
    # Kotflügel über dem Vorderrad
    if wheel_x is not None:
        fender(wheel_x, 0.52 if W > 2.4 else 0.45, w + 0.01, inner=w - 0.45)
    CAB.update(l1=(xf + 0.075, w - 0.41, zbot + 0.24), l2=(xf + 0.075, -(w - 0.41), zbot + 0.24),
               gr=(xf + 0.055, 0, (zbot + 0.46 + zb - 0.1) / 2), dash=(xf - 0.5, -w * 0.42, zb + 0.16),
               es=1.0, ms=1.0 if W > 2.4 else 0.85, fs=1.3 if W > 2.4 else 1.15)

def tractor(xf, color, accent, door_logo=False):
    cab(xf, color, accent, L=2.4, zbot=1.15, ztop=3.75, roof='high', wheel_x=xf - 1.3)
    if door_logo: logo_area(xf - 0.8, 2.75, 0.8, 1.25)
    for s in (1, -1):
        box(xf - 6.2, xf - 0.3, s * 0.45 - 0.07, s * 0.45 + 0.07, 0.72, 1.08, M('dark'), 0.02)
    box(xf - 6.28, xf - 6.12, -0.6, 0.6, 0.7, 1.1, M('dark'), 0.02)
    # Tank (rechts), Batteriekasten + Lufttanks (links)
    cyl(0.34, 1.35, (xf - 3.0, -0.98, 0.92), (0, math.pi / 2, 0), M('alu'), verts=40, bev=0.06)
    for dx in (-0.45, 0.45):
        cyl(0.355, 0.06, (xf - 3.0 + dx, -0.98, 0.92), (0, math.pi / 2, 0), M('dark'), verts=40)
    cyl(0.07, 0.08, (xf - 2.55, -0.98, 1.28), (0, 0, 0), M('chrome'), verts=16)
    box(xf - 3.65, xf - 2.55, 0.62, 1.2, 0.55, 1.12, M('plastic'), 0.06)
    if True:
        cyl(0.16, 0.9, (xf - 3.1, 0.95, 0.4), (0, math.pi / 2, 0), M('steel'), verts=24, bev=0.03)
    # Sattelkupplung
    box(xf - 5.25, xf - 3.95, -0.95, 0.95, 1.1, 1.22, M('dark'), 0.04)
    box(xf - 5.3, xf - 4.6, -0.1, 0.1, 1.215, 1.23, M('grille'), 0)
    # Auspuff hinter dem Fahrerhaus, Fanfaren auf dem Dach
    cyl(0.1, 2.3, (xf - 2.58, 1.0, 2.55), (0, 0, 0), M('chrome'), verts=24)
    cyl(0.125, 1.0, (xf - 2.58, 1.0, 2.2), (0, 0, 0), M('steel'), verts=24)
    for s in (1, -1):
        cyl(0.045, 0.55, (xf - 1.75, s * 0.32, 4.42), (0, math.pi / 2, 0), M('chrome'), verts=16)
        cone(0.1, 0.045, 0.18, (xf - 1.4, s * 0.32, 4.42), (0, math.pi / 2, 0), M('chrome'), verts=24)
    wheel(xf - 1.3, 0.52, 1.05)
    wheel(xf - 4.6, 0.52, 0.95, width=0.62)
    fender(xf - 4.6, 0.52, 1.28)
    mudflap(xf - 5.35, 1.25)
    for s in (1, -1):
        box(xf - 6.32, xf - 6.24, s * 0.7 - 0.12, s * 0.7 + 0.12, 0.85, 1.0, M('rear'), 0.01)

def trailer_frame(x0, x1, zt=1.35):
    for s in (1, -1):
        box(x0, x1, s * 0.5 - 0.08, s * 0.5 + 0.08, zt - 0.42, zt, M('dark'), 0.02)
    for xc in (x0 + 1.0, x0 + 2.5, x0 + 4.0, x1 - 3.0):
        box(xc - 0.06, xc + 0.06, -0.58, 0.58, zt - 0.4, zt - 0.05, M('dark'), 0.01)
    for xw in (x0 + 3.7, x0 + 2.4, x0 + 1.1):
        wheel(xw, 0.52, 0.95, width=0.62)
    for s in (1, -1):
        y0, y1 = sorted((s * 0.62, s * 1.3))
        box(x0 + 0.35, x0 + 4.45, y0, y1, 1.1, 1.16, M('plastic'), 0.02)        # Kotflügel über den Achsen
        y0, y1 = sorted((s * 1.18, s * 1.24))
        for z in (0.55, 0.85):
            box(x0 + 4.65, x1 - 4.4, y0, y1, z, z + 0.1, M('alu'), 0.01)       # Seitenschutz
        for xp in (x0 + 4.7, (x0 + x1) / 2, x1 - 4.45):
            box(xp - 0.04, xp + 0.04, s * 0.6 - 0.05, s * 1.2, 0.6, zt - 0.4, M('dark'), 0.01)
        # Stützen
        box(x1 - 2.0, x1 - 1.84, s * 0.78 - 0.08, s * 0.78 + 0.08, 0.2, zt - 0.38, M('steel'), 0.02)
        box(x1 - 2.08, x1 - 1.76, s * 0.78 - 0.14, s * 0.78 + 0.14, 0.08, 0.2, M('dark'), 0.02)
    box(x1 - 1.96, x1 - 1.88, -0.78, 0.78, 0.55, 0.62, M('steel'), 0.01)
    cyl(0.03, 0.4, (x1 - 1.92, -1.0, 0.85), (math.pi / 2, 0, 0), M('steel'), verts=12)
    mudflap(x0 + 0.42, 1.25)
    rear_set(x0, z=0.62, w=1.2)

# ---------------------------------------------------------------- Aufbauten
def box_body(x0, x1, color, band, band2, w=1.27, z0=1.15, z1=3.95, rear=True):
    bm = mat('body_' + color, color, 0.05, 0.32, coat=0.3)
    box(x0, x1, -w, w, z0, z1, bm, 0.05)
    for s in (1, -1):
        side(s, x0 + 0.15, x1 - 0.15, z0 + 0.35, z0 + 0.75, mat('band_' + band, band, 0.1, 0.4, coat=0.3), w)
        side(s, x0 + 0.15, x1 - 0.15, z0 + 0.82, z0 + 0.92, mat('band_' + band2, band2, 0.1, 0.4, coat=0.3), w)
        y0, y1 = sorted((s * (w - 0.03), s * (w + 0.03)))
        box(x0, x1, y0, y1, z1 - 0.1, z1 + 0.01, M('alu'), 0.01)                   # Dachkante
        box(x0, x1, y0, y1, z0, z0 + 0.14, M('alu'), 0.01)                         # Unterkante
        for xc in (x0, x1):
            box(xc - 0.05, xc + 0.05, y0, y1, z0, z1 + 0.01, M('alu'), 0.01)       # Eckrungen
    if rear:
        for s in (1, -1):
            y0, y1 = sorted((s * 0.005, s * (w - 0.06)))
            box(x0 - 0.03, x0 + 0.01, y0, y1, z0 + 0.12, z1 - 0.08, bm, 0.01)     # Hecktüren
            for yy in (0.32, 0.95):
                cyl(0.025, z1 - z0 - 0.3, (x0 - 0.06, s * yy, (z0 + z1) / 2), (0, 0, 0), M('chrome'), verts=12)
                box(x0 - 0.09, x0 - 0.03, s * yy - 0.06, s * yy + 0.06, z0 + 1.0, z0 + 1.1, M('chrome'), 0.01)
            for zz in (z0 + 0.4, z0 + 1.3, z1 - 1.0, z1 - 0.4):
                box(x0 - 0.06, x0 - 0.02, s * (w - 0.1) - 0.05, s * (w - 0.1) + 0.05, zz, zz + 0.12, M('dark'), 0.01)

def reefer(xf, z0, z1):
    rm = mat('reefer', '#9aa4ae', 0.4, 0.35)
    box(xf - 0.05, xf + 0.45, -0.98, 0.98, z0, z1, rm, 0.1)
    for k in range(6):
        z = z0 + 0.18 + k * (z1 - z0 - 0.36) / 5
        box(xf + 0.44, xf + 0.48, -0.78, 0.78, z - 0.025, z + 0.025, M('grille'), 0.005)
    cyl(0.28, 0.04, (xf + 0.47, 0, (z0 + z1) / 2), (0, math.pi / 2, 0), M('grille'), verts=32)

def crate(x0, x1, y0, y1, z0, z1):
    box(x0, x1, y0, y1, z0, z1, M('wood'), 0.03)
    for zz in (z0 + (z1 - z0) * 0.33, z0 + (z1 - z0) * 0.66):
        for yy in (y0, y1):
            box(x0 + 0.02, x1 - 0.02, yy - 0.006, yy + 0.006, zz - 0.006, zz + 0.006, mat('wood_dark', '#6b4524', 0, 0.8), 0)

# ---------------------------------------------------------------- LKW-Typen
def build_tr():
    pm = paint_mat('#eef1f4'); stripe = mat('acc_#e8772e', '#e8772e', 0.1, 0.35, coat=0.5)
    prof = [(-2.95, 0.42), (2.88, 0.42), (3.02, 0.72), (3.0, 1.12), (2.55, 1.36), (1.62, 2.32), (1.3, 2.55), (-2.95, 2.55)]
    body = prism(prof, -1.0, 1.0, pm, bev=0.2, seg=5, name='Transporter')
    for xw in (1.95, -1.85):
        cut_cyl(body, xw, 0.36, 0.47, 0.55, 1.2, M('plastic'))
        cut_cyl(body, xw, 0.36, 0.47, -1.2, -0.55, M('plastic'))
    cut(body, (0.85, 3.2, -0.9, 0.9, 1.42, 2.4), M('interior'))              # Frontscheibe + Innenraum
    cut(body, (0.85, 1.75, -1.2, 1.2, 1.5, 2.28), M('interior'))             # Seitenfenster vorn
    # Frontscheibe entlang der Schräge
    xs = lambda z: 2.55 - (z - 1.36) * (2.55 - 1.62) / (2.32 - 1.36)
    prism([(xs(1.42) - 0.04, 1.42), (xs(1.42) - 0.01, 1.42), (xs(2.3) - 0.01, 2.3), (xs(2.3) - 0.04, 2.3)], -0.9, 0.9, M('glass'), name='Scheibe')
    for s in (1, -1):
        y0, y1 = sorted((s * 0.94, s * 0.97))
        box(0.85, 1.75, y0, y1, 1.5, 2.28, M('sglass'), 0)
    box(1.45, xs(1.55) - 0.03, -0.88, 0.88, 1.3, 1.5, M('interior'), 0.04)
    torus(0.18, 0.025, (1.55, 0.45, 1.68), (0, math.radians(-60), 0), M('plastic'))
    for s in (1, -1):
        box(0.95, 1.12, s * 0.45 - 0.22, s * 0.45 + 0.22, 1.3, 2.05, M('seat'), 0.06)
    box(0.8, 0.9, -0.9, 0.9, 1.3, 2.4, M('interior'), 0.0)                    # Trennwand
    # Front: Grill, Scheinwerfer, Stoßstange, Kennzeichen
    box(2.97, 3.03, -0.5, 0.5, 0.82, 1.08, M('grille'), 0.03)
    for k in range(3):
        box(3.02, 3.045, -0.46, 0.46, 0.86 + k * 0.075, 0.885 + k * 0.075, M('chrome'), 0.008)
    for s in (1, -1):
        ya, yb = sorted((s * 0.55, s * 0.93))
        rbox((2.93, s * 0.74, 1.12), (0.12, 0.38, 0.2), (0, math.radians(-14), 0), M('plastic'), 0.04)
        rbox((2.99, s * 0.72, 1.125), (0.03, 0.28, 0.14), (0, math.radians(-14), 0), M('light'), 0.02)
        rbox((2.97, s * 0.9, 1.1), (0.03, 0.08, 0.12), (0, math.radians(-14), 0), M('orange_l'), 0.01)
    box(2.75, 3.1, -1.02, 1.02, 0.35, 0.7, M('plastic'), 0.08)
    box(3.09, 3.11, -0.26, 0.26, 0.44, 0.56, M('plate'), 0.005)
    box(3.105, 3.12, -0.26, -0.21, 0.44, 0.56, M('euro'), 0)
    # Seiten: Streifen, Fugen, Spiegel, Griffe
    for s in (1, -1):
        side(s, -2.85, 1.4, 1.0, 1.22, stripe, 1.0, t=0.012)
        side(s, -2.85, 1.4, 1.27, 1.33, stripe, 1.0, t=0.012)
        yo = s * 1.004; ya, yb = sorted((yo, yo + s * 0.006))
        for (x0, x1, z0, z1) in ((0.78, 0.795, 0.75, 2.35), (1.85, 1.865, 0.85, 2.2), (-0.95, -0.935, 0.75, 2.35), (-0.95, 0.795, 2.34, 2.355)):
            box(x0, x1, ya, yb, z0, z1, M('grille'), 0)
        ya, yb = sorted((s * 1.0, s * 1.03))
        box(0.95, 1.12, ya, yb, 1.42, 1.46, M('chrome'), 0.008)
        box(-0.6, -0.42, ya, yb, 1.42, 1.46, M('chrome'), 0.008)
        ya, yb = sorted((s * 0.98, s * 1.25))
        box(1.88, 1.95, ya, yb, 1.75, 1.8, M('plastic'), 0.01)
        ya, yb = sorted((s * 1.12, s * 1.28))
        box(1.82, 1.95, ya, yb, 1.62, 2.12, M('plastic'), 0.04)
        box(1.81, 1.825, ya, yb, 1.66, 2.08, M('chrome'), 0)
    # Heck
    box(-2.99, -2.95, -0.005, 0.005, 0.55, 2.45, M('grille'), 0)
    for s in (1, -1):
        box(-3.0, -2.93, s * 0.86 - 0.09, s * 0.86 + 0.09, 1.45, 2.05, M('rear'), 0.02)
        box(-3.02, -2.95, s * 0.5 - 0.07, s * 0.5 + 0.07, 1.25, 1.35, M('chrome'), 0.01)
    box(-3.1, -2.85, -1.02, 1.02, 0.35, 0.62, M('plastic'), 0.06)
    box(-3.12, -3.1, -0.26, 0.26, 0.66, 0.78, M('plate'), 0.005)
    wheel(1.95, 0.36, 0.82, width=0.28)
    wheel(-1.85, 0.36, 0.82, width=0.28)
    logo_area(-1.0, 1.9, 0.95, 1.0)
    CAB.update(hat=(0.2, 0, 2.55), roofw=1.85, l1=(3.03, 0.72, 1.13), l2=(3.03, -0.72, 1.13), gr=(3.05, 0, 0.95),
               dash=(1.75, -0.45, 1.5), es=0.75, ms=0.62, fs=0.95)

def build_p75():
    cab(3.5, '#2f7fd1', '#f2f2f2', L=2.0, W=2.3, zbot=0.95, ztop=3.15, wheel_x=2.45)
    logo_area(2.2, 2.35, 0.55, 1.15)
    for s in (1, -1):
        box(-3.6, 3.3, s * 0.42 - 0.06, s * 0.42 + 0.06, 0.55, 0.95, M('dark'), 0.02)
    # Pritsche mit Bordwänden
    box(-3.65, 1.4, -1.15, 1.15, 0.95, 1.12, M('dark'), 0.02)
    for s in (1, -1):
        y0, y1 = sorted((s * 1.08, s * 1.15))
        box(-3.65, 1.4, y0, y1, 1.12, 1.6, M('alu'), 0.015)
        for xp in (-2.4, -1.1, 0.15):
            box(xp - 0.025, xp + 0.025, y0 - s * 0.005, y1 + s * 0.01, 1.12, 1.6, M('steel'), 0.005)
        box(-3.7, -3.6, s * 0.8 - 0.1, s * 0.8 + 0.1, 1.15, 1.35, M('rear'), 0.01)
    box(1.3, 1.42, -1.15, 1.15, 1.12, 2.1, M('alu'), 0.02)                      # Stirnwand
    for k in range(4):
        box(1.42, 1.45, -1.1, 1.1, 1.3 + k * 0.22, 1.36 + k * 0.22, M('steel'), 0.005)
    box(-3.65, -3.55, -1.15, 1.15, 1.12, 1.6, M('alu'), 0.02)
    # Ladung: Kisten + Palette unter Folie mit Spanngurten
    crate(-3.3, -2.2, -1.0, -0.05, 1.12, 2.0)
    crate(-3.3, -2.3, 0.05, 1.0, 1.12, 1.8)
    crate(-2.05, -0.75, -0.95, 0.95, 1.12, 2.15)
    box(-0.55, 1.1, -0.95, 0.95, 1.12, 1.25, M('wood2'), 0.01)
    box(-0.52, 1.07, -0.92, 0.92, 1.25, 2.0, mat('folie', '#3d6fb6', 0, 0.3, coat=0.6), 0.1)
    strap = mat('gurt', '#f2b705', 0, 0.6)
    for xg in (-1.4, 0.0, 0.7):
        box(xg - 0.05, xg + 0.05, -1.0, 1.0, 2.0 if xg > -0.6 else 2.15, 2.03 if xg > -0.6 else 2.18, strap, 0.01)
    wheel(2.45, 0.45, 0.9, width=0.34)
    wheel(-2.1, 0.45, 0.85, width=0.55)
    fender(-2.1, 0.45, 1.12)
    mudflap(-2.75, 1.1, z1=0.68)
    rear_set(-3.65, z=0.55, w=1.1)

def build_k18(color='#e8772e', box_color='#f4f5f6', band='#1f3a5a', band2='#e8772e', cool=False):
    cab(4.75, color, '#ffffff' if color != '#ffffff' else '#1f3a5a', L=2.3, zbot=1.05, ztop=3.5, wheel_x=3.45)
    for s in (1, -1):
        box(-4.75, 4.5, s * 0.45 - 0.07, s * 0.45 + 0.07, 0.65, 1.05, M('dark'), 0.02)
    box_body(-4.75, 2.25, box_color, band, band2)
    logo_area(-1.25, 3.0, 1.6, 1.27)
    if cool: reefer(2.25, 2.9, 3.85)
    for s in (1, -1):
        y0, y1 = sorted((s * 1.16, s * 1.22))
        for z in (0.55, 0.85):
            box(-1.95, 2.85, y0, y1, z, z + 0.1, M('alu'), 0.01)
    cyl(0.3, 0.9, (1.9, -0.92, 0.85), (0, math.pi / 2, 0), M('alu'), verts=32, bev=0.05)
    wheel(3.45, 0.5, 1.02)
    wheel(-2.6, 0.5, 0.95, width=0.62)
    fender(-2.6, 0.5, 1.25)
    mudflap(-3.3, 1.22)
    rear_set(-4.75, z=0.62, w=1.2)

def build_kue18():
    build_k18(color='#18a3a3', box_color='#f7f9fb', band='#6ec6ff', band2='#18a3a3', cool=True)

TF = 5.15  # Vorderkante Auflieger

def build_sz():
    tractor(8.3, '#c0392b', '#f2f2f2')
    trailer_frame(-8.3, TF)
    tarp = fuzzy('tarp', '#5d7486', 40, 0.12); strap = mat('strap', '#3b4b58', 0, 0.7)
    box(-8.3, TF, -1.27, 1.27, 1.35, 4.0, tarp, 0.1)
    logo_area(-1.6, 2.75, 2.0, 1.27)
    x = -8.0
    while x < TF - 0.2:
        for s in (1, -1):
            side(s, x, x + 0.07, 1.45, 3.9, strap, 1.27, t=0.02, bev=0)
            side(s, x - 0.02, x + 0.09, 1.55, 1.68, M('chrome'), 1.29, t=0.02, bev=0.005)
        x += 1.15
    for s in (1, -1):
        side(s, -8.3, TF, 1.35, 1.5, M('alu'), 1.27, t=0.05)
        side(s, -8.3, TF, 3.9, 4.02, M('alu'), 1.27, t=0.04)
    box(TF - 0.06, TF + 0.02, -1.28, 1.28, 1.35, 4.02, M('alu'), 0.02)
    box(-8.36, -8.28, -1.28, 1.28, 1.35, 4.02, M('alu'), 0.02)
    for yy in (-0.95, -0.32, 0.32, 0.95):
        cyl(0.025, 2.4, (-8.4, yy, 2.65), (0, 0, 0), M('chrome'), verts=12)

def build_kuesz():
    tractor(8.3, '#1f3a5a', '#e8772e')
    trailer_frame(-8.3, TF)
    box_body(-8.3, TF, '#f6f7f8', '#e8772e', '#1f3a5a', z0=1.35, z1=4.0)
    logo_area(-1.6, 3.15, 1.55, 1.27)
    reefer(TF, 2.45, 3.85)

def build_tank():
    tractor(8.3, '#2f8a4a', '#f2f2f2')
    trailer_frame(-8.3, TF)
    tank = mat('tank', '#d5dbe1', 0.95, 0.16)
    cyl(1.2, 12.6, (-1.65, 0, 2.55), (0, math.pi / 2, 0), tank, verts=64)
    logo_area(-5.0, 2.55, 1.1, 1.2)
    for xe in (-7.95, 4.65):
        o = sph((xe, 0, 2.55), (0.32 * 1.2, 1.2, 1.2), tank, seg=64, rings=32)
    for xr in (-6.5, -3.5, -0.5, 2.5):
        cyl(1.225, 0.1, (xr, 0, 2.55), (0, math.pi / 2, 0), M('dark'), verts=64)
    # Laufsteg mit Geländer, Domdeckel, Leiter
    box(-6.6, 2.6, -0.34, 0.34, 3.72, 3.8, M('alu'), 0.02)
    for xd in (-4.5, -1.5, 1.2):
        cyl(0.32, 0.18, (xd, 0, 3.78), (0, 0, 0), M('steel'), verts=32, bev=0.03)
    for s in (1, -1):
        cyl(0.025, 9.2, (-2.0, s * 0.36, 4.3), (0, math.pi / 2, 0), M('alu'), verts=12)
        for xp in (-6.5, -4.2, -1.9, 0.4, 2.5):
            cyl(0.025, 0.52, (xp, s * 0.36, 4.05), (0, 0, 0), M('alu'), verts=12)
        rbox((-7.95, s * 0.25, 2.55), (0.05, 0.05, 2.4), math.radians(-6), M('alu'), 0.01)
    for k in range(7):
        box(-8.08 + k * 0.04, -8.0 + k * 0.04, -0.25, 0.25, 1.5 + k * 0.33, 1.53 + k * 0.33, M('alu'), 0.005)
    box(-8.25, -7.4, -0.65, 0.65, 0.95, 1.4, M('steel'), 0.04)
    adr = mat('adr', '#ff7a00', 0, 0.4)
    box(-8.45, -8.38, -0.38, 0.38, 1.55, 1.95, adr, 0.01)
    for s in (1, -1):
        y0, y1 = sorted((s * 1.17, s * 1.21))
        box(-0.4, 0.4, y0, y1, 2.2, 2.6, adr, 0.01)
    box(-8.3, TF, -1.0, 1.0, 1.3, 1.45, M('dark'), 0.02)

def build_tief():
    tractor(8.3, '#6b4fa0', '#f2f2f2', door_logo=True)
    red = mat('lowbed', '#8a2b2b', 0.2, 0.45, coat=0.3)
    box(2.4, 5.0, -1.25, 1.25, 1.2, 1.6, red, 0.04)
    rbox((1.95, 0, 1.15), (1.1, 2.5, 0.35), math.radians(-28), red, 0.03)
    box(-5.2, 1.6, -1.4, 1.4, 0.65, 0.95, red, 0.03)
    for xs_ in (-4.0, -2.0, 0.0):
        box(xs_ - 0.04, xs_ + 0.04, -1.42, 1.42, 0.7, 0.9, M('dark'), 0.01)
    box(-8.3, -5.1, -1.25, 1.25, 0.95, 1.3, red, 0.04)
    for xw in (-6.1, -7.4):
        wheel(xw, 0.45, 0.95, width=0.6)
    for s in (1, -1):
        y0, y1 = sorted((s * 0.62, s * 1.3))
        box(-8.0, -5.5, y0, y1, 1.0, 1.06, M('plastic'), 0.02)
        rbox((-8.75, s * 0.8, 1.55), (0.12, 0.6, 1.3), math.radians(-15), red, 0.03)   # Auffahrrampen
    rear_set(-8.3, z=0.62, w=1.2)
    # Bagger als Ladung
    yl = M('yellow')
    for s in (1, -1):
        y = s * 0.95
        box(-4.3, 0.3, y - 0.36, y + 0.36, 0.98, 1.62, M('tire'), 0.04)
        for xe in (-4.3, 0.3):
            cyl(0.32, 0.72, (xe, y, 1.3), (math.pi / 2, 0, 0), M('tire'), verts=32)
        for xr in (-3.4, -2.4, -1.4, -0.4):
            cyl(0.13, 0.74, (xr, y, 1.08), (math.pi / 2, 0, 0), M('steel'), verts=16)
        cyl(0.22, 0.75, (0.3, y, 1.3), (math.pi / 2, 0, 0), M('steel'), verts=24)
    box(-3.4, -0.6, -0.6, 0.6, 1.1, 1.7, M('dark'), 0.03)
    box(-3.7, -0.1, -1.15, 1.15, 1.65, 2.55, yl, 0.12)
    box(-4.15, -3.35, -1.12, 1.12, 1.7, 2.6, mat('gegengewicht', '#33363c', 0.2, 0.5), 0.18)
    for k in range(5):
        box(-3.2 + k * 0.25, -3.1 + k * 0.25, -1.16, -1.14, 2.0, 2.4, M('grille'), 0)
    box(-1.7, -0.2, 0.05, 1.12, 2.55, 3.85, yl, 0.08)
    box(-0.23, -0.17, 0.15, 1.02, 2.75, 3.72, M('bagglas'), 0.01)
    box(-1.6, -0.3, 1.11, 1.14, 2.8, 3.72, M('bagglas'), 0.01)
    box(-1.6, -0.3, 0.03, 0.06, 2.8, 3.72, M('bagglas'), 0.01)
    cyl(0.04, 0.5, (-2.2, 0.7, 2.8), (0, 0, 0), M('dark'), verts=12)
    rbox((0.75, -0.45, 3.15), (3.0, 0.45, 0.5), math.radians(-22), yl, 0.08)
    rbox((2.05, -0.45, 2.3), (1.9, 0.35, 0.4), math.radians(75), yl, 0.06)
    rbox((0.9, -0.45, 2.75), (1.8, 0.1, 0.1), math.radians(-35), M('chrome'), 0.02)
    prism([(1.75, 0.98), (2.75, 0.98), (2.9, 1.35), (2.75, 1.62), (2.45, 1.62), (2.6, 1.35), (2.45, 1.12), (1.95, 1.12)], -0.85, -0.05, M('dark'), bev=0.02)
    for yy in (-0.75, -0.45, -0.15):
        rbox((2.85, yy, 1.02), (0.16, 0.08, 0.07), math.radians(20), M('steel'), 0.01)

BUILDERS = {'tr': build_tr, 'p75': build_p75, 'k18': build_k18, 'kue18': build_kue18,
            'sz': build_sz, 'kuesz': build_kuesz, 'tank': build_tank, 'tief': build_tief}

# ---------------------------------------------------------------- Szene
def setup(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bau.MATS.clear(); PARTS.clear(); SAVED.clear()
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try: sc.view_settings.view_transform = 'Standard'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 16 if QUICK else samples
    except Exception: pass
    w = bpy.data.worlds.new('Welt'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    nt = w.node_tree; bg = nt.nodes.get('Background')
    bg.inputs['Strength'].default_value = 0.6
    # Himmel mit Verlauf (für Spiegelungen in Scheiben und Lack)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.45, (*lin('#7d8a7a'), 1)
    cr.elements[1].position, cr.elements[1].color = 1.0, (*lin('#6f9bd6'), 1)
    e = cr.elements.new(0.52); e.color = (*lin('#e6edf4'), 1)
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
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def build(tid):
    PARTS.clear(); WHEELS.clear(); LOGO_AREAS.clear(); CAB.clear(); bau.CUTTERS.clear()
    bau.TARGET[0] = PARTS
    BUILDERS[tid]()
    root = bpy.data.objects.new('LKW_' + tid, None)
    bpy.context.scene.collection.objects.link(root)
    for p in PARTS + bau.CUTTERS: p.parent = root
    bpy.context.view_layer.update()
    xs = []
    for p in PARTS:
        if p.hide_render: continue
        for c in p.bound_box:
            xs.append((p.matrix_world @ Vector(c)).x)
    return root, min(xs), max(xs)

def side_cam(sc):
    cam = make_cam(sc, ortho=True)
    cam.data.ortho_scale = SIDE_W / PXM
    cam.location = (0, -40, SIDE_CZ); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = SIDE_W, SIDE_H
    return cam

def turn_cam(sc, cam, length):
    sc.render.resolution_x, sc.render.resolution_y = FW, FH
    cam.data.type = 'PERSP'; cam.data.lens = 50
    dist = 1.75 * length + 1.5
    el = math.radians(17)
    cam.location = (0, -dist * math.cos(el), dist * math.sin(el) + 1.6)
    look_at(cam, (0, 0, 1.7))

def load_px(path):
    img = bpy.data.images.load(path); w, h = img.size
    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1].copy()
    bpy.data.images.remove(img)
    return a

def save_png(arr, path):
    h, w = arr.shape[:2]
    out = bpy.data.images.new('png', w, h, alpha=True)
    out.pixels.foreach_set(np.ascontiguousarray(arr[::-1]).ravel())
    out.filepath_raw = path; out.file_format = 'PNG'; out.save()
    bpy.data.images.remove(out)

def save_sheet(paths, out_path):
    rows = math.ceil(len(paths) / COLS)
    sheet = np.zeros((rows * FH, COLS * FW, 4), dtype=np.float32)
    for i, p in enumerate(paths):
        r, c = divmod(i, COLS)
        sheet[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW] = load_px(p)
    save_png(sheet, out_path)

SAVED = {}
def swap_mats(fn):
    """alle LKW-Materialien vorübergehend ersetzen: fn(altes Material) → neues"""
    for o in PARTS:
        SAVED[o.name] = [s.material for s in o.material_slots]
        for s in o.material_slots: s.material = fn(s.material)
def restore_mats():
    for o in PARTS:
        for s, m in zip(o.material_slots, SAVED.get(o.name, [])): s.material = m
    SAVED.clear()

def paint_only(on):
    if on: swap_mats(lambda m: m if m and m.name == 'paint' else holdout_mat())
    else: restore_mats()

def render_type(tid):
    sc = setup()
    root, xmin, xmax = build(tid)
    length = xmax - xmin
    root.location.x = -(xmin + xmax) / 2
    # --- Seitenansicht (ohne Räder)
    cam = side_cam(sc)
    for p in PARTS:
        if p.name.startswith('Wheel'): p.hide_render = True
    sc.render.filepath = os.path.join(OUT, f'{tid}_side.png')
    bpy.ops.render.render(write_still=True)
    paint_only(True)
    sc.render.filepath = os.path.join(OUT, f'{tid}_side_paint.png')
    bpy.ops.render.render(write_still=True)
    paint_only(False)
    for p in PARTS:
        if p.name.startswith('Wheel'): p.hide_render = False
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
    turn_cam(sc, cam, length)
    paths, ppaths, logos = [], [], []
    for i in frame_list():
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

def logo_quad(sc, cam, root):
    from bpy_extras.object_utils import world_to_camera_view
    if not LOGO_AREAS: return None
    xc, zc, sz, w = LOGO_AREAS[0]; h = sz / 2
    Mw = root.matrix_world
    best = None
    for s in (1, -1):
        c = Mw @ Vector((xc, s * (w + 0.02), zc))
        nrm = (Mw.to_3x3() @ Vector((0, s, 0))).normalized()
        facing = nrm.dot((cam.location - c).normalized())
        if facing < 0.12: continue
        right = -s     # von außen gesehen: Seite +y → rechts = −x, Seite −y → rechts = +x
        pts = []
        for dx, dz in ((-h, h), (h, h), (-h, -h)):
            v = world_to_camera_view(sc, cam, Mw @ Vector((xc + right * dx, s * (w + 0.02), zc + dz)))
            pts += [round(v.x * FW, 1), round((1 - v.y) * FH, 1)]
        if not best or facing > best[0]: best = (facing, pts)
    return best[1] if best else None

# ---------------------------------------------------------------- Schmuck-Ebenen
def glass_clear():
    m = bpy.data.materials.get('glas_weg')
    if m: return m
    m = bpy.data.materials.new('glas_weg'); nt = m.node_tree
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nd)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    nt.links.new(tr.outputs[0], [nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
    return m

def deco_holdout(see_glass=False):
    """LKW unsichtbar, aber verdeckend. see_glass: durch die Scheiben hindurchsehen (Kuscheltier)"""
    restore_mats()
    hm = holdout_mat(); gm = glass_clear() if see_glass else hm
    swap_mats(lambda m: gm if m and m.name in ('glass', 'sglass') else hm)

def alpha_box(a, thr=0.004):
    ys, xs = np.nonzero(a[..., 3] > thr)
    if not len(xs): return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def proj_box(sc, cam, objs, W, H, pad=8):
    from bpy_extras.object_utils import world_to_camera_view
    xs, ys = [], []
    for o in objs:
        for c in o.bound_box:
            v = world_to_camera_view(sc, cam, o.matrix_world @ Vector(c))
            xs.append(v.x); ys.append(v.y)
    x0 = max(0, min(xs) - pad / W); x1 = min(1, max(xs) + pad / W)
    y0 = max(0, min(ys) - pad / H); y1 = min(1, max(ys) + pad / H)
    if x1 <= x0 or y1 <= y0: return None
    return x0, x1, y0, y1

def render_region(sc, cam, objs, path, W, H):
    b = proj_box(sc, cam, objs, W, H)
    if not b: return None
    sc.render.use_border = True; sc.render.use_crop_to_border = False
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = b
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    sc.render.use_border = False
    return load_px(path)

def pack_tiles(tiles, path):
    """tiles: Liste (Bild-Ausschnitt, x, y) je Drehbild → ein Bogen mit gleich großen Kacheln"""
    boxes = [(x, y, x + t.shape[1], y + t.shape[0]) for t, x, y in [tt for tt in tiles if tt]]
    if not boxes: return None
    bx0 = min(b[0] for b in boxes); by0 = min(b[1] for b in boxes)
    bw = max(b[2] for b in boxes) - bx0; bh = max(b[3] for b in boxes) - by0
    rows = math.ceil(len(tiles) / COLS)
    sheet = np.zeros((rows * bh, COLS * bw, 4), dtype=np.float32)
    for i, tt in enumerate(tiles):
        if not tt: continue
        t, x, y = tt; r, c = divmod(i, COLS)
        sheet[r * bh + y - by0: r * bh + y - by0 + t.shape[0], c * bw + x - bx0: c * bw + x - bx0 + t.shape[1]] = t
    save_png(sheet, path)
    return [int(bx0), int(by0), int(bw), int(bh)]

def render_deco(tid, keys=None):
    sc = setup(samples=32)
    root, xmin, xmax = build(tid)
    length = xmax - xmin
    root.location.x = -(xmin + xmax) / 2
    cab_anchor = dict(CAB)
    cam = make_cam(sc)
    dimg, dside = {}, {}
    for key in (keys or KSEL or deko.ALL):
        items = deko.build_item(key, cab_anchor)
        for o in items: o.parent = root
        behind_glass = key.startswith('freund')
        deco_holdout(behind_glass)
        # Drehansicht
        turn_cam(sc, cam, length)
        tiles = []
        for i in frame_list():
            root.rotation_euler.z = 2 * math.pi * i / FRAMES
            bpy.context.view_layer.update()
            a = render_region(sc, cam, items, os.path.join(TMP, f'd_{tid}_{key}_{i:02d}.png'), FW, FH)
            if a is not None and behind_glass: a[..., 3] *= 0.82; a[..., :3] *= 0.93   # hinter der getönten Scheibe etwas blasser
            bb = alpha_box(a) if a is not None else None
            tiles.append((a[bb[1]:bb[3], bb[0]:bb[2]], bb[0], bb[1]) if bb else None)
        root.rotation_euler.z = 0
        dimg[key] = pack_tiles(tiles, os.path.join(DECO_DIR, f'{tid}_{key}.png'))
        # Seitenansicht (nur Dachschmuck)
        if key.startswith('hut'):
            cam.data.type = 'ORTHO'; cam.data.ortho_scale = SIDE_W / PXM
            cam.location = (0, -40, SIDE_CZ); cam.rotation_euler = (math.radians(90), 0, 0)
            sc.render.resolution_x, sc.render.resolution_y = SIDE_W, SIDE_H
            bpy.context.view_layer.update()
            a = render_region(sc, cam, items, os.path.join(TMP, f'd_{tid}_{key}_side.png'), SIDE_W, SIDE_H)
            bb = alpha_box(a) if a is not None else None
            if bb:
                save_png(a[bb[1]:bb[3], bb[0]:bb[2]], os.path.join(DECO_DIR, f'{tid}_{key}_s.png'))
                dside[key] = [int(bb[0]), int(bb[1]), int(bb[2] - bb[0]), int(bb[3] - bb[1])]
        for o in items:
            data = o.data; bpy.data.objects.remove(o)
            try:
                if data.users == 0: (bpy.data.meshes if data.__class__.__name__ == 'Mesh' else bpy.data.curves).remove(data)
            except Exception: pass
        print('SCHMUCK', tid, key, flush=True)
    return {'dimg': dimg, 'dside': dside}

def render_icons():
    """Bild jedes Schmuckstücks für das Auswahlfenster"""
    for key in (KSEL or deko.ALL):
        sc = setup(samples=32)
        anchor = {'hat': (0, 0, 0), 'roofw': 2.3, 'l1': (0, 0.55, 0), 'l2': (0, -0.55, 0), 'gr': (0, 0, 0), 'dash': (0, 0, 0), 'es': 1.0, 'ms': 1.0, 'fs': 1.0}
        bau.TARGET[0] = []
        items = deko.build_item(key, anchor, shadow=False)
        bpy.context.view_layer.update()
        pts = [o.matrix_world @ Vector(c) for o in items for c in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        ctr = (lo + hi) / 2; ext = (hi - lo).length
        cam = make_cam(sc, ortho=True); cam.data.ortho_scale = ext * 0.95
        d = Vector((1.0, -0.75, 0.45)).normalized()
        cam.location = ctr + d * 30; look_at(cam, ctr)
        sc.render.resolution_x, sc.render.resolution_y = 200, 150
        sc.render.filepath = os.path.join(DECO_DIR, f'i_{key}.png')
        bpy.ops.render.render(write_still=True)
        print('ICON', key, flush=True)

# ---------------------------------------------------------------- Rad, Zeitungsbild
def render_wheel():
    sc = setup()
    PARTS.clear(); WHEELS.clear(); bau.TARGET[0] = PARTS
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
    placed = [('sz', (0.5, 2.5), -28, '#c0392b'), ('k18', (-11.5, -4.5), -28, '#2f7fd1'), ('tr', (9.5, -7.5), -28, '#f2b705')]
    for tid, (x, y), rot, col in placed:
        root, xmin, xmax = build(tid)
        pm = mat('lack_' + tid, col, 0.2, 0.28, coat=0.6)
        for p in PARTS:
            for sl in p.material_slots:
                if sl.material and sl.material.name == 'paint': sl.material = pm
        root.location = (x - (xmin + xmax) / 2 * math.cos(math.radians(rot)), y, 0)
        root.rotation_euler.z = math.radians(rot)
    cam = make_cam(sc); cam.data.lens = 35
    cam.location = (0, -36, 10.5); look_at(cam, (-0.5, -2, 1.4))
    sc.render.resolution_x, sc.render.resolution_y = (800, 320) if QUICK else (1600, 640)
    sc.render.filepath = os.path.join(OUT, 'hero.png')
    bpy.ops.render.render(write_still=True)

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'titel.py'), encoding='utf-8').read())

# ---------------------------------------------------------------- Ablauf
def frag(name, data):
    json.dump(data, open(os.path.join(FRAG, name + '.json'), 'w'))

def merge():
    mp = os.path.join(OUT, 'manifest.json')
    manifest = json.load(open(mp)) if os.path.exists(mp) else {}
    for tid in BUILDERS:
        b = os.path.join(FRAG, tid + '_base.json'); d = os.path.join(FRAG, tid + '_deco.json')
        if os.path.exists(b): manifest[tid] = json.load(open(b))
        if tid in manifest:
            manifest[tid].pop('deco', None); manifest[tid]['side'].pop('hat', None)
            if os.path.exists(d): manifest[tid].update(json.load(open(d)))
    json.dump(manifest, open(mp, 'w'), indent=1)
    with open(os.path.join(OUT, 'manifest.js'), 'w', encoding='utf-8') as f:
        f.write('// automatisch erzeugt von blender/trucks.py\nconst TRUCK_ART = ' + json.dumps(manifest) + ';\n')

types = [a for a in ARGS if a in BUILDERS]
if 'deco' in ARGS:
    for tid in types or list(BUILDERS):
        frag(tid + '_deco', render_deco(tid))
else:
    for tid in types:
        frag(tid + '_base', render_type(tid))
        print('FERTIG', tid, flush=True)
if 'icons' in ARGS: render_icons()
if 'wheel' in ARGS: render_wheel()
if 'hero' in ARGS: render_hero()
if 'title' in ARGS: render_title()
if 'merge' in ARGS: merge()
print('ALLES FERTIG', flush=True)
