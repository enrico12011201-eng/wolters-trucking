# =====================================================================
#  Wolters Trucking – Bausteine für die Blender-Modelle (LKW + Schmuck)
# =====================================================================
import bpy, bmesh, math
from mathutils import Vector

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

MATS = {}
def _nodes(m):
    try: m.use_nodes = True
    except Exception: pass
    return m.node_tree

def mat(name, color, metal=0.0, rough=0.45, emit=0.0, alpha=1.0, coat=0.0, sheen=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    b = _nodes(m).nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*lin(color), 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(color), 1)
        b.inputs['Emission Strength'].default_value = emit
    if coat:
        try: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.08
        except Exception: pass
    if sheen:
        try: b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Tint'].default_value = (1, 1, 1, 1)
        except Exception: pass
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'DITHERED'
        except Exception: pass
    MATS[name] = m
    return m

def fuzzy(name, color, scale=60, strength=0.35):
    """Plüsch/Fell: matt, Glanzsaum, feine Unebenheit"""
    if name in MATS: return MATS[name]
    m = mat(name, color, 0, 0.95, sheen=0.8)
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = 0.02
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def gradient_shadow(name='kontaktschatten', strength=0.5):
    """dunkler, weich auslaufender Fleck (Kontaktschatten unter dem Schmuck)"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); nt = _nodes(m)
    b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = 1
    tc = nt.nodes.new('ShaderNodeTexCoord'); gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0, 0, 0)
    mth = nt.nodes.new('ShaderNodeMath'); mth.operation = 'MULTIPLY'; mth.inputs[1].default_value = strength
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    nt.links.new(gr.outputs['Fac'], pw.inputs[0]); nt.links.new(pw.outputs[0], mth.inputs[0]); nt.links.new(mth.outputs[0], b.inputs['Alpha'])
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    MATS[name] = m
    return m

def M(key):
    return {
        'glass': lambda: mat('glass', '#3c5266', 0.0, 0.03, alpha=0.42, coat=1),
        'sglass': lambda: mat('sglass', '#1d2a35', 0.0, 0.05, alpha=0.85, coat=1),
        'interior': lambda: mat('interior', '#4a4f57', 0, 0.8),
        'seat': lambda: mat('seat', '#5d6570', 0, 0.85),
        'bagglas': lambda: mat('bagglas', '#2c3d4c', 0.0, 0.05, coat=1),
        'dark': lambda: mat('dark', '#2a2d33', 0.1, 0.6),
        'plastic': lambda: mat('plastic', '#33363c', 0.0, 0.55),
        'grille': lambda: mat('grille', '#15171a', 0.3, 0.4),
        'chrome': lambda: mat('chrome', '#e3e8ee', 1.0, 0.12),
        'steel': lambda: mat('steel', '#9aa3ad', 0.8, 0.3),
        'rim': lambda: mat('rim', '#c9ced4', 0.6, 0.3),
        'light': lambda: mat('light', '#fff6d8', 0, 0.15, 4.0),
        'lens': lambda: mat('lens', '#e9f1f7', 0.0, 0.05, coat=1),
        'rear': lambda: mat('rear', '#ff2a1a', 0, 0.25, 2.5),
        'orange_l': lambda: mat('orange_l', '#ffa020', 0, 0.25, 1.8),
        'tire': lambda: mat('tire', '#1c1d20', 0, 0.82),
        'bolt': lambda: mat('bolt', '#dfe3e8', 0.9, 0.2),
        'white': lambda: mat('white', '#eef1f4', 0, 0.35),
        'plate': lambda: mat('plate', '#f4f4ef', 0, 0.4),
        'euro': lambda: mat('euro', '#1e4fb0', 0, 0.4),
        'wood': lambda: mat('wood', '#a8743f', 0, 0.75),
        'wood2': lambda: mat('wood2', '#c99257', 0, 0.75),
        'alu': lambda: mat('alu', '#b4bcc4', 0.65, 0.32),
        'yellow': lambda: mat('yellow', '#f2b705', 0, 0.4, coat=0.5),
        'reflect': lambda: mat('reflect', '#e8402a', 0, 0.3, 0.6),
    }[key]()

PARTS = []
CUTTERS = []      # Schnittkörper müssen mit dem LKW mitgedreht werden
TARGET = [PARTS]       # wohin neue Teile gesammelt werden (LKW oder Schmuck)

def _register(o):
    TARGET[0].append(o)
    return o

def smooth(o, angle=35):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        try: bpy.ops.object.shade_smooth()
        except Exception: pass

def finish(o, m, bev=0.0, seg=3, sm=True, angle=35):
    if bev > 0:
        md = o.modifiers.new('Bevel', 'BEVEL'); md.width = bev; md.segments = seg; md.limit_method = 'ANGLE'
        try: md.harden_normals = False
        except Exception: pass
    if m is not None: o.data.materials.append(m)
    if sm: smooth(o, angle)
    return _register(o)

def box(x0, x1, y0, y1, z0, z1, m, bev=0.04, name='Teil', seg=3):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.active_object; o.name = name
    o.scale = (max(abs(x1 - x0), 1e-4), max(abs(y1 - y0), 1e-4), max(abs(z1 - z0), 1e-4))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bev, seg)

def rbox(center, size, rot, m, bev=0.03, name='Teil'):
    """Quader mit Drehung; rot = Zahl (um y) oder (rx, ry, rz)"""
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.active_object; o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = (0, rot, 0) if isinstance(rot, (int, float)) else rot
    return finish(o, m, bev)

def cyl(r, depth, loc, rot, m, verts=40, bev=0.0, name='Teil', seg=3):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    return finish(o, m, bev, seg)

def cone(r1, r2, depth, loc, rot, m, verts=40, name='Teil'):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    return finish(o, m)

def sph(loc, scale, m, seg=32, rings=16, name='Teil', half=False, rot=(0, 0, 0)):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    if half:
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
        bm.to_mesh(o.data); bm.free()
    o.scale = scale if isinstance(scale, (tuple, list)) else (scale, scale, scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, angle=80)

def torus(R, r, loc, rot, m, scale=(1, 1, 1), name='Teil', maj=48, mino=16):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=maj, minor_segments=mino, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, angle=80)

def mesh_obj(name, verts, faces, m, bev=0.0, seg=3, angle=35):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return finish(o, m, bev, seg, angle=angle)

def prism(profile, y0, y1, m, bev=0.0, seg=3, name='Teil', angle=35):
    """Profil in der x-z-Ebene (gegen den Uhrzeigersinn), quer in y extrudiert"""
    n = len(profile)
    verts = [(x, y0, z) for x, z in profile] + [(x, y1, z) for x, z in profile]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    return mesh_obj(name, verts, faces, m, bev, seg, angle)

def zprism(profile, z0, z1, m, bev=0.0, seg=3, name='Teil'):
    """Profil in der x-y-Ebene, nach oben extrudiert"""
    n = len(profile)
    verts = [(x, y, z0) for x, y in profile] + [(x, y, z1) for x, y in profile]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    return mesh_obj(name, verts, faces, m, bev, seg)

def arc_prism(cx, cz, r0, r1, a0, a1, y0, y1, m, steps=24, bev=0.01, name='Teil'):
    """Bogen (z. B. Kotflügel) um (cx, cz) in der x-z-Ebene, Winkel in Grad"""
    out = [(cx + r1 * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), cz + r1 * math.sin(math.radians(a0 + (a1 - a0) * i / steps))) for i in range(steps + 1)]
    inn = [(cx + r0 * math.cos(math.radians(a1 - (a1 - a0) * i / steps)), cz + r0 * math.sin(math.radians(a1 - (a1 - a0) * i / steps))) for i in range(steps + 1)]
    pts = out + inn
    if sum((pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1]) for i in range(len(pts))) < 0: pts = pts[::-1]
    return prism(pts, y0, y1, m, bev, 2, name, angle=60)

def cut(o, cutter_box, m_inside):
    """Öffnung in ein Teil schneiden; die neuen Innenflächen bekommen m_inside"""
    x0, x1, y0, y1, z0, z1 = cutter_box
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    c = bpy.context.active_object; c.name = 'Schnitt'
    c.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    c.data.materials.append(m_inside)
    md = o.modifiers.new('Schnitt', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c
    try: md.solver = 'EXACT'; md.material_mode = 'TRANSFER'
    except Exception: pass
    c.hide_render = True; c.hide_viewport = True
    CUTTERS.append(c)
    return c

def cut_cyl(o, x, z, r, y0, y1, m_inside):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=abs(y1 - y0), location=(x, (y0 + y1) / 2, z), rotation=(math.pi / 2, 0, 0))
    c = bpy.context.active_object; c.name = 'Schnitt'; c.data.materials.append(m_inside)
    md = o.modifiers.new('Radkasten', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c
    try: md.solver = 'EXACT'; md.material_mode = 'TRANSFER'
    except Exception: pass
    c.hide_render = True; c.hide_viewport = True
    CUTTERS.append(c)
    return c

# ---------- weiche Formen entlang einer Linie (Ohren, Geweih, Schnurrbart …)
def spline(ctrl, n):
    """Catmull-Rom durch die Kontrollpunkte, n Punkte"""
    P = [Vector(p) for p in ctrl]
    if len(P) == 2: return [P[0].lerp(P[1], i / (n - 1)) for i in range(n)]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    segs = len(P) - 3; out = []
    for i in range(n):
        t = i / (n - 1) * segs; k = min(int(t), segs - 1); u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u))
    return out

def interp(vals, n):
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(vals) - 1); k = min(int(t), len(vals) - 2); u = t - k
        a, b = vals[k], vals[k + 1]
        if isinstance(a, (tuple, list)): out.append(tuple(a[j] + (b[j] - a[j]) * u for j in range(len(a))))
        else: out.append(a + (b - a) * u)
    return out

def loft(ctrl, radii, m, n=40, seg=24, up=(0, 0, 1), name='Teil', caps=True):
    """Schlauch entlang ctrl; radii = Zahlen oder (r_quer, r_hoch) für flache Querschnitte"""
    pts = spline(ctrl, n); rs = interp(radii, n)
    U = Vector(up).normalized()
    verts, faces = [], []
    for i, p in enumerate(pts):
        T = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        N = U - T * U.dot(T)
        if N.length < 1e-5: N = Vector((1, 0, 0)) - T * T.x
        N.normalize(); B = T.cross(N)
        r = rs[i]; ra, rb = (r, r) if not isinstance(r, tuple) else r
        for k in range(seg):
            a = 2 * math.pi * k / seg
            verts.append(p + B * (math.cos(a) * ra) + N * (math.sin(a) * rb))
    for i in range(n - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg
            faces.append([a, b, b + seg, a + seg])
    if caps:
        c0 = len(verts); verts.append(pts[0]); c1 = len(verts); verts.append(pts[-1])
        for k in range(seg):
            faces.append([c0, (k + 1) % seg, k])
            faces.append([c1, (n - 1) * seg + k, (n - 1) * seg + (k + 1) % seg])
    return mesh_obj(name, verts, faces, m, angle=180)

def heart_pts(size=1.0, n=72):
    """Herzumriss in der Ebene (u, v), Höhe ≈ size"""
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3; y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 32 * size, (y + 2) / 30 * size))
    return pts

def puffy(outline, depth, m, loc, rot, name='Teil', bevel=None):
    """flache Form mit runder, aufgeblähter Kante (Kurve mit Füllung)"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    sp = cu.splines.new('POLY'); sp.points.add(len(outline) - 1)
    for i, (u, v) in enumerate(outline): sp.points[i].co = (u, v, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude = depth; cu.bevel_depth = bevel if bevel is not None else depth; cu.bevel_resolution = 6
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    cu.materials.append(m)
    return _register(o)

def tube(ctrl, r, m, name='Teil', res=12):
    """dünner Schlauch als Kurve (Schnurrbarthaare, Wimpern, Luftschlangen)"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(ctrl) - 1)
    for i, p in enumerate(ctrl):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.resolution_u = res
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    cu.materials.append(m)
    return _register(o)

# ---------- Holdout (unsichtbar, verdeckt aber)
def holdout_mat(name='holdout', see_through=0.0):
    """see_through > 0: teilweise durchsichtig (für Glas, hinter dem Schmuck sitzt)"""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); nt = _nodes(m)
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nd)
    out = [nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL'][0]
    h = nt.nodes.new('ShaderNodeHoldout')
    if see_through > 0:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
        mx.inputs['Fac'].default_value = see_through
        nt.links.new(h.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs['Surface'])
        try: m.surface_render_method = 'DITHERED'
        except Exception: pass
    else:
        nt.links.new(h.outputs[0], out.inputs['Surface'])
    return m
