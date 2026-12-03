# สร้างโมเดลทั้งหมดของเกมตัดหญ้าให้วัว แล้วส่งออกเป็น .glb (รันผ่าน tools/bl.py)
import bpy, math, random, os
from mathutils import Vector, Matrix, Euler
OUT = '/Users/kantaphong/งาน/tiktok/grass-cow/public/models/'
R = random.Random(7)
sc = bpy.data.scenes.get('GrassCow')
if sc:
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(sc.collection.children): bpy.data.collections.remove(c)
else: sc = bpy.data.scenes.new('GrassCow')
bpy.context.window.scene = sc
for me in list(bpy.data.meshes):
    if me.users == 0 and len(me.color_attributes) and me.color_attributes[0].name == 'Col': bpy.data.meshes.remove(me)

def hexc(h):
    h = h.lstrip('#'); h = h if len(h) == 6 else ''.join(c * 2 for c in h); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
MATS = {}
for name, rough, metal in (('matte', .85, 0), ('gloss', .32, 0), ('metal', .28, .85)):
    old = bpy.data.materials.get('GC_' + name)
    if old: bpy.data.materials.remove(old)
    m = bpy.data.materials.new('GC_' + name); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    m.use_backface_culling = False
    MATS[name] = m
MK = ['matte', 'gloss', 'metal']

class Node:
    def __init__(s, name, pivot=(0, 0, 0)):
        s.name, s.pivot = name, Vector(pivot); s.v, s.f, s.c, s.m = [], [], [], []
    def add(s, verts, faces, col, mat='matte', grad=0.0, jit=0.0):
        n = len(s.v); zs = [v.z for v in verts]; lo, hi = min(zs), max(zs)
        fn = col if callable(col) else None
        base = None if fn else hexc(col)
        s.v += [v.copy() for v in verts]
        for f in faces:
            s.f.append([i + n for i in f]); s.m.append(MK.index(mat)); j = 1 + R.uniform(-jit, jit); cc = []
            for i in f:
                k = base or hexc(fn(verts[i]))
                g = 1 - grad * (1 - (verts[i].z - lo) / max(1e-5, hi - lo))
                cc.append(tuple(min(1, x * g * j) for x in k) + (1,))
            s.c.append(cc)
    def box(s, size, loc, col, rot=(0, 0, 0), bev=.0, **k):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES', profile=.6)
        s._bm(bm, loc, rot, col, **k)
    def cyl(s, r1, r2, h, loc, col, rot=(0, 0, 0), seg=16, **k):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
        s._bm(bm, loc, rot, col, **k)
    def ball(s, r, loc, col, scale=(1, 1, 1), rot=(0, 0, 0), seg=16, noise=0, **k):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2 + 2), radius=r)
        if noise:
            for v in bm.verts: v.co *= 1 + R.uniform(-noise, noise)
        bmesh.ops.scale(bm, vec=scale, verts=bm.verts); s._bm(bm, loc, rot, col, **k)
    def _bm(s, bm, loc, rot, col, **k):
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
        bm.verts.ensure_lookup_table(); bm.verts.index_update()
        s.add([M @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], col, **k); bm.free()
    def loft(s, rings, col, seg=14, cap=True, up=(0, 0, 1), smooth=0, **k):
        # rings: [(x,y,z,rx,rz)]
        if smooth:
            out = []
            for i in range(len(rings) - 1):
                p = [Vector(rings[max(0, min(len(rings) - 1, j))]) for j in (i - 1, i, i + 1, i + 2)]
                for q in range(smooth):
                    t = q / smooth
                    out.append(.5 * ((2 * p[1]) + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3))
            out.append(Vector(rings[-1])); rings = [tuple(x) for x in out]
        vs, fs = [], []
        for i, r in enumerate(rings):
            c = Vector(r[:3]); a = Vector(rings[max(0, i - 1)][:3]); b = Vector(rings[min(len(rings) - 1, i + 1)][:3])
            t = (b - a).normalized(); u = Vector(up)
            if abs(t.dot(u)) > .95: u = Vector((0, -1, 0))
            x = t.cross(u).normalized(); z = x.cross(t).normalized()
            for q in range(seg):
                an = 2 * math.pi * q / seg
                vs.append(c + x * math.cos(an) * max(.001, r[3]) + z * math.sin(an) * max(.001, r[4]))
        for i in range(len(rings) - 1):
            for q in range(seg):
                w = (q + 1) % seg; fs.append([i * seg + q, i * seg + w, (i + 1) * seg + w, (i + 1) * seg + q])
        if cap:
            fs.append(list(range(seg))[::-1]); fs.append([(len(rings) - 1) * seg + q for q in range(seg)])
        s.add(vs, fs, col, **k)
    def tube(s, pts, r, col, seg=10, smooth=4, **k):
        rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
        s.loft([(*p, q, q) for p, q in zip(pts, rs)], col, seg=seg, smooth=smooth, **k)

def build(name, nodes, shade=40):
    col = bpy.data.collections.new(name); sc.collection.children.link(col)
    root = bpy.data.objects.new(name, None); col.objects.link(root); objs = [root]
    for n in nodes:
        me = bpy.data.meshes.new(name + '_' + n.name)
        me.from_pydata([v - n.pivot for v in n.v], [], n.f)
        ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        flat = [c for cc in n.c for c in cc]
        for i, c in enumerate(flat): ca.data[i].color_srgb = c
        used = sorted(set(n.m))
        for u in used: me.materials.append(MATS[MK[u]])
        for p, mi in zip(me.polygons, n.m): p.material_index = used.index(mi); p.use_smooth = True
        me.validate(); 
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me)
        if not n.name.startswith('leaf'): bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        me.set_sharp_from_angle(angle=math.radians(shade))
        o = bpy.data.objects.new(name + '_' + n.name, me); col.objects.link(o); o.parent = root; o.location = n.pivot; objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', use_selection=True, use_active_scene=True, export_yup=True, export_apply=True, export_animations=False)
    print(name, sum(len(n.f) for n in nodes))
    build.x = getattr(build, 'x', -40) + 6; root.location.x = build.x
