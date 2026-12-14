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
