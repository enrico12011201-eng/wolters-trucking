# =====================================================================
#  Wolters Trucking – LKW-Schmuck als echte 3D-Modelle
#  Reihenfolge der Nummern wie in schmuck.js:
#   hut1 Weihnachtsmütze  hut2 Bommelmütze  hut3 Partyhütchen  hut4 Krone
#   hut5 Hasenohren       hut6 Rentiergeweih hut7 Blumenkranz  hut8 Riesenschleife
#   augen1 Kulleraugen  augen2 Wimpern  augen3 Verliebt  augen4 Fröhlich
#   mund1 Lächeln  mund2 Schnurrbart  mund3 Zunge raus  mund4 Breites Grinsen
#   freund1 Teddybär  freund2 Wackeldackel  freund3 Plüschherz  freund4 Quietscheente
# =====================================================================
import bpy, math
from mathutils import Vector, Matrix
import bau
from bau import mat, fuzzy, sph, cyl, cone, torus, loft, tube, puffy, heart_pts, box, rbox, mesh_obj, gradient_shadow

ALL = [f'hut{i}' for i in range(1, 9)] + [f'augen{i}' for i in range(1, 5)] + [f'mund{i}' for i in range(1, 5)] + [f'freund{i}' for i in range(1, 5)]

# Drehung, die eine flache Form (u, v) auf die Fahrzeugfront legt: u → y, v → z, Dicke → +x
FRONT = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_euler()
FACE_X = (0, math.pi / 2, 0)     # Zylinder/Halbkugel zeigt nach +x

def V(*a): return Vector(a)

def pompom(loc, r, m):
    o = sph(loc, r, m, seg=32, rings=16)
    tex = bpy.data.textures.new('flausch', 'CLOUDS'); tex.noise_scale = 0.25 * r
    md = o.modifiers.new('Flausch', 'DISPLACE'); md.texture = tex; md.strength = r * 0.18
    sd = o.modifiers.new('glatt', 'SUBSURF'); sd.levels = 1; sd.render_levels = 1
    return o

def heart3d(C, sz, m, depth=0.34):
    """runde, pralle Herzform mit Blick nach +x (sz = Höhe)"""
    s = sz
    for sd in (1, -1):
        sph(C + V(0, 0.24 * sd, 0.13) * s, (depth * 0.5 * s, 0.27 * s, 0.27 * s), m, seg=32, rings=16)
    loft([C + V(0, 0, 0.16) * s, C + V(0, 0, -0.08) * s, C + V(0, 0, -0.3) * s, C + V(0, 0, -0.47) * s],
         [(0.44 * s, depth * 0.48 * s), (0.34 * s, depth * 0.45 * s), (0.17 * s, depth * 0.32 * s), (0.025 * s, 0.025 * s)], m, n=30, seg=32, up=(1, 0, 0))

def shadow_blob(P, rx, ry, strength=0.45):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_plane_add(size=2, location=(P.x, P.y, P.z + 0.006))
    o = bpy.context.active_object; o.name = 'Kontaktschatten'; o.scale = (rx, ry, 1)
    o.data.materials.append(gradient_shadow(strength=strength))
    return bau._register(o)