P = math.pi

# ---------------- เครื่องตัดหญ้า (ก้านชี้ +Y, ไม่มีการ์ดกันหญ้า) ----------------
def mower():
    b = Node('body'); chrome, blk, red, wht = '#d5d8dc', '#1c1d20', '#e0281e', '#f2efe4'
    b.cyl(.017, .017, 1.72, (0, .46, 0), chrome, rot=(P / 2, 0, 0), seg=20, mat='metal')
    b.cyl(.0175, .0175, .16, (0, .62, 0), '#202225', rot=(P / 2, 0, 0), seg=20, mat='gloss')
    b.cyl(.0178, .0178, .07, (0, .74, 0), '#f2c21b', rot=(P / 2, 0, 0), seg=20, mat='gloss')
    b.cyl(.026, .026, .24, (0, -.2, 0), blk, rot=(P / 2, 0, 0), seg=18)          # ปลอกยางกันสะเทือน
    for i in range(5): b.cyl(.029, .029, .012, (0, -.28 + i * .042, 0), '#0f1012', rot=(P / 2, 0, 0), seg=18)
    # แคลมป์ + แฮนด์รูปตัวยู
    b.box((.07, .06, .06), (0, 0, .02), '#b8bcc2', bev=.012, mat='metal')
    for sx in (-1, 1):
        b.cyl(.008, .008, .02, (.024 * sx, .02, .055), '#55585e', mat='metal', seg=8)
        b.tube([(0, 0, .035), (.12 * sx, -.01, .04), (.26 * sx, -.05, .1), (.33 * sx, -.09, .22), (.345 * sx, -.11, .32)], .0125, chrome, mat='metal')
        b.tube([(.336 * sx, -.095, .25), (.343 * sx, -.107, .31), (.35 * sx, -.12, .41)], [.021, .024, .022], blk, smooth=3)
        for i in range(4): b.ball(.0255, (.340 * sx + .002 * i * sx, -.1 - i * .006, .28 + i * .028), '#0c0d0f', scale=(1, 1, .35), seg=12)
        b.ball(.026, (.351 * sx, -.121, .415), blk, seg=12)
    b.box((.02, .05, .05), (.325, -.115, .345), red, bev=.006, mat='gloss')         # คันเร่งแดง
    b.tube([(.335, -.1, .24), (.30, -.18, .1), (.16, -.34, .0), (.07, -.42, .03)], .008, '#101113')
    # คลัตช์ + เครื่องยนต์
    b.cyl(.075, .045, .13, (0, -.44, 0), '#c3c7cb', rot=(P / 2, 0, 0), seg=20, mat='metal')
    b.box((.25, .2, .2), (0, -.6, .0), red, bev=.045, mat='gloss')
    b.box((.2, .07, .15), (0, -.705, .0), '#26282c', bev=.025)
    for i in range(6): b.box((.012, .02, .12), (-.075 + i * .03, -.742, 0), '#0f1012', bev=.003)
    for i in range(4): b.box((.256, .1, .012), (0, -.6, .02 - i * .03), '#8d1410', bev=.004, mat='gloss')
    b.ball(.13, (0, -.6, .13), wht, scale=(1.05, .95, .62), mat='gloss', seg=22)          # ถังน้ำมันขาว
    b.cyl(.036, .036, .035, (0, -.6, .222), blk, seg=14); b.cyl(.04, .04, .012, (0, -.6, .238), '#0d0e10', seg=14)
    b.box((.09, .1, .13), (.15, -.6, -.02), '#2a2c30', bev=.02); b.cyl(.02, .02, .06, (.2, -.6, -.05), '#777a80', rot=(0, P / 2, 0), mat='metal')
    b.box((.22, .18, .06), (0, -.6, -.13), blk, bev=.02)
    b.cyl(.07, .07, .03, (0, -.5, -.02), blk, rot=(P / 2, 0, 0), seg=18)
    # หัวเกียร์
    b.cyl(.026, .03, .1, (0, 1.3, -.005), '#b9bdc3', rot=(P / 2, 0, 0), mat='metal')
    b.ball(.045, (0, 1.36, -.015), '#c4c8cd', scale=(1, 1.1, .9), mat='metal', seg=16)
    b.cyl(.06, .04, .05, (0, 1.375, -.05), '#b3b7bd', mat='metal', seg=20)
    b.cyl(.068, .068, .018, (0, 1.375, -.08), '#9a9ea5', mat='metal', seg=22)
    bl = Node('blade', (0, 1.375, -.1))
    L = [(-.06, -.03), (-.045, -.07), (.0, -.3), (.055, -.335), (.06, -.03)]
    pts = [(.05, -.06), (.062, -.26), (.02, -.33), (-.05, -.31), (-.05, -.06), (-.05, .06), (-.062, .26), (-.02, .33), (.05, .31), (.05, .06)]
    vs = [Vector((x, 1.375 + y, -.098)) for x, y in pts] + [Vector((x, 1.375 + y, -.104)) for x, y in pts]; n = len(pts)
    bl.add(vs, [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], '#3a3d42', mat='metal')
    for sg in (1, -1): # คมมีดเงา
        e = [Vector((.056 * sg, 1.375 - .1 * sg, -.096)), Vector((.0655 * sg, 1.375 - .26 * sg, -.096)), Vector((.022 * sg, 1.375 - .335 * sg, -.096)), Vector((.02 * sg, 1.375 - .31 * sg, -.096)), Vector((.05 * sg, 1.375 - .25 * sg, -.096))]
        bl.add(e, [[0, 1, 2, 3, 4]], '#e8edf2', mat='metal')
    bl.cyl(.03, .03, .03, (0, 1.375, -.11), '#8b8f96', mat='metal', seg=12)
    # แขน + มือ (เสื้อลายสก็อตคนสวน)
    h = Node('arms')
    for sx in (-1, 1):
        gx, gy, gz = .345 * sx, -.11, .335
        h.ball(.052, (gx + .006 * sx, gy - .012, gz), '#f0e2c4', scale=(.95, 1.0, .9), seg=14)
        for i in range(4): h.tube([(gx + .03 * sx, gy - .02, gz - .035 + i * .024), (gx + .012 * sx, gy + .042, gz - .035 + i * .024), (gx - .03 * sx, gy + .03, gz - .034 + i * .024)], .0145, '#efe0c0', seg=8, smooth=3)
        h.tube([(gx, gy - .03, gz + .02), (gx - .025 * sx, gy - .01, gz + .055), (gx - .03 * sx, gy + .03, gz + .05)], .015, '#efe0c0', seg=8, smooth=3)
        h.cyl(.05, .046, .05, (gx + .008 * sx, gy - .07, gz - .012), '#d2413a', rot=(P / 2.15, 0, 0), seg=14)
        def plaid(v, sx=sx):
            a = int((v.y + 3) * 45) % 4
            return '#f3efe2' if a == 0 else '#b8322a' if a == 2 else '#cf4a3c'
        h.loft([(gx + .01 * sx, gy - .08, gz - .012, .05, .05), (gx + .0 * sx, gy - .2, gz - .03, .058, .058), (gx - .02 * sx, gy - .34, gz - .05, .07, .07), (gx - .05 * sx, gy - .55, gz - .0, .085, .085)], plaid, seg=20, smooth=16)
    build('mower', [b, bl, h])