# ---------------------------------------------------------------- Dach
def hut(i, P, s):
    if i == 1:   # Weihnachtsmütze
        red = fuzzy('santa_rot', '#c8192e', 70, 0.12); wh = fuzzy('flausch_weiss', '#f7f7f4', 25, 0.6)
        ctrl = [P + V(0, 0, 0.12) * s, P + V(-0.04, 0, 0.7) * s, P + V(-0.22, 0, 1.22) * s, P + V(-0.62, 0, 1.48) * s, P + V(-1.0, 0, 1.22) * s]
        loft(ctrl, [0.9 * s, 0.74 * s, 0.5 * s, 0.26 * s, 0.07 * s], red, n=40, seg=32, up=(0, 1, 0))
        torus(0.86 * s, 0.2 * s, P + V(0, 0, 0.16) * s, (0, 0, 0), wh, maj=64, mino=20)
        pompom(P + V(-1.06, 0, 1.12) * s, 0.27 * s, wh)
        return 1.15, 1.15
    if i == 2:   # Bommelmütze
        blue = fuzzy('strick_blau', '#2f6fc8', 140, 0.45); wh = fuzzy('strick_weiss', '#f4f4f4', 140, 0.45)
        dark = fuzzy('strick_dunkel', '#1f4f9a', 140, 0.5); yel = fuzzy('bommel_gelb', '#f2c200', 22, 0.8)
        sph(P + V(0, 0, 0.3) * s, (0.92 * s, 0.92 * s, 0.98 * s), blue, seg=48, rings=24, half=True)
        for h in (0.3, 0.58):
            rr = 0.92 * math.sqrt(max(0, 1 - (h / 0.98) ** 2))
            torus(rr * s, 0.065 * s, P + V(0, 0, 0.3 + h) * s, (0, 0, 0), wh, maj=64, mino=12)
        cyl(0.98 * s, 0.38 * s, P + V(0, 0, 0.19) * s, (0, 0, 0), dark, verts=64, bev=0.08 * s)
        for k in range(44):
            a = 2 * math.pi * k / 44
            cyl(0.035 * s, 0.34 * s, P + V(math.cos(a) * 0.985, math.sin(a) * 0.985, 0.19) * s, (0, 0, 0), dark, verts=8)
        pompom(P + V(0, 0, 1.42) * s, 0.34 * s, yel)
        return 1.15, 1.15
    if i == 3:   # Partyhütchen
        pur = mat('party_lila', '#9b4dca', 0, 0.45, coat=0.4); gold = mat('gold', '#f2c200', 1.0, 0.22)
        cone(0.72 * s, 0.02 * s, 1.85 * s, P + V(0, 0, 0.925) * s, (0, 0, 0), pur, verts=64)
        torus(0.72 * s, 0.045 * s, P + V(0, 0, 0.04) * s, (0, 0, 0), gold, maj=64, mino=12)
        cols = ['#f2c200', '#2fbf71', '#ff6fa8', '#4fc3f7']
        k = 0
        for h, n_ in ((0.3, 6), (0.75, 5), (1.2, 4)):
            rr = 0.72 * (1 - h / 1.85)
            for j in range(n_):
                a = 2 * math.pi * (j + 0.5 * (h > 0.5)) / n_
                sph(P + V(math.cos(a) * rr, math.sin(a) * rr, h) * s, 0.09 * s, mat('punkt%d' % (k % 4), cols[k % 4], 0, 0.4), seg=16, rings=8); k += 1
        pompom(P + V(0, 0, 1.88) * s, 0.16 * s, mat('bommel_gold', '#f2c200', 0.3, 0.5))
        for j, c in enumerate(('#ff6fa8', '#2fbf71', '#4fc3f7')):
            a0 = 2 * math.pi * j / 3
            pts = [P + V(math.cos(a0 + t * 3) * (0.08 + t * 0.35), math.sin(a0 + t * 3) * (0.08 + t * 0.35), 1.88 - t * 0.9) * s for t in [x / 7 for x in range(8)]]
            tube(pts, 0.03 * s, mat('band_' + c, c, 0, 0.4))
        return 0.85, 0.85
    if i == 4:   # Krone
        gold = mat('gold', '#f2c200', 1.0, 0.2)
        N, R, Ri, sp = 144, 0.86, 0.77, 6
        def hgt(a):
            f = (a * sp / (2 * math.pi)) % 1; tri = 1 - abs(f - 0.5) * 2
            return 0.42 + 0.58 * tri ** 1.6
        verts, faces = [], []
        for k in range(N):
            a = 2 * math.pi * k / N; c, si = math.cos(a), math.sin(a); h = hgt(a)
            verts += [P + V(c * R, si * R, 0) * s, P + V(c * R, si * R, h) * s, P + V(c * Ri, si * Ri, h - 0.02) * s, P + V(c * Ri, si * Ri, 0) * s]
        for k in range(N):
            a, b = 4 * k, 4 * ((k + 1) % N)
            for j in range(4):
                faces.append([a + j, b + j, b + (j + 1) % 4, a + (j + 1) % 4])
        mesh_obj('Krone', verts, faces, gold, angle=50)
        torus(0.87 * s, 0.055 * s, P + V(0, 0, 0.05) * s, (0, 0, 0), gold, maj=72, mino=12)
        sph(P + V(0, 0, 0.05) * s, (0.76 * s, 0.76 * s, 0.72 * s), fuzzy('samt_rot', '#a3122a', 90, 0.2), seg=48, rings=24, half=True)
        torus(0.9 * s, 0.11 * s, P + V(0, 0, 0.0) * s, (0, 0, 0), fuzzy('hermelin', '#f8f6f0', 30, 0.6), maj=72, mino=16)
        gems = [mat('rubin', '#d1123a', 0, 0.05, coat=1), mat('saphir', '#1f5fd1', 0, 0.05, coat=1), mat('smaragd', '#13a05a', 0, 0.05, coat=1)]
        pearl = mat('perle', '#fbf6ec', 0, 0.15, coat=1)
        for k in range(sp):
            a = 2 * math.pi * (k + 0.5) / sp
            sph(P + V(math.cos(a) * (R + 0.11) / 1.1, math.sin(a) * (R + 0.11) / 1.1, 1.04) * s, 0.075 * s, pearl, seg=16, rings=8)
            sph(P + V(math.cos(a) * (R + 0.02), math.sin(a) * (R + 0.02), 0.27) * s, (0.06 * s, 0.11 * s, 0.11 * s), gems[k % 3], seg=12, rings=6, rot=(0, 0, a))
        return 1.15, 1.15
    if i == 5:   # Hasenohren
        fur = fuzzy('hase', '#f6f3ee', 70, 0.35); pink = fuzzy('hase_innen', '#f7a9c0', 70, 0.25); band = mat('reif_rosa', '#ff7aa8', 0, 0.35, coat=0.5)
        loft([P + V(0, -1.05, 0.06) * s, P + V(0, 0, 0.09) * s, P + V(0, 1.05, 0.06) * s], [(0.12 * s, 0.05 * s)] * 3, band, n=30, seg=16)
        for side_ in (1, -1):
            y0 = 0.42 * side_
            if side_ > 0:   # ein Schlappohr
                c = [V(0, y0, 0.05), V(0, y0 * 1.15, 0.7), V(0.06, y0 * 1.3, 1.25), V(0.38, y0 * 1.4, 1.52), V(0.66, y0 * 1.42, 1.42)]
            else:
                c = [V(0, y0, 0.05), V(-0.02, y0 * 1.15, 0.75), V(-0.05, y0 * 1.3, 1.45), V(-0.1, y0 * 1.38, 2.05)]
            if len(c) == 5:
                outer = [(0.11, 0.08), (0.3, 0.09), (0.32, 0.085), (0.22, 0.07), (0.03, 0.03)]
                ci = [p + V(0.07, 0, 0.0) for p in c[:3]]; inner = [(0.05, 0.03), (0.19, 0.04), (0.04, 0.02)]
            else:
                outer = [(0.11, 0.08), (0.3, 0.09), (0.28, 0.08), (0.04, 0.03)]
                ci = [c[0] + V(0.07, 0, 0.05), c[1] + V(0.07, 0, 0), c[2] + V(0.07, 0, 0), c[3] + V(0.07, 0, -0.22)]
                inner = [(0.05, 0.03), (0.19, 0.04), (0.17, 0.035), (0.02, 0.02)]
            loft([P + p * s for p in c], [(a * s, b * s) for a, b in outer], fur, n=40, seg=24, up=(1, 0, -0.6))
            loft([P + p * s for p in ci], [(a * s, b * s) for a, b in inner], pink, n=40, seg=24, up=(1, 0, -0.6))
        return 1.2, 0.9
    if i == 6:   # Rentiergeweih
        ant = mat('geweih', '#8a5a2b', 0, 0.55); band = mat('reif_braun', '#5a3a1b', 0, 0.5); bell = mat('gold', '#f2c200', 1.0, 0.22)
        loft([P + V(0, -1.05, 0.06) * s, P + V(0, 0, 0.09) * s, P + V(0, 1.05, 0.06) * s], [(0.12 * s, 0.05 * s)] * 3, band, n=30, seg=16)
        for sd in (1, -1):
            main = [V(0, 0.45 * sd, 0.05), V(-0.05, 0.6 * sd, 0.6), V(-0.15, 0.95 * sd, 1.12), V(-0.3, 1.22 * sd, 1.5), V(-0.38, 1.3 * sd, 1.85)]
            loft([P + p * s for p in main], [0.12 * s, 0.1 * s, 0.085 * s, 0.065 * s, 0.035 * s], ant, n=36, seg=20, up=(1, 0, 0))
            for tine in ([V(-0.05, 0.62 * sd, 0.65), V(0.02, 0.55 * sd, 1.0), V(0.08, 0.5 * sd, 1.28)],
                         [V(-0.17, 0.98 * sd, 1.17), V(-0.1, 0.94 * sd, 1.5), V(-0.04, 0.9 * sd, 1.75)],
                         [V(-0.27, 1.18 * sd, 1.45), V(-0.2, 1.45 * sd, 1.6), V(-0.15, 1.62 * sd, 1.7)]):
                loft([P + p * s for p in tine], [0.065 * s, 0.05 * s, 0.025 * s], ant, n=20, seg=16, up=(1, 0, 0))
            sph(P + V(0.05, 0.45 * sd, 0.2) * s, 0.13 * s, bell, seg=24, rings=12)
            torus(0.13 * s, 0.03 * s, P + V(0.0, 0.45 * sd, 0.12) * s, (0, 0, 0), mat('schleife_rot', '#d1243a', 0, 0.4), maj=24, mino=8)
        return 1.2, 1.0
    if i == 7:   # Blumenkranz
        leaf = mat('blatt', '#3f8a3a', 0, 0.55); vine = mat('ranke', '#2f6a2a', 0, 0.7)
        torus(0.9 * s, 0.1 * s, P + V(0, 0, 0.1) * s, (0, 0, 0), vine, maj=64, mino=12)
        for k in range(28):
            a = 2 * math.pi * k / 28 + 0.11
            sph(P + V(math.cos(a) * (0.9 + 0.1 * ((k % 2) * 2 - 1)), math.sin(a) * (0.9 + 0.1 * ((k % 2) * 2 - 1)), 0.16) * s,
                (0.19 * s, 0.08 * s, 0.03 * s), leaf, seg=12, rings=6, rot=(0.4 * ((k % 2) * 2 - 1), 0, a + 1.2))
        cols = ['#ff6fa8', '#f2c200', '#ffffff', '#9b4dca', '#ff8a3b']
        for k in range(11):
            a = 2 * math.pi * k / 11
            c = P + V(math.cos(a) * 0.9, math.sin(a) * 0.9, 0.22) * s
            pm = mat('bluete%d' % (k % 5), cols[k % 5], 0, 0.45)
            for j in range(5):
                b = 2 * math.pi * j / 5 + a
                sph(c + V(math.cos(b) * 0.12, math.sin(b) * 0.12, 0.02) * s, (0.11 * s, 0.075 * s, 0.035 * s), pm, seg=12, rings=6, rot=(0, 0, b))
            sph(c + V(0, 0, 0.05) * s, 0.06 * s, mat('bluete_mitte', '#f2a900', 0, 0.6), seg=12, rings=6)
        return 1.1, 1.1
    if i == 8:   # Riesenschleife
        sat = mat('satin_rosa', '#ff4f8b', 0.0, 0.3, coat=0.4, sheen=0.4)
        C = P + V(0, 0, 0.62) * s
        for sd in (1, -1):
            loop = [V(0, 0.08 * sd, 0.05), V(0, 0.5 * sd, 0.45), V(0, 0.95 * sd, 0.52), V(0, 1.12 * sd, 0.2), V(0, 0.96 * sd, -0.16), V(0, 0.5 * sd, -0.2), V(0, 0.08 * sd, -0.05)]
            loft([C + p * s for p in loop], [(0.05 * s, 0.24 * s), (0.05 * s, 0.27 * s), (0.05 * s, 0.28 * s), (0.05 * s, 0.28 * s), (0.05 * s, 0.27 * s), (0.05 * s, 0.24 * s)], sat, n=48, seg=16, up=(1, 0, 0))
            tail = [V(0.02, 0.06 * sd, -0.1), V(0.04, 0.3 * sd, -0.32), V(0.06, 0.55 * sd, -0.56)]
            loft([C + p * s for p in tail], [(0.045 * s, 0.2 * s), (0.045 * s, 0.2 * s), (0.045 * s, 0.17 * s)], sat, n=20, seg=16, up=(1, 0, 0))
        sph(C, (0.24 * s, 0.22 * s, 0.24 * s), sat, seg=32, rings=16)
        return 1.15, 0.6

# ---------------------------------------------------------------- Augen (auf den Scheinwerfern)
def auge(i, P, e, sd):
    black = mat('schwarz_glanz', '#141414', 0, 0.12, coat=1); white = mat('weiss_glanz', '#fbfbfb', 0, 0.2, coat=1)
    if i == 1:   # Kulleraugen
        sph(P + V(0.0, 0, 0) * e, (0.28 * e, 0.28 * e, 0.07 * e), white, seg=48, rings=16, half=True, rot=FACE_X)
        torus(0.28 * e, 0.025 * e, P + V(0.01, 0, 0) * e, FACE_X, mat('kunststoffrand', '#d9dde2', 0, 0.2, coat=1), maj=48, mino=8)
        sph(P + V(0.06, -0.04 * sd, -0.08) * e, (0.155 * e, 0.155 * e, 0.05 * e), black, seg=32, rings=12, rot=FACE_X)
        sph(P + V(0.1, -0.0 * sd, -0.03) * e, 0.035 * e, white, seg=12, rings=6)
    elif i == 2:   # Wimpern
        sph(P + V(0.02, 0, 0) * e, (0.24 * e, 0.28 * e, 0.1 * e), white, seg=40, rings=16, half=True, rot=FACE_X)
        sph(P + V(0.1, 0, -0.02) * e, (0.14 * e, 0.14 * e, 0.03 * e), mat('iris', '#2f7fd1', 0, 0.2, coat=1), seg=32, rings=10, rot=FACE_X)
        sph(P + V(0.115, 0, -0.02) * e, (0.075 * e, 0.075 * e, 0.02 * e), black, seg=24, rings=8, rot=FACE_X)
        sph(P + V(0.13, 0.04 * sd, 0.04) * e, 0.03 * e, white, seg=12, rings=6)
        for k in range(5):
            t = math.radians(35 + k * 27.5)
            base = P + V(0.06, math.cos(t) * 0.24, math.sin(t) * 0.27) * e
            tip = P + V(0.1, math.cos(t) * 0.38, math.sin(t) * 0.46 + 0.03) * e
            mid = (base + tip) / 2 + V(0.03, 0, 0.02) * e
            tube([base, mid, tip], 0.018 * e, black)
    elif i == 3:   # Verliebt
        heart3d(P + V(0.07, 0, 0.03) * e, 0.78 * e, mat('herz_rot', '#e0245e', 0, 0.2, coat=1), depth=0.3)
    elif i == 4:   # Fröhlich (zugekniffen)
        e = e * 1.35
        pts = [P + V(0.07, -0.27, -0.06) * e, P + V(0.08, -0.15, 0.13) * e, P + V(0.08, 0, 0.19) * e, P + V(0.08, 0.15, 0.13) * e, P + V(0.07, 0.27, -0.06) * e]
        tube(pts, 0.065 * e, black, res=16)
        for k in (-1, 1):
            sph(P + V(0.07, 0.27 * k, -0.07) * e, 0.066 * e, black, seg=16, rings=8)
        sph(P + V(0.06, 0.3 * sd, -0.22) * e, (0.03 * e, 0.13 * e, 0.08 * e), mat('baeckchen', '#ff8fb0', 0, 0.5), seg=20, rings=10)