# ---------------- วัว ----------------
def cow():
    tan, dark, pale = '#dca066', '#6b4426', '#f0d9b4'
    def skin(v): return pale if v.z < .62 else ('#c98852' if v.z > 1.28 else tan)
    b = Node('body')
    b.loft([(0, .92, 1.08, .02, .02), (0, .88, 1.06, .2, .22), (0, .7, 1.04, .33, .34), (0, .35, 1.0, .38, .37), (0, 0, .98, .4, .39), (0, -.35, 1.0, .37, .37), (0, -.62, 1.04, .3, .36), (0, -.82, 1.08, .18, .26), (0, -.9, 1.1, .02, .05)], skin, seg=20, smooth=4)
    b.ball(.2, (0, -.48, 1.36), '#c98852', scale=(.8, 1.15, .85), seg=16)
    b.ball(.12, (0, .52, .66), '#f0b8a6', scale=(1, 1.1, .7))
    b.loft([(0, -.95, .95, .02, .05), (0, -.82, .78, .035, .12), (0, -.62, .68, .03, .1), (0, -.45, .68, .01, .03)], pale, seg=10, smooth=3)
    nodes = [b]
    h = Node('head', (0, -.72, 1.18))
    h.loft([(0, -.62, 1.14, .2, .3), (0, -.85, 1.28, .16, .23), (0, -1.03, 1.42, .13, .17), (0, -1.12, 1.46, .05, .06)], tan, seg=16, smooth=4)
    h.loft([(0, -.95, 1.56, .05, .05), (0, -1.0, 1.54, .14, .14), (0, -1.12, 1.46, .155, .15), (0, -1.28, 1.34, .115, .115), (0, -1.42, 1.24, .11, .1), (0, -1.5, 1.2, .07, .06)], lambda v: '#f7e6cf' if v.y < -1.33 else tan, seg=16, smooth=4)
    h.ball(.08, (0, -1.49, 1.2), '#54362c', scale=(1.25, .5, .8), mat='gloss')
    for sx in (-1, 1):
        h.ball(.016, (.045 * sx, -1.53, 1.215), '#1d100c')
        h.ball(.042, (.135 * sx, -1.1, 1.5), '#fff', seg=12, mat='gloss'); h.ball(.031, (.15 * sx, -1.115, 1.5), '#1a0f0a', seg=12, mat='gloss'); h.ball(.01, (.172 * sx, -1.135, 1.515), '#fff', seg=8)
        h.tube([(.12 * sx, -1.04, 1.56), (.2 * sx, -1.07, 1.56)], .012, dark, seg=8)
        h.loft([(.13 * sx, -.97, 1.53, .03, .02), (.24 * sx, -.95, 1.5, .03, .075), (.34 * sx, -.94, 1.44, .02, .05), (.38 * sx, -.94, 1.41, .003, .005)], '#a86d40', seg=10, smooth=3)
        h.tube([(.08 * sx, -.98, 1.62), (.17 * sx, -1.0, 1.7), (.21 * sx, -1.05, 1.82), (.17 * sx, -1.09, 1.92)], [.042, .038, .028, .004], '#efe3cb', seg=10, mat='gloss')
    h.ball(.06, (0, -1.0, 1.65), dark, scale=(1.5, .9, .7))
    h.tube([(.2, -.82, 1.2), (.14, -.9, 1.0), (0, -.94, .95), (-.14, -.9, 1.0), (-.2, -.82, 1.2), (-.12, -.78, 1.44), (.0, -.77, 1.52), (.12, -.78, 1.44), (.2, -.82, 1.2)], .022, '#d62f2a', seg=8)
    h.cyl(.075, .05, .12, (0, -.96, .89), '#e0ae2c', seg=14, mat='metal'); h.ball(.02, (0, -.96, .82), '#8a6512')
    nodes.append(h)
    for nm, x, y in (('legFL', .2, -.55), ('legFR', -.2, -.55), ('legBL', .21, .6), ('legBR', -.21, .6)):
        l = Node(nm, (x, y, .85)); k = .05 if 'B' in nm[3] else 0
        l.loft([(x, y, 1.0, .1, .15), (x, y, .82, .12, .16), (x, y + k, .55, .075, .085), (x, y + k * .5, .4, .065, .07), (x, y, .18, .05, .055), (x, y, .1, .06, .065)], lambda v: '#a56a3c' if v.z > .5 else '#efdcbc' if v.z < .3 else tan, seg=12, smooth=3)
        l.cyl(.08, .06, .12, (x, y - .015, .06), '#3b261b', seg=12); nodes.append(l)
    t = Node('tail', (0, .9, 1.15)); t.tube([(0, .86, 1.16), (0, 1.0, 1.1), (0, 1.04, .8), (0, 1.02, .55)], [.035, .03, .022, .018], tan, seg=8)
    t.ball(.06, (0, 1.02, .5), dark, scale=(.8, .8, 1.9)); nodes.append(t)
    build('cow', nodes, 60)