# ---------------------------------------------------------------- Mund (am Kühlergrill)
def smile(P, m, k=1.0):
    wh = mat('laecheln', '#fbfbfb', 0, 0.25, coat=0.6)
    pts = [P + V(0.06, -0.62 * k, 0.16 * k) * m, P + V(0.07, -0.42 * k, -0.1 * k) * m, P + V(0.08, 0, -0.24 * k) * m, P + V(0.07, 0.42 * k, -0.1 * k) * m, P + V(0.06, 0.62 * k, 0.16 * k) * m]
    tube(pts, 0.075 * m, wh, res=16)
    for sd in (1, -1):
        sph(P + V(0.06, 0.64 * k * sd, 0.18 * k) * m, 0.085 * m, wh, seg=16, rings=8)

def mund(i, P, m):
    if i == 1:
        smile(P, m)
    elif i == 2:   # Schnurrbart
        br = fuzzy('bart', '#7a4a24', 120, 0.35)
        for sd in (1, -1):
            c = [V(0.12, 0.0, 0.06), V(0.13, 0.3 * sd, -0.02), V(0.12, 0.6 * sd, -0.04), V(0.1, 0.84 * sd, 0.08), V(0.08, 0.9 * sd, 0.26), V(0.08, 0.78 * sd, 0.33)]
            r = [(0.1, 0.15), (0.11, 0.16), (0.08, 0.12), (0.055, 0.08), (0.035, 0.045), (0.015, 0.015)]
            loft([P + p * m for p in c], [(a * m, b * m) for a, b in r], br, n=48, seg=24, up=(0, 0, 1))
        sph(P + V(0.14, 0, 0.06) * m, (0.12 * m, 0.14 * m, 0.16 * m), br, seg=24, rings=12)
    elif i == 3:   # Zunge raus
        smile(P, m, 0.85)
        pk = mat('zunge', '#ff6f8a', 0, 0.25, coat=0.6)
        c = [P + V(0.08, 0, -0.18) * m, P + V(0.13, 0, -0.36) * m, P + V(0.16, 0, -0.52) * m, P + V(0.16, 0, -0.58) * m]
        loft(c, [(0.15 * m, 0.05 * m), (0.17 * m, 0.06 * m), (0.13 * m, 0.05 * m), (0.02 * m, 0.02 * m)], pk, n=30, seg=24, up=(1, 0, 0))
        tube([P + V(0.17, 0, -0.24) * m, P + V(0.2, 0, -0.4) * m, P + V(0.21, 0, -0.5) * m], 0.012 * m, mat('zunge_dunkel', '#d9475f', 0, 0.4))
    elif i == 4:   # Breites Grinsen
        out = [(-0.72, 0.14)] + [(math.cos(math.pi + math.pi * t / 40) * 0.72, math.sin(math.pi + math.pi * t / 40) * 0.5 + 0.14) for t in range(1, 40)] + [(0.72, 0.14)]
        out = [(u * m, v * m) for u, v in out]
        puffy(out, 0.02 * m, mat('mund_innen', '#5a1420', 0, 0.5), P + V(0.04, 0, 0) * m, FRONT, bevel=0.03 * m)
        rbox(P + V(0.1, 0, 0.05) * m, (0.05 * m, 1.1 * m, 0.15 * m), (0, 0, 0), mat('zaehne', '#fafaf5', 0, 0.2, coat=0.6), 0.03 * m)
        sph(P + V(0.08, 0, -0.24) * m, (0.06 * m, 0.3 * m, 0.1 * m), mat('zunge', '#ff6f8a', 0, 0.25, coat=0.6), seg=24, rings=10)
        rim = [P + V(0.07 * m, u, v) for u, v in out[::4]] + [P + V(0.07, out[-1][0], out[-1][1])]
        rim = rim + [rim[0]]
        tube(rim, 0.04 * m, mat('lippe', '#fbfbfb', 0, 0.25, coat=0.6), res=8)

# ---------------------------------------------------------------- Kuscheltiere (auf dem Armaturenbrett)
def freund(i, P, f):
    black = mat('schwarz_glanz', '#141414', 0, 0.12, coat=1)
    if i == 1:   # Teddybär
        fur = fuzzy('teddy', '#b8783f', 90, 0.4); lt = fuzzy('teddy_hell', '#e8c9a0', 90, 0.3)
        sph(P + V(0, 0, 0.17) * f, (0.15 * f, 0.17 * f, 0.19 * f), fur)
        sph(P + V(0.06, 0, 0.17) * f, (0.1 * f, 0.12 * f, 0.13 * f), lt)
        sph(P + V(0.01, 0, 0.44) * f, 0.15 * f, fur)
        for sd in (1, -1):
            sph(P + V(-0.01, 0.12 * sd, 0.57) * f, (0.03 * f, 0.06 * f, 0.06 * f), fur, seg=20, rings=10)
            sph(P + V(0.015, 0.12 * sd, 0.57) * f, (0.012 * f, 0.035 * f, 0.035 * f), lt, seg=16, rings=8)
            sph(P + V(0.05, 0.17 * sd, 0.24) * f, (0.06 * f, 0.055 * f, 0.12 * f), fur, rot=(0.5 * sd, 0, 0))
            sph(P + V(0.13, 0.09 * sd, 0.05) * f, (0.11 * f, 0.065 * f, 0.06 * f), fur)
            sph(P + V(0.235, 0.09 * sd, 0.05) * f, (0.012 * f, 0.05 * f, 0.05 * f), lt, seg=16, rings=8)
            sph(P + V(0.13, 0.055 * sd, 0.49) * f, 0.022 * f, black, seg=16, rings=8)
        sph(P + V(0.12, 0, 0.41) * f, (0.06 * f, 0.075 * f, 0.055 * f), lt)
        sph(P + V(0.175, 0, 0.43) * f, (0.022 * f, 0.03 * f, 0.022 * f), black, seg=16, rings=8)
        tube([P + V(0.17, -0.03, 0.385) * f, P + V(0.178, 0, 0.375) * f, P + V(0.17, 0.03, 0.385) * f], 0.006 * f, black)
        sph(P + V(0.015, 0, 0.34) * f, (0.13 * f, 0.16 * f, 0.03 * f), mat('schleifchen', '#d1243a', 0, 0.4), seg=24, rings=8)
    elif i == 2:   # Wackeldackel
        fur = fuzzy('dackel', '#8b5a2b', 100, 0.3); dk = fuzzy('dackel_dunkel', '#5a3418', 100, 0.3)
        g = 1.15 * f
        sph(P + V(-0.03, 0, 0.13) * g, (0.24 * g, 0.09 * g, 0.09 * g), fur)
        for dx in (0.13, -0.17):
            for sd in (1, -1):
                sph(P + V(dx, 0.06 * sd, 0.045) * g, (0.035 * g, 0.03 * g, 0.06 * g), dk, seg=16, rings=8)
        loft([P + V(0.12, 0, 0.16) * g, P + V(0.14, 0, 0.24) * g, P + V(0.13, 0, 0.3) * g], [0.06 * g, 0.055 * g, 0.06 * g], fur, n=12, seg=20, up=(1, 0, 0))
        sph(P + V(0.13, 0, 0.34) * g, (0.1 * g, 0.09 * g, 0.085 * g), fur)
        sph(P + V(0.24, 0, 0.32) * g, (0.1 * g, 0.05 * g, 0.045 * g), fur)
        sph(P + V(0.335, 0, 0.33) * g, 0.022 * g, black, seg=16, rings=8)
        for sd in (1, -1):
            sph(P + V(0.2, 0.045 * sd, 0.38) * g, 0.018 * g, black, seg=16, rings=8)
            sph(P + V(0.1, 0.095 * sd, 0.27) * g, (0.05 * g, 0.022 * g, 0.11 * g), dk, rot=(0.2 * sd, 0.15, 0))
        tube([P + V(-0.25, 0, 0.16) * g, P + V(-0.3, 0, 0.22) * g, P + V(-0.31, 0, 0.29) * g], 0.018 * g, fur)
        torus(0.07 * g, 0.012 * g, P + V(0.13, 0, 0.27) * g, (0, math.radians(-20), 0), mat('halsband', '#d1243a', 0, 0.4), maj=32, mino=8)
    elif i == 3:   # Plüschherz mit Gesicht
        heart3d(P + V(0.0, 0, 0.27) * f, 0.5 * f, fuzzy('pluesch_rot', '#ff4f7b', 80, 0.35), depth=0.42)
        for sd in (1, -1):
            sph(P + V(0.13, 0.08 * sd, 0.3) * f, 0.028 * f, black, seg=16, rings=8)
            sph(P + V(0.12, 0.14 * sd, 0.24) * f, (0.01 * f, 0.04 * f, 0.025 * f), mat('baeckchen', '#ffb3c6', 0, 0.6), seg=12, rings=6)
        tube([P + V(0.13, -0.05, 0.23) * f, P + V(0.14, 0, 0.2) * f, P + V(0.13, 0.05, 0.23) * f], 0.01 * f, black)
    elif i == 4:   # Quietscheente
        yel = mat('ente', '#ffd21f', 0, 0.22, coat=1); org = mat('schnabel', '#ff8a1a', 0, 0.3, coat=1)
        sph(P + V(0, 0, 0.13) * f, (0.21 * f, 0.16 * f, 0.13 * f), yel)
        sph(P + V(-0.17, 0, 0.21) * f, (0.08 * f, 0.08 * f, 0.06 * f), yel, rot=(0, math.radians(-35), 0))
        sph(P + V(0.08, 0, 0.35) * f, 0.115 * f, yel)
        sph(P + V(0.2, 0, 0.33) * f, (0.08 * f, 0.07 * f, 0.03 * f), org, seg=24, rings=10)
        for sd in (1, -1):
            sph(P + V(0.165, 0.06 * sd, 0.39) * f, 0.022 * f, black, seg=16, rings=8)
            sph(P + V(0.18, 0.065 * sd, 0.4) * f, 0.007 * f, mat('weiss_glanz', '#fbfbfb', 0, 0.2, coat=1), seg=8, rings=4)
            sph(P + V(-0.03, 0.14 * sd, 0.16) * f, (0.11 * f, 0.03 * f, 0.07 * f), yel, rot=(0, math.radians(-15), 0))

# ---------------------------------------------------------------- Aufruf
def build_item(key, A, shadow=True):
    items = []
    bau.TARGET[0] = items
    slot = key.rstrip('0123456789'); i = int(key[len(slot):])
    if slot == 'hut':
        P = Vector(A['hat']); s = A['roofw'] / 2.4
        rx, ry = hut(i, P, s)
        if shadow: shadow_blob(P, rx * s, ry * s)
    elif slot == 'augen':
        for k, sd in (('l1', 1), ('l2', -1)): auge(i, Vector(A[k]), A['es'], sd)
    elif slot == 'mund':
        mund(i, Vector(A['gr']), A['ms'])
    elif slot == 'freund':
        P = Vector(A['dash']); freund(i, P, A['fs'])
        if shadow: shadow_blob(P + Vector((0.03, 0, 0)), 0.22 * A['fs'], 0.22 * A['fs'], 0.35)
    bau.TARGET[0] = bau.PARTS
    return items