# ---------------- รถไถ ----------------
def tractor():
    b = Node('body'); bl, yl = '#1f7fbf', '#f3c63a'
    b.box((.62, 1.5, .5), (0, -.75, 1.15), bl, bev=.12, mat='gloss', grad=.15)
    b.box((.5, .06, .4), (0, -1.5, 1.13), '#22262b', bev=.02)
    for i in range(5): b.box((.46, .03, .02), (0, -1.535, .98 + i * .08), '#c9ced4', mat='metal')
    for sx in (-1, 1):
        b.ball(.1, (.24 * sx, -1.5, 1.32), '#fff6cf', scale=(1, .5, 1), mat='gloss'); b.box((.02, 1.1, .1), (.315 * sx, -.8, 1.2), yl, bev=.008, mat='gloss')
        b.loft([(.72 * sx, .1, 1.1, .04, .22), (.72 * sx, .25, 1.45, .04, .22), (.72 * sx, .65, 1.62, .04, .22), (.72 * sx, 1.1, 1.45, .04, .22), (.72 * sx, 1.28, 1.05, .04, .22)], bl, seg=10, smooth=4, mat='gloss', up=(1, 0, 0))
        b.cyl(.03, .03, 1.15, (.55 * sx, 1.12, 2.0), '#2c2f34', seg=8); b.cyl(.03, .03, 1.2, (.5 * sx, -.02, 1.95), '#2c2f34', seg=8)
    b.box((1.3, 1.5, .08), (0, .55, 2.58), '#e24a36', bev=.035, mat='gloss'); b.box((1.35, .12, .1), (0, -.16, 2.57), yl, bev=.03, mat='gloss')
    b.box((.9, 1.4, .3), (0, .55, .85), '#2d3136', bev=.05); b.box((.5, .45, .14), (0, .75, 1.15), '#1b1d20', bev=.05); b.box((.5, .12, .5), (0, .98, 1.42), '#1b1d20', bev=.05)
    b.cyl(.04, .03, .7, (.22, -.85, 1.7), '#33373c', seg=12); b.cyl(.055, .05, .15, (.22, -.85, 2.05), '#33373c', seg=12)
    b.tube([(0, 0, 1.2), (0, .1, 1.55)], .025, '#222', smooth=1); b.loft([(0, .12, 1.58, .2, .2), (0, .14, 1.6, .2, .2)], '#15171a', seg=20)
    # คนขับ (ลุงใส่หมวกสาน)
    b.loft([(0, .72, 1.2, .2, .15), (0, .7, 1.5, .22, .16), (0, .68, 1.75, .18, .13), (0, .68, 1.82, .06, .06)], '#d8e7e6', seg=14, smooth=3)
    b.ball(.15, (0, .66, 1.98), '#c88b5c'); b.cyl(.34, .02, .2, (0, .67, 2.12), '#e8cf8c', seg=22, grad=.2)
    for sx in (-1, 1):
        b.ball(.018, (.055 * sx, .52, 2.0), '#1a120c'); b.tube([(.2 * sx, .68, 1.66), (.26 * sx, .5, 1.45), (.13 * sx, .2, 1.58)], .05, '#c88b5c', seg=8)
        b.tube([(.1 * sx, .65, 1.2), (.17 * sx, .3, 1.2), (.17 * sx, .15, .95)], .085, '#3c4a63', seg=8)
    b.tube([(-.07, .53, 1.91), (0, .515, 1.885), (.07, .53, 1.91)], .012, '#7a3f26', seg=6); b.ball(.03, (0, .505, 1.96), '#b97c50')
    b.box((2.6, .5, .18), (0, 1.75, .5), '#d8402c', bev=.05, mat='gloss'); b.box((.12, .7, .1), (0, 1.35, .6), '#33373c')
    b.box((1.0, .12, .12), (0, -1.1, .45), '#33373c', bev=.02); b.box((.16, .4, .5), (0, -1.1, .72), '#33373c', bev=.03); b.box((1.2, .16, .16), (0, .7, .72), '#33373c', bev=.03)
    nodes = [b]
    for nm, x, y, r, w in (('wBL', .72, .7, .72, .36), ('wBR', -.72, .7, .72, .36), ('wFL', .55, -1.1, .42, .24), ('wFR', -.55, -1.1, .42, .24)):
        n = Node(nm, (x, y, r)); n.cyl(r * .9, r * .9, w, (x, y, r), '#1d1e20', rot=(0, P / 2, 0), seg=28)
        n.cyl(r * .52, r * .52, w + .03, (x, y, r), yl, rot=(0, P / 2, 0), seg=20, mat='gloss'); n.cyl(r * .18, r * .18, w + .08, (x, y, r), '#c7ccd2', rot=(0, P / 2, 0), seg=12, mat='metal')
        for i in range(16):
            a = 2 * P * i / 16
            for sx in (-1, 1): n.box((w * .52, .09, .1), (x + sx * w * .24, y + math.cos(a + .1 * sx) * r * .93, r + math.sin(a + .1 * sx) * r * .93), '#161718', rot=(a + P / 2 + .1 * sx, 0, .35 * sx))
        nodes.append(n)
    bl2 = Node('reel', (0, 1.8, .4))
    for i in range(6):
        a = 2 * P * i / 6; bl2.box((2.4, .05, .16), (0, 1.8 + math.cos(a) * .25, .4 + math.sin(a) * .25), '#c7ccd2', rot=(a, 0, 0), mat='metal')
    bl2.cyl(.08, .08, 2.5, (0, 1.8, .4), '#555', rot=(0, P / 2, 0)); nodes.append(bl2)
    build('tractor', nodes)

# ---------------- ต้นไม้ ----------------
def frond(n, base, ang, length, droop, w, col, seg=9, lift=.5, leaf=True):
    d = Vector((math.cos(ang), math.sin(ang), 0)); side = Vector((-d.y, d.x, 0)); pts = []
    for i in range(seg + 1):
        t = i / seg; pts.append(Vector(base) + d * (length * t * (1 - .18 * t)) + Vector((0, 0, lift * length * t - droop * length * t * t)))
    for sg in (1, -1):
        for i in range(1, seg):
            a, b = pts[i], pts[i + 1]; t = i / seg; ww = w * math.sin(P * min(1, .22 + t * .75)); nx = (b - a)
            tip = (a + b) / 2 + side * sg * ww + nx * .9 - Vector((0, 0, ww * .55))
            c2 = col if i % 2 else shade(col, .86)
            n.add([a, a + nx * .62, tip], [[0, 1, 2]], c2)
    n.loft([(*p, .028 * (1 - i / seg) + .006, .028 * (1 - i / seg) + .006) for i, p in enumerate(pts)], shade(col, 1.15), seg=5)
def shade(h, k): return '#%02x%02x%02x' % tuple(int(max(0, min(255, c * 255 * k))) for c in hexc(h))
def coconut():
    t = Node('trunk'); pts = [(0, 0, -.2), (.06, 0, .5), (.25, .05, 2), (.6, .1, 3.8), (1.1, .12, 5.6), (1.6, .1, 7.2)]
    t.tube(pts, [.36, .24, .19, .165, .15, .13], lambda v: '#8d7b66' if int(v.z * 5) % 2 else '#a3917a', seg=12, smooth=8)
    l = Node('leaf'); top = (1.62, .1, 7.2)
    for i in range(16): frond(l, top, i * 2.399 + .2, R.uniform(2.7, 3.3), R.uniform(.55, 1.0), .72, R.choice(['#5f9e3a', '#4e8c33', '#73ad44']), lift=R.uniform(.25, .75), seg=22)
    for i in range(6):
        a = i * 1.05; t.ball(.17, (1.62 + math.cos(a) * .27, .1 + math.sin(a) * .27, 6.98 - (i % 2) * .12), R.choice(['#7aa83c', '#9bb545', '#c08a3e']), scale=(1, 1, 1.15), seg=12)
    build('coconut', [t, l], 60)
def areca():
    t = Node('trunk'); t.tube([(0, 0, -.1), (.03, 0, 2.5), (0, .02, 5.6)], [.12, .09, .075], lambda v: '#b9b49c' if int(v.z * 4) % 3 else '#8c8a70', seg=10, smooth=12)
    t.tube([(0, .02, 5.5), (0, .02, 6.2)], [.09, .07], '#7fa94a', seg=10)
    l = Node('leaf')
    for i in range(8): frond(l, (0, .02, 6.15), i * .785 + .3, 1.7, .8, .42, R.choice(['#4c8f38', '#5d9f3f']), lift=.75, seg=14)
    for i in range(14): a = i * 2.4; t.ball(.05, (math.cos(a) * .16, .02 + math.sin(a) * .16, 5.5 - .02 * i), '#e08b2e', seg=8)
    build('areca', [t, l], 60)
def banana():
    t = Node('trunk'); t.tube([(0, 0, -.1), (0, 0, 1), (.04, 0, 2.1)], [.18, .15, .1], lambda v: '#9bb258' if int(v.z * 3) % 2 else '#86a04c', seg=12, smooth=4)
    l = Node('leaf')
    for i in range(8):
        a = i * 2.4; d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); L = R.uniform(1.5, 2.0); up = R.uniform(.6, 1.1); col = R.choice(['#69b341', '#5aa53a', '#7cc04c']); N = 8; vs = []
        for k in range(N + 1):
            q = k / N; c = Vector((0.04, 0, 2.0)) + d * L * q + Vector((0, 0, up * q * 1.5 - 1.5 * q * q)); w = .36 * math.sin(P * min(1, q * .92 + .05)) ** .6 * (q > .08) + .01
            vs += [c + s * w - Vector((0, 0, .12 * w)), c + Vector((0, 0, .05)), c - s * w - Vector((0, 0, .12 * w))]
        l.add(vs, [f for k in range(N) for f in ([3*k, 3*k+3, 3*k+4, 3*k+1], [3*k+1, 3*k+4, 3*k+5, 3*k+2])], col, jit=.06)
    for r in range(3):
        for i in range(7):
            a = i * .9 + r; t.tube([(.28 + math.cos(a) * .06, math.sin(a) * .06, 1.75 - r * .15), (.28 + math.cos(a) * .15, math.sin(a) * .15, 1.72 - r * .15), (.28 + math.cos(a) * .16, math.sin(a) * .16, 1.84 - r * .15)], [.03, .035, .012], '#e6cb3c', seg=6, smooth=2)
    t.tube([(.04, 0, 2.1), (.2, 0, 2.2), (.28, 0, 1.9), (.28, 0, 1.2)], .03, '#7d9a45', seg=6); t.ball(.1, (.28, 0, 1.1), '#8a3150', scale=(.8, .8, 1.5), seg=10)
    build('banana', [t, l], 60)
def rubber():
    t = Node('trunk'); t.tube([(0, 0, -.2), (.02, 0, 1.5), (-.04, .03, 3.2), (.05, 0, 5)], [.3, .2, .17, .1], lambda v: '#b7a78d' if (int(v.z * 6) + int(v.x * 20)) % 3 else '#948469', seg=12, smooth=8)
    t.tube([(-.12, -.18, 1.5), (.05, -.225, 1.38), (.18, -.12, 1.25)], .025, '#f4efe0', seg=6); t.cyl(.06, .085, .1, (.14, -.24, 1.1), '#26221f', seg=12); t.cyl(.07, .07, .01, (.14, -.24, 1.145), '#fbfaf2', seg=12)
    for a in (0, 2.1, 4.2): t.tube([(0, 0, 3.4), (math.cos(a) * .7, math.sin(a) * .7, 4.6), (math.cos(a) * 1.2, math.sin(a) * 1.2, 5.4)], [.11, .08, .03], '#a59578', seg=8)
    l = Node('crown')
    for x, y, z, r in ((0, 0, 6.4, 1.5), (1.1, .2, 5.7, 1.15), (-.9, .7, 5.6, 1.1), (-.3, -1.1, 5.7, 1.15), (.4, .9, 5.5, 1.0)): l.ball(r, (x, y, z), R.choice(['#4f8f3c', '#5a9b42', '#468436']), scale=(1, 1, .78), seg=14, noise=.1, grad=.35, jit=.07)
    build('rubber', [t, l], 20)

# ---------------- บ้านไม้ใต้ถุนสูง ----------------
def house():
    b = Node('b'); wood, dk, tin = '#a9774b', '#7a5233', '#b9c0c4'
    for x in (-2.7, 0, 2.7):
        for y in (-2.2, 0, 2.2): b.cyl(.13, .13, 1.9, (x, y, .95), dk, seg=10); b.cyl(.26, .2, .22, (x, y, .11), '#b8b2a6', seg=12)
    b.box((6.2, 5.2, .18), (0, 0, 1.95), dk, bev=.03)
    for i in range(24):
        c = R.choice([wood, '#b4835a', '#9d6d42', '#a57048'])
        x = -2.76 + i * .24
        b.box((.22, .08, 2.3), (x, 2.4, 3.15), c, bev=.012)
        if not (9 <= i <= 12): b.box((.22, .08, 2.3), (x, -.6, 3.15), c, bev=.012)
    for i in range(13):
        for sx in (-1, 1): b.box((.08, .22, 2.3), (sx * 2.8, -.5 + i * .24, 3.15), R.choice([wood, '#b4835a', '#9d6d42']), bev=.012)
    b.box((.9, .06, 2.0), (-.12, -.55, 3.0), '#3b2a1d')                       # ประตู
    for x in (-1.75, 1.6):
        b.box((1.1, .12, 1.0), (x, -.64, 3.3), '#e9dcc0', bev=.03); b.box((.9, .14, .8), (x, -.65, 3.3), '#27425a', mat='gloss')
        for i in (-1, 1): b.box((.5, .06, .95), (x + i * .78, -.7, 3.3), '#2f8f86', rot=(0, 0, .5 * i), bev=.02)
        for i in range(4): b.box((.03, .16, .8), (x - .3 + i * .2, -.66, 3.3), '#d9cba8')
    for i in range(13): b.box((.05, .05, .75), (-2.9 + i * .48, -2.5, 2.4), wood) if not 5 <= i <= 7 else None
    for x in (-1.85, 1.75): b.box((2.3, .08, .08), (x, -2.5, 2.8), wood, bev=.02)
    for sx in (-1, 1):
        b.box((.08, 1.9, .08), (2.95 * sx, -1.55, 2.8), wood, bev=.02); b.cyl(.08, .08, 2.2, (2.75 * sx, -2.4, 3.1), dk, seg=8)
        for i in range(4): b.box((.05, .05, .75), (2.95 * sx, -2.2 + i * .45, 2.4), wood)
    # หลังคาสังกะสี
    for sg in (-1, 1):
        n = 30
        for i in range(n):
            c = R.choice([tin, '#a9b0b3', '#c5cbce', '#b08b70' if R.random() < .35 else tin])
            b.box((.245, 3.75, .05), (-3.6 + i * .248, sg * 1.62, 4.95 + .0), c, rot=(-sg * .5, 0, 0), bev=.018, mat='gloss')
    b.box((7.3, .3, .1), (0, 0, 5.86), '#8f979b', bev=.04)
    for sx in (-1, 1):
        vs = [Vector((2.8 * sx, -2.4, 4.25)), Vector((2.8 * sx, 2.45, 4.25)), Vector((2.8 * sx, 0, 5.75))]; b.add(vs, [[0, 1, 2]], '#8a5f3b')
    # บันได
    for i in range(8): b.box((1.3, .3, .07), (0, -2.75 - i * .22, 1.8 - i * .23), wood, bev=.015)
    for sx in (-1, 1): b.box((.08, 2.7, .12), (.65 * sx, -3.5, 1.0), dk, rot=(.8, 0, 0))
    # โอ่ง + กรงนก + ผ้าขาวม้า
    for x, y, s in ((3.7, -1.2, 1), (3.9, -.1, .85), (3.6, .9, .95)):
        b.loft([(x, y, 0, .3 * s, .3 * s), (x, y, .3 * s, .5 * s, .5 * s), (x, y, .75 * s, .55 * s, .55 * s), (x, y, 1.1 * s, .36 * s, .36 * s), (x, y, 1.2 * s, .4 * s, .4 * s)], '#8d4a2b', seg=18, smooth=4, mat='gloss'); b.cyl(.43 * s, .4 * s, .06, (x, y, 1.23 * s), '#8fa1a8', seg=18)
    b.tube([(-2.7, -2.4, 1.5), (-1.6, -2.4, .95), (-.4, -2.35, .75), (.0, -1.8, .75), (.0, -.6, 1.5)], .02, '#d8cfa9') 
    b.box((1.3, .02, .9), (1.8, -2.53, 2.42), lambda v: '#c8322d' if int((v.x + 9) * 8) % 2 == 0 else '#f1ead9', bev=0)
    build('house', [b])
def props():
    # กรงนกกรงหัวจุก + เสา
    c = Node('p'); c.cyl(.05, .04, 3.4, (0, 0, 1.7), '#8a6a45', seg=8); c.tube([(0, 0, 3.3), (.25, 0, 3.5), (.5, 0, 3.4)], .03, '#8a6a45', seg=6)
    c.cyl(.004, .004, .3, (.5, 0, 3.25), '#555', seg=5)
    for k, (z, r) in enumerate(((2.3, .26), (2.7, .24), (2.95, .15))): c.loft([(.5, 0, z, r, r), (.5, 0, z + .03, r, r)], '#b23a2e' if k == 0 else '#d2a552', seg=16)
    for i in range(16):
        a = 2 * P * i / 16; x, y = math.cos(a), math.sin(a); c.tube([(.5 + x * .25, y * .25, 2.32), (.5 + x * .24, y * .24, 2.7), (.5 + x * .15, y * .15, 2.95), (.5, 0, 3.12)], .007, '#d8b062', seg=4, smooth=1)
    c.ball(.07, (.5, 0, 2.5), '#6f5946', scale=(1, 1.4, 1)); c.ball(.05, (.5, -.08, 2.58), '#2a211c'); c.ball(.03, (.5, -.08, 2.64), '#2a211c', scale=(.6, .6, 1.6)); c.ball(.02, (.53, -.1, 2.57), '#d4342b')
    build('birdcage', [c])
    f = Node('f')
    for x in (-1.5, 0, 1.5): f.cyl(.06, .055, 1.3, (x, 0, .6), '#b59a5b', seg=9)
    for z in (.4, .78, 1.12): f.cyl(.04, .04, 3.1, (0, -.06, z + R.uniform(-.03, .03)), R.choice(['#c6ab68', '#bda15c']), rot=(0, P / 2 + R.uniform(-.015, .015), 0), seg=8)
    build('fence', [f])
    h = Node('h'); 
    h.loft([(0, 0, 0, 1.5, 1.5), (0, 0, .5, 1.55, 1.55), (0, 0, 1.2, 1.2, 1.2), (0, 0, 1.8, .6, .6), (0, 0, 2.1, .08, .08)], lambda v: R.choice(['#8cb04a', '#a2bd55', '#7da342', '#b9c765']), seg=30, smooth=5)
    for i in range(260):
        a = R.uniform(0, 6.28); z = R.uniform(0, 1.9); r = 1.6 * (1 - (z / 2.2) ** 1.6) + .02; p = Vector((math.cos(a) * r, math.sin(a) * r, z)); q = Vector((math.cos(a + R.uniform(-.2, .2)) * (r + .22), math.sin(a) * (r + .22), z - R.uniform(0, .25))); s = Vector((0, 0, .03))
        h.add([p - s, p + s, q], [[0, 1, 2]], R.choice(['#9cc04f', '#b5cc5f', '#83a93f', '#c9d27a']))
    build('hay', [h], 30)
    r = Node('r')   # ราวตากยางแผ่น
    for x in (-1.6, 1.6): r.cyl(.05, .05, 1.7, (x, 0, .85), '#8d7048', seg=8)
    r.cyl(.035, .035, 3.4, (0, 0, 1.65), '#b3945c', rot=(0, P / 2, 0), seg=8)
    for i in range(7): r.box((.36, .03, .95), (-1.3 + i * .43, 0, 1.2), R.choice(['#f0e2b8', '#e6d29b', '#d9bd7c']), rot=(R.uniform(-.06, .06), 0, 0), bev=.012, jit=.03)
    build('rubbersheet', [r])
    k = Node('k')   # เขาหินปูน
    for x, y, s, hh in ((0, 0, 1, 1), (9, 3, .75, .72), (-9, 2, .85, .62), (17, 5, .6, .5)):
        def rock(v, ): return '#6f9a5b' if (int(v.x * 1.7) + int(v.z * 1.3)) % 3 else ('#b9b7a8' if int(v.z * 2 + v.x) % 2 else '#86a56c')
        k.loft([(x, y, -1, 7 * s, 5 * s), (x, y, 3 * hh, 6.6 * s, 4.8 * s), (x + .4, y, 8 * hh, 5.7 * s, 4.3 * s), (x + .2, y, 13 * hh, 4.4 * s, 3.4 * s), (x - .4, y, 16.5 * hh, 2.6 * s, 2.1 * s), (x - .4, y, 18 * hh, .4, .4)], rock, seg=22, smooth=4)
    for v in k.v: v += Vector((R.uniform(-.35, .35), R.uniform(-.35, .35), R.uniform(-.2, .2)))
    build('karst', [k], 15)
    g = Node('body')  # ไก่บ้าน
    g.loft([(0, .26, .42, .02, .02), (0, .18, .36, .1, .11), (0, 0, .3, .13, .14), (0, -.14, .34, .1, .12), (0, -.2, .46, .05, .06), (0, -.22, .54, .05, .055), (0, -.25, .57, .02, .02)], lambda v: '#c4562a' if v.y < -.1 else '#7b3a1e' if v.z > .33 else '#2e2a28', seg=14, smooth=3)
    for i in range(6): g.tube([(0, .18, .38), (.03 * (i - 2.5), .34, .56), (.05 * (i - 2.5), .44 + .02 * i, .42)], [.03, .03, .004], R.choice(['#1f3b38', '#2a5048', '#17262a']), seg=6)
    g.ball(.03, (0, -.235, .6), '#e0312a', scale=(.4, 1.3, 1)); g.cyl(.018, .002, .06, (0, -.29, .545), '#e8b23a', rot=(P / 2, 0, 0), seg=8)
    for sx in (-1, 1):
        g.ball(.012, (.045 * sx, -.25, .555), '#111', seg=8); g.ball(.1, (.11 * sx, .02, .32), '#a3481f', scale=(.35, 1.3, .8)); g.tube([(.05 * sx, 0, .2), (.05 * sx, .01, .02), (.05 * sx, -.07, .01)], .012, '#e3b04a', seg=6, smooth=1)
    build('chicken', [g], 50)
    n = Node('n')   # มะพร้าวน้ำหอม (ไอเทม)
    n.loft([(0, 0, 0, .12, .12), (0, 0, .06, .2, .2), (0, 0, .25, .22, .22), (0, 0, .36, .14, .14), (0, 0, .42, .05, .05)], lambda v: '#f4f1df' if v.z > .33 or v.z < .07 else '#7fbf45', seg=16, smooth=3, mat='gloss'); n.tube([(.02, 0, .38), (.06, 0, .62), (.15, 0, .68)], .016, '#ff5b7f', seg=8)
    build('cocodrink', [n])
    s = Node('s')   # เคียว
    s.tube([(0, 0, 0), (0, 0, .5)], [.05, .04], '#9b6b3d', seg=12, smooth=2); s.cyl(.048, .048, .08, (0, 0, .5), '#c9a14a', mat='metal')
    N = 18; vs = []
    for i in range(N + 1):
        a = -.25 + i / N * 3.5; w = .13 * math.sin(P * min(1, .12 + i / N * .88)) ** .7 + .004; cx, cz = -.38, .72
        vs += [Vector((cx + math.cos(a - .5) * .42, .0, cz + math.sin(a - .5) * .42)), Vector((cx + math.cos(a - .5) * (.42 + w), 0, cz + math.sin(a - .5) * (.42 + w)))]
    s.add(vs + [v + Vector((0, .03, 0)) for v in vs], [f for i in range(N) for f in ([2*i, 2*i+2, 2*i+3, 2*i+1], [2*N+2+2*i+1, 2*N+2+2*i+3, 2*N+2+2*i+2, 2*N+2+2*i], [2*i+1, 2*i+3, 2*N+2+2*i+3, 2*N+2+2*i+1], [2*i, 2*N+2+2*i, 2*N+2+2*i+2, 2*i+2])], '#dfe6ec', mat='metal')
    build('sickle', [s])
    for nm, cnt, H in (('sprout', 12, .8), ('tallgrass', 60, 1.9)):
        q = Node('leaf')
        for i in range(cnt):
            a = R.uniform(0, 6.28); r0 = R.uniform(0, .1 if cnt < 20 else .6); d = Vector((math.cos(a), math.sin(a), 0)); sd = Vector((-d.y, d.x, 0)) * (.05 if cnt < 20 else .06); hh = H * R.uniform(.7, 1.1); b0 = d * r0; m = b0 + d * hh * .18 + Vector((0, 0, hh * .6)); t = b0 + d * hh * .5 + Vector((0, 0, hh * .95))
            q.add([b0 - sd, b0 + sd, m + sd * .8, m - sd * .8, t], [[0, 1, 2, 3], [3, 2, 4]], R.choice(['#57a832', '#78c443', '#4a942c', '#93d352']), grad=.4)
        build(nm, [q], 60)
    w = Node('c')   # เมฆฝน
    for x, z, r in ((-.5, 1.2, .38), (0, 1.35, .52), (.5, 1.2, .4), (.15, 1.1, .4), (-.2, 1.08, .36)): w.ball(r, (x, 0, z), '#8fa5bd', seg=16, grad=.25)
    for i in range(7): w.ball(.075, (-.6 + i * .2, 0, .5 - (i % 2) * .3), '#3fa8f0', scale=(.8, .8, 1.7), mat='gloss', seg=10)
    build('raincloud', [w], 60)
    e = Node('e')   # ท่อนไม้/ตอ
    e.tube([(0, 0, -.1), (0, 0, .25), (0, 0, .5)], [.42, .32, .3], '#7c5a3c', seg=14, smooth=2); e.cyl(.28, .28, .02, (0, 0, .51), '#d6b27c', seg=14); e.cyl(.16, .16, .022, (0, 0, .512), '#b98f58', seg=14)
    build('stump', [e], 60)
for fn in (mower, cow, tractor, coconut, areca, banana, rubber, house, props):  # rubber/karst ฉบับสวยอยู่ใน models2.py ให้รันต่อจากไฟล์นี้
    fn()
try: bpy.ops.wm.save_as_mainfile(filepath='/Users/kantaphong/งาน/tiktok/grass-cow/tools/models.blend', copy=True)
except Exception as ex: print('save', ex)
