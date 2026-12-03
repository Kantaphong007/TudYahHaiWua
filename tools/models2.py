# โมเดลชุดคนใต้ + โมเดลที่ปรับให้สวยขึ้น (รันหลัง models.py): python3 tools/bl.py tools/models2.py
_src = open('/Users/kantaphong/งาน/tiktok/grass-cow/tools/models.py').read()
_src = _src[:_src.index('# ---------------- เครื่องตัดหญ้า')].replace("'GrassCow'", "'GrassCow2'").replace("'GC_' + name", "'GC2_' + name")
exec(_src)
for o in list(bpy.data.objects):
    if o.name.split('.')[0].split('_')[0] in ('rubber', 'karst'): bpy.data.objects.remove(o, do_unlink=True)   # รุ่นเก่าจาก models.py (กันชื่อซ้ำ)
def shade(h, k): return '#%02x%02x%02x' % tuple(int(max(0, min(255, c * 255 * k))) for c in hexc(h))
def leafball(n, c, r, sc, cols, cnt, size):
    for i in range(cnt):
        u = R.uniform(-.55, 1); a = R.uniform(0, 6.283); q = math.sqrt(1 - u * u)
        d = Vector((q * math.cos(a), q * math.sin(a), u)); p = Vector(c) + Vector((d.x * sc[0], d.y * sc[1], d.z * sc[2])) * r * R.uniform(.9, 1.06)
        t = d.cross(Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); o = (d * .55 + t.cross(d) * .8 + Vector((0, 0, -.25))).normalized(); s = size * R.uniform(.7, 1.3)
        k = shade(R.choice(cols), .72 + .4 * (u + .55) / 1.55)
        n.add([p, p + o * s * .5 + t * s * .28, p + o * s, p + o * s * .5 - t * s * .28], [[0, 1, 2, 3]], k)
def rubber():
    t = Node('trunk'); t.tube([(0, 0, -.2), (.02, 0, 1.5), (-.04, .03, 3.2), (.05, 0, 5)], [.3, .2, .17, .1], lambda v: '#c2b49c' if (int(v.z * 6) + int(v.x * 20)) % 3 else '#a08f74', seg=9, smooth=5)
    t.tube([(-.14, -.15, 1.55), (.03, -.215, 1.42), (.17, -.13, 1.28)], .03, '#fbf7e6', seg=6); t.tube([(.17, -.13, 1.28), (.16, -.2, 1.16)], .012, '#fffdf2', seg=5, smooth=1)
    t.cyl(.06, .095, .11, (.15, -.25, 1.1), '#26221f', seg=12); t.cyl(.085, .085, .01, (.15, -.25, 1.15), '#ffffff', seg=12)
    for a in (0, 2.1, 4.2): t.tube([(0, 0, 3.4), (math.cos(a) * .7, math.sin(a) * .7, 4.6), (math.cos(a) * 1.2, math.sin(a) * 1.2, 5.4)], [.11, .08, .03], '#a59578', seg=8)
    l = Node('crown'); cols = ['#5da544', '#6cb84c', '#4a9138', '#82c657']
    for x, y, z, r in ((0, 0, 6.4, 1.45), (1.1, .2, 5.7, 1.1), (-.9, .7, 5.6, 1.05), (-.3, -1.1, 5.7, 1.1), (.4, .9, 5.5, .95)):
        l.ball(r * .93, (x, y, z), '#3f7f33', scale=(1, 1, .78), seg=10, noise=.06, grad=.4); leafball(l, (x, y, z), r, (1, 1, .8), cols, 85, .56)
    build('rubber', [t, l], 30)
def karst():
    k = Node('k')
    def rock(x, y, s, hh):
        N, S = 30, 16; vs, fs = [], []
        ph = [R.uniform(0, 6.28) for _ in range(4)]
        for j in range(S + 1):
            t = j / S; prof = (1 - t ** 3.2) ** .62 * (1 + .13 * math.sin(t * 7 + ph[0])) + .02
            for i in range(N):
                a = 2 * math.pi * i / N; rr = prof * (1 + .1 * math.sin(a * 5 + ph[1]) + .06 * math.sin(a * 11 + ph[2] + t * 3) + R.uniform(-.025, .025))
                vs.append(Vector((x + math.cos(a) * 6.6 * s * rr, y + math.sin(a) * 4.8 * s * rr, -1 + 19 * hh * t + R.uniform(-.15, .15))))
        for j in range(S):
            for i in range(N): fs.append([j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i])
        fs.append([S * N + i for i in range(N)])
        def col(v):
            h = (v.z + 1) / (19 * hh); st = math.sin(v.x * 2.3 / s + v.y * 1.9) + .5 * math.sin(v.x * 5.1)
            if h > .84 or h < .2 + .06 * st: return '#6fa356'
            return '#d8d3c2' if st > .5 else '#b4afa1' if st > -.3 else '#8f9a86' if st > -.9 else '#7fa768'
        k.add(vs, fs, col, jit=.05)
        for i in range(int(26 * s)):
            t = R.choice([R.uniform(.78, .97), R.uniform(0, .25), R.uniform(.4, .6)]); a = R.uniform(0, 6.28); p = (1 - t ** 3.2) ** .62 * .98
            k.ball(R.uniform(.55, 1.15) * s, (x + math.cos(a) * 6.5 * s * p, y + math.sin(a) * 4.7 * s * p, -1 + 19 * hh * t), R.choice(['#5c9a48', '#6dab52', '#4f8a42', '#7fb85c']), scale=(1.1, 1.1, .85), seg=8, noise=.12, grad=.3)
    for q in ((0, 0, 1, 1), (9, 3, .75, .72), (-9, 2, .85, .62), (17, 5, .6, .5)): rock(*q)
    build('karst', [k], 25)

SKIN = '#c98e60'
def face(h, x, y, z, r, smile='#8c3a2b'):
    for sx in (-1, 1):
        h.ball(r * .19, (x + .36 * r * sx, y - r * .86, z + r * .12), '#ffffff', seg=10, mat='gloss'); h.ball(r * .12, (x + .37 * r * sx, y - r * .98, z + r * .11), '#1c120c', seg=8, mat='gloss')
        h.tube([(x + .2 * r * sx, y - r * .92, z + r * .4), (x + .52 * r * sx, y - r * .8, z + r * .42)], r * .05, '#3a2a20', seg=6, smooth=1)
        h.ball(r * .17, (x + .55 * r * sx, y - r * .75, z - r * .22), '#e58f74', scale=(1, .4, .8), seg=8); h.ball(r * .2, (x + r * .97 * sx, y, z), SKIN, scale=(.5, .8, 1.2), seg=8)
    h.ball(r * .16, (x, y - r * 1.0, z - r * .06), shade(SKIN, .93), seg=8)
    h.tube([(x - .34 * r, y - r * .85, z - r * .33), (x, y - r * .93, z - r * .5), (x + .34 * r, y - r * .85, z - r * .33)], r * .075, smile, seg=6)
def nora():
    b = Node('body'); gold, red = '#f4c030', '#d8262c'; bead = ['#e8352e', '#f7d13a', '#2b8f5a', '#2f6fd0', '#f6f1e2', '#f08a2c']
    # ขาย่อแบบโนรา + ผ้านุ่ง
    for sx in (-1, 1):
        b.tube([(.1 * sx, 0, .86), (.34 * sx, -.06, .62), (.26 * sx, .02, .3), (.28 * sx, 0, .1)], [.14, .13, .1, .065], lambda v: ['#d8262c', '#1f7a4a', '#f4c030'][int(v.z * 22) % 3] if v.z > .28 else SKIN, seg=12, smooth=7)
        b.ball(.07, (.3 * sx, -.07, .05), SKIN, scale=(.9, 1.7, .7)); b.cyl(.075, .075, .04, (.28 * sx, 0, .16), gold, seg=12, mat='metal')
    for i in range(3):
        b.box((.16 - .03 * abs(i - 1), .03, .5 - .1 * abs(i - 1)), (-.15 + i * .15, -.17, .62), bead[i * 2 % 6], bev=.01); b.box((.1, .035, .06), (-.15 + i * .15, -.175, .42), gold, bev=.01, mat='metal')
    def beads(v): return bead[(int(v.z * 26) + int((math.atan2(v.y, v.x) + 4) * 3.2)) % 6]
    b.loft([(0, 0, .8, .21, .17), (0, 0, .95, .18, .14), (0, 0, 1.15, .22, .16), (0, 0, 1.32, .24, .15), (0, 0, 1.4, .14, .11), (0, 0, 1.45, .07, .07)], beads, seg=22, smooth=7)
    b.cyl(.215, .22, .07, (0, 0, .86), gold, seg=22, mat='metal')
    b.loft([(0, 0, 1.27, .31, .22), (0, 0, 1.36, .26, .18), (0, 0, 1.44, .11, .1)], lambda v: bead[int((math.atan2(v.y, v.x) + 4) * 5 + v.z * 9) % 6], seg=24, smooth=3)
    for sx in (-1, 1): b.loft([(.05 * sx, .16, .92, .03, .05), (.12 * sx, .4, .95, .05, .1), (.18 * sx, .58, 1.12, .04, .1), (.2 * sx, .62, 1.38, .01, .02)], lambda v: gold if int(v.z * 16) % 2 else red, seg=8, smooth=6)   # หางหงส์
    h = Node('head', (0, 0, 1.46)); h.ball(.165, (0, 0, 1.6), SKIN, scale=(.92, .95, 1.08), seg=18); face(h, 0, 0, 1.6, .16)
    h.cyl(.185, .18, .05, (0, 0, 1.69), gold, seg=20, mat='metal')     # เทริด
    z = 1.72
    for r0, hh, c in ((.17, .07, red), (.15, .07, gold), (.125, .07, '#1f7a4a'), (.1, .08, gold), (.07, .09, red), (.045, .12, gold), (.022, .18, gold)):
        h.cyl(r0, r0 * .82, hh, (0, 0, z + hh / 2), c, seg=16, mat='metal' if c == gold else 'gloss'); z += hh
    for sx in (-1, 1): h.loft([(.17 * sx, 0, 1.7, .012, .05), (.22 * sx, 0, 1.8, .012, .06), (.24 * sx, 0, 1.92, .005, .01)], gold, seg=8, mat='metal'); h.tube([(.17 * sx, -.02, 1.66), (.19 * sx, -.03, 1.5), (.18 * sx, -.02, 1.34)], [.02, .03, .01], '#f6f1e2', seg=6); h.ball(.03, (.18 * sx, -.02, 1.33), red, seg=8)
    nodes = [b, h]
    for nm, sx in (('armL', 1), ('armR', -1)):
        a = Node(nm, (.23 * sx, 0, 1.34)); a.tube([(.23 * sx, 0, 1.34), (.46 * sx, -.03, 1.22), (.62 * sx, -.16, 1.42)], [.075, .065, .05], lambda v: SKIN, seg=10, smooth=6)
        for p in ((.34, -.015, 1.28), (.57, -.11, 1.35), (.6, -.14, 1.39)): a.ball(.078, (p[0] * sx, p[1], p[2]), gold, scale=(.6, 1, 1), seg=10, mat='metal')
        a.ball(.06, (.64 * sx, -.18, 1.47), SKIN, scale=(.8, .8, 1.1), seg=10)
        for i in range(4): a.tube([(.64 * sx, -.2 + i * .018, 1.51), (.67 * sx, -.22 + i * .03, 1.6), (.72 * sx, -.2 + i * .04, 1.7), (.8 * sx, -.16 + i * .05, 1.75)], [.016, .014, .011, .003], lambda v: gold if v.z > 1.6 else SKIN, seg=6)
        nodes.append(a)
    build('nora', nodes, 50)
def puppet():
    # ตัวตลกหนังตะลุง (ออกแบบเอง) แผ่นหนังแบน ฉลุลาย เสียบไม้ หันหน้า -Y
    def plate(n, pts, col, th=.05, y=0):
        N = len(pts); vs = [Vector((x, y - th / 2, z)) for x, z in pts] + [Vector((x, y + th / 2, z)) for x, z in pts]
        n.add(vs, [list(range(N)), list(range(2 * N - 1, N - 1, -1))] + [[i, (i + 1) % N, N + (i + 1) % N, N + i] for i in range(N)], col)
    def oval(cx, cz, rx, rz, k=20): return [(cx + math.cos(2 * math.pi * i / k) * rx, cz + math.sin(2 * math.pi * i / k) * rz) for i in range(k)]
    ink, red, gold, gr = '#c98a45', '#c2382c', '#ffd56a', '#2f8a63'; dk = '#4a2a14'
    b = Node('body'); b.cyl(.035, .025, 1.6, (0, .06, .2), '#c99f62', seg=8)
    plate(b, [(-.25, 1.0), (-.42, 1.35), (-.35, 1.9), (-.1, 2.15), (.2, 2.15), (.42, 1.85), (.62, 1.5), (.6, 1.2), (.35, .98)], ink)
    plate(b, [(-.34, 1.12), (-.44, .75), (-.5, .42), (.0, .36), (.08, .44), (.16, .36), (.55, .42), (.45, .8), (.42, 1.1)], red, .06)
    for i in range(4):
        for j in range(3): plate(b, oval(-.32 + i * .23 + j * .03, .52 + j * .2, .05, .05, 8), gold, .075)
    plate(b, [(-.4, 1.06), (.45, 1.06), (.46, 1.16), (-.41, 1.16)], gr, .075)
    for x in (-.3, .28): plate(b, [(x - .09, .44), (x + .1, .44), (x + .09, .1), (x + .25, .02), (x + .25, -.03), (x - .1, -.03)], ink)
    plate(b, oval(.3, 1.38, .05, .05, 8), gold, .07)
    for i in range(5):
        for k in range(4): plate(b, oval(-.22 + i * .13 + k * .02, 1.35 + k * .2, .03, .05, 8), dk, .06)
    h = Node('head', (.05, 0, 2.1)); plate(h, [(-.12, 2.08), (-.3, 2.3), (-.33, 2.62), (-.15, 2.85), (.15, 2.9), (.34, 2.78), (.42, 2.58), (.6, 2.54), (.66, 2.44), (.58, 2.38), (.36, 2.36), (.3, 2.3), (.2, 2.08)], ink)
    plate(h, oval(.18, 2.66, .12, .1), '#f7efe0', .07); plate(h, oval(.22, 2.65, .05, .05, 10), dk, .09); [plate(h, oval(-.1 + i * .09, 2.22 + (i % 2) * .05, .022, .022, 6), dk, .065) for i in range(4)]; plate(h, oval(-.2, 2.5, .07, .12, 12), red, .07)
    plate(h, [(-.34, 2.7), (-.2, 2.95), (.1, 3.02), (.36, 2.86), (.42, 2.78)], red, .08); plate(h, [(-.05, 3.0), (-.18, 3.25), (.02, 3.12), (.12, 3.3), (.14, 3.0)], gold, .08)
    j = Node('jaw', (.25, 0, 2.3)); plate(j, [(.2, 2.3), (.56, 2.3), (.6, 2.22), (.52, 2.14), (.3, 2.12), (.16, 2.2)], ink); plate(j, [(.34, 2.31), (.38, 2.35), (.43, 2.31), (.48, 2.35), (.53, 2.3)], '#f7efe0', .06)
    nodes = [b, h, j]
    for nm, ox, y in (('armL', .34, -.07), ('armR', -.3, .07)):
        a = Node(nm, (ox, y, 1.9)); plate(a, [(ox - .09, 1.95), (ox + .09, 1.95), (ox + .4, 1.5), (ox + .9, 1.75), (ox + .98, 1.9), (ox + 1.06, 1.78), (ox + 1.0, 1.62), (ox + .42, 1.28), (ox + .28, 1.3)], '#b87838', .04, y); plate(a, oval(ox + .4, 1.4, .06, .06, 8), gold, .06, y)
        a.cyl(.015, .015, 1.5, (ox + .95, y, .95), '#c99f62', seg=6); nodes.append(a)
    build('puppet', nodes, 30)
def granny():
    b = Node('body'); bat = ['#7c2f8f', '#e0549a', '#f3c44a', '#2aa39a']
    b.loft([(0, 0, .04, .23, .2), (0, 0, .4, .24, .21), (0, 0, .8, .22, .19), (0, 0, .9, .2, .17)], lambda v: bat[(int(v.z * 9) * 2 + int((math.atan2(v.y, v.x) + 4) * 2.4)) % 4], seg=26, smooth=8)
    b.loft([(0, 0, .84, .23, .2), (0, 0, 1.05, .24, .2), (0, 0, 1.25, .2, .15), (0, 0, 1.34, .07, .07)], '#fbf3e4', seg=18, smooth=4)
    for i in range(4): b.ball(.016, (0, -.2 + i * .012, .92 + i * .09), '#e0549a', seg=8)
    b.tube([(-.2, .02, 1.28), (-.08, -.17, 1.05), (.12, -.2, .9)], [.045, .05, .05], lambda v: '#c8322d' if int(v.z * 24) % 2 else '#f4ecd8', seg=8, smooth=8)
    for sx in (-1, 1): b.ball(.07, (.1 * sx, -.08, .04), '#3e7fc0', scale=(1, 1.7, .6))
    h = Node('head', (0, 0, 1.34)); h.ball(.17, (0, 0, 1.5), SKIN, seg=18, scale=(1, .95, 1.02)); face(h, 0, 0, 1.5, .17, '#c43a3a')
    h.ball(.175, (0, .05, 1.55), '#dcd9d2', scale=(1.02, .9, .9), seg=16); h.ball(.08, (0, .2, 1.6), '#e8e5de')
    h.cyl(.38, .025, .22, (0, .01, 1.72), '#ecd28e', seg=26, grad=.2); h.cyl(.385, .38, .015, (0, .01, 1.615), '#c9a65e', seg=26); h.tube([(-.16, -.02, 1.62), (-.14, -.1, 1.36), (0, -.12, 1.33), (.14, -.1, 1.36), (.16, -.02, 1.62)], .01, '#e0549a', seg=6)
    nodes = [b, h]
    for nm, sx in (('armL', 1), ('armR', -1)):
        a = Node(nm, (.2 * sx, 0, 1.22)); a.tube([(.2 * sx, 0, 1.22), (.34 * sx, -.02, 1.02), (.3 * sx, -.2, .92)], [.075, .06, .045], lambda v: '#fbf3e4' if v.z > 1.0 else SKIN, seg=10, smooth=6); a.ball(.05, (.29 * sx, -.23, .92), SKIN, seg=10)
        if sx < 0: a.tube([(-.29, -.25, .72), (-.29, -.25, 1.02)], .022, '#9b6b3d', seg=8, smooth=1); a.loft([(-.29, -.25, 1.02, .02, .02), (-.36, -.25, 1.2, .04, .015), (-.52, -.25, 1.24, .035, .012), (-.62, -.25, 1.14, .005, .004)], '#dfe6ec', seg=8, mat='metal', smooth=4)
        nodes.append(a)
    build('granny', nodes, 55)
def teashop():
    b = Node('b'); w, d = '#a9774b', '#6f4a2c'
    for x in (-1.7, 1.7):
        for y, h in ((-1.1, 2.5), (1.1, 2.1)): b.cyl(.06, .055, h, (x, y, h / 2), '#b59a5b', seg=9)
    n = 16
    for i in range(n):
        for lay in range(3): b.box((.27, 1.05, .05), (-1.95 + i * .26, -1.0 + lay * .95, 2.62 - lay * .2), R.choice(['#c9ab62', '#b6964f', '#d6ba74', '#a98a48']), rot=(-.2, R.uniform(-.04, .04), 0), bev=.012, jit=.05)
    b.box((3.2, .55, .08), (0, -.75, 1.0), w, bev=.02); b.box((3.1, .06, .9), (0, -.55, .52), lambda v: '#2f9e8f' if int((v.x + 9) * 3) % 2 else '#f2e7c8')
    for i in range(16): b.box((.2, .05, .16), (-1.5 + i * .2, -1.05, .9), ['#e2412f', '#f7c93a', '#2f9e8f', '#f4efe0'][i % 4], rot=(0, .78, 0))
    for x in (-1, 0, 1): b.cyl(.18, .2, .06, (x, -1.55, .5), '#e2412f', seg=16, mat='gloss'); b.cyl(.035, .035, .5, (x, -1.55, .25), '#8b8f96', seg=8, mat='metal'); b.cyl(.15, .17, .03, (x, -1.55, .015), '#55585e', seg=14)
    b.cyl(.17, .19, .34, (-1.15, -.7, 1.22), '#c9ced4', seg=18, mat='metal'); b.cyl(.14, .17, .06, (-1.15, -.7, 1.42), '#aab0b7', seg=18, mat='metal'); b.ball(.03, (-1.15, -.7, 1.47), '#1c1d20'); b.tube([(-.98, -.7, 1.25), (-.85, -.7, 1.38), (-.8, -.7, 1.4)], .025, '#c9ced4', seg=8, mat='metal')
    for i, c in enumerate(('#d98245', '#d98245', '#8a4a22', '#e8a05f')): x = -.45 + i * .2; b.cyl(.055, .045, .16, (x, -.85, 1.12), c, seg=12, mat='gloss'); b.cyl(.056, .055, .025, (x, -.85, 1.21), '#fff2df', seg=12)
    b.cyl(.2, .2, .04, (.75, -.75, 1.07), '#2b2d31', seg=18); 
    for i in range(3): b.cyl(.14, .14, .02, (.75, -.75, 1.1 + i * .022), R.choice(['#e9c27a', '#dcae5e']), seg=14)
    for i in range(5): b.tube([(1.25 + .07 * (i % 2), -.72, 1.06 + i * .05), (1.42, -.72, 1.08 + i * .05)], .03, '#dc9a3f', seg=6, smooth=1)
    for i in range(7): b.ball(.09, (-1.5 + i * .5, -1.4, 2.5), ['#e2412f', '#f7c93a', '#2f9e8f'][i % 3], scale=(1, 1, 1.25), mat='gloss', seg=10)
    b.box((1.9, .06, .5), (0, -1.5, 2.95), '#7a4a22', bev=.03)
    b.box((1.0, .5, .05), (0, .9, 1.2), d, bev=.02)
    for i in range(6): b.cyl(.07, .07, .25, (-.4 + i * .16, .9, 1.35), ['#e2412f', '#f7c93a', '#3f7db5'][i % 3], seg=10, mat='gloss')
    build('teashop', [b])
def sidecar():
    b = Node('b'); rd = '#d63a2f'
    b.loft([(0, .65, .7, .08, .06), (0, .35, .78, .14, .1), (0, -.05, .78, .13, .13), (0, -.35, .85, .09, .1), (0, -.55, .95, .04, .05)], rd, seg=12, smooth=4, mat='gloss'); b.box((.26, .7, .1), (0, .4, .86), '#1c1d20', bev=.04)
    b.box((.16, .3, .25), (0, .05, .45), '#8b8f96', bev=.04, mat='metal'); b.tube([(.0, -.55, .95), (0, -.72, .5), (0, -.78, .32)], .035, '#c9ced4', mat='metal')
    b.tube([(-.3, -.35, 1.12), (0, -.5, 1.02), (.3, -.35, 1.12)], .02, '#c9ced4', mat='metal'); b.ball(.1, (0, -.63, .9), '#fff6cf', mat='gloss', scale=(1, .7, 1))
    for y in (-.8, .65):
        b.loft([(0, y, 0, 0, 0)] * 0 or [(0, y, .3, .28, .28)] * 1 + [(0.001, y, .3, .28, .28)], '#1d1e20') if False else None
        b.cyl(.3, .3, .1, (0, y, .3), '#1d1e20', rot=(0, math.pi / 2, 0), seg=22); b.cyl(.2, .2, .11, (0, y, .3), '#b9bdc3', rot=(0, math.pi / 2, 0), seg=18, mat='metal'); b.cyl(.05, .05, .14, (0, y, .3), '#333', rot=(0, math.pi / 2, 0), seg=10)
    b.cyl(.28, .28, .1, (1.35, .1, .28), '#1d1e20', rot=(0, math.pi / 2, 0), seg=22); b.cyl(.18, .18, .11, (1.35, .1, .28), '#b9bdc3', rot=(0, math.pi / 2, 0), seg=18, mat='metal')
    b.box((1.0, 1.6, .06), (.75, .05, .5), '#7a5233', bev=.02)
    for x in (.27, 1.23): b.box((.05, 1.6, .3), (x, .05, .68), '#2f8fbf', bev=.015, mat='gloss'); [b.cyl(.025, .025, 1.2, (x, y, 1.15), '#c9ced4', seg=8, mat='metal') for y in (-.7, .8)]
    for y in (-.73, .83): b.box((1.0, .05, .3), (.75, y, .68), '#f3c63a', bev=.015, mat='gloss')
    b.box((1.25, 1.85, .06), (.75, .05, 1.78), '#e24a36', bev=.02); [b.box((.14, 1.87, .064), (.3 + i * .3, .05, 1.782), '#f6f1e2') for i in range(4)]; b.box((.35, .1, .06), (.14, .4, .55), '#8b8f96', mat='metal')
    for i in range(9): b.ball(R.uniform(.13, .17), (.48 + (i % 3) * .27, -.35 + (i // 3) * .4, .68), R.choice(['#7aa83c', '#9bb545']), seg=10)
    for i in range(3): b.tube([(.5 + i * .25, -.6, 1.65), (.5 + i * .25, -.62, 1.35), (.5 + i * .25, -.6, 1.15)], [.03, .07, .02], '#e6cb3c', seg=8)
    build('sidecar', [b], 45)
def kolae():
    b = Node('b'); pal = ['#e0352b', '#f7c93a', '#1f9e8f', '#2f6fd0', '#f4efe0', '#ef7f2a']
    N = 24; sec = 9; vs, fs = [], []
    for i in range(N + 1):
        t = i / N * 2 - 1; hw = .85 * (1 - abs(t) ** 2.4) + .02; zt = .75 + 1.15 * abs(t) ** 3.2; zb = .0 + .75 * abs(t) ** 4; y = t * 3.4
        for q in range(sec): a = -math.pi / 2 + math.pi * q / (sec - 1); vs.append(Vector((math.sin(a) * hw, y, zb + (zt - zb) * (1 - math.cos(a) ** 1.0))))
    for i in range(N):
        for q in range(sec - 1): fs.append([i * sec + q, i * sec + q + 1, (i + 1) * sec + q + 1, (i + 1) * sec + q])
    def paint(v):
        t = abs(v.y / 3.4); zt = .75 + 1.15 * t ** 3.2; zb = .75 * t ** 4; h = (v.z - zb) / max(.01, zt - zb)
        return '#e0352b' if h > .93 else '#f7c93a' if h > .75 else pal[int((v.y + 9) * 2.2 + h * 5) % 6] if h > .35 else '#f4efe0' if h > .1 else '#1f9e8f'
    b.add(vs, fs, paint); b.add([v * .93 + Vector((0, 0, .07)) for v in vs], [f[::-1] for f in fs], '#8a5f3b')
    for y in (-1.6, -.5, .6, 1.7): b.box((1.5 * (1 - (abs(y) / 3.4) ** 2.4), .22, .06), (0, y, .62), '#a9774b', bev=.015)
    for sg in (-1, 1):
        b.loft([(0, 3.3 * sg, 1.7, .07, .07), (0, 3.55 * sg, 2.1, .09, .06), (0, 3.45 * sg, 2.5, .05, .04), (0, 3.2 * sg, 2.6, .01, .01)], lambda v: pal[int(v.z * 8) % 6], seg=10, smooth=5)
        for i, c in enumerate(('#e0352b', '#f7c93a', '#1f9e8f')): b.box((.03, .02, .5), (.1 * (i - 1), 3.38 * sg, 1.85), c, rot=(.2 * sg, .15 * (i - 1), 0))
    build('kolae', [b], 40)
def monkey():
    f, fc = '#8a6238', '#e9c69a'; b = Node('body')
    b.loft([(0, .04, .18, .1, .1), (0, .03, .3, .17, .15), (0, 0, .48, .14, .12), (0, 0, .56, .07, .07)], lambda v: fc if v.y < -.06 and v.z < .5 else f, seg=18, smooth=4)
    b.tube([(0, .14, .22), (0, .34, .2), (0, .46, .42), (0, .36, .62), (0, .28, .56)], [.03, .028, .025, .022, .015], f, seg=8)
    for sx in (-1, 1): b.tube([(.09 * sx, 0, .22), (.2 * sx, -.12, .24), (.17 * sx, -.14, .04)], [.07, .055, .04], f, seg=10); b.ball(.05, (.17 * sx, -.18, .03), fc, scale=(.8, 1.5, .6), seg=10)
    h = Node('head', (0, 0, .56)); h.ball(.16, (0, 0, .68), f, seg=18); h.ball(.12, (0, -.07, .66), fc, scale=(1.05, .75, .95), seg=16); h.ball(.07, (0, -.14, .6), '#f1d5ae', scale=(1.2, .8, .8), seg=12)
    for sx in (-1, 1): h.ball(.06, (.16 * sx, .0, .69), fc, scale=(.5, .8, 1), seg=10); h.ball(.032, (.05 * sx, -.145, .7), '#fff', seg=10, mat='gloss'); h.ball(.022, (.052 * sx, -.165, .7), '#1a0f0a', seg=8, mat='gloss'); h.ball(.009, (.015 * sx, -.2, .62), '#3a2418', seg=6)
    h.tube([(-.05, -.19, .58), (0, -.2, .56), (.05, -.19, .58)], .009, '#7a3f26', seg=6); h.ball(.06, (0, 0, .83), f, scale=(.6, .9, .8), seg=8)
    nodes = [b, h]
    for nm, sx in (('armL', 1), ('armR', -1)): a = Node(nm, (.12 * sx, 0, .5)); a.tube([(.12 * sx, 0, .5), (.25 * sx, -.02, .38), (.24 * sx, -.16, .28)], [.05, .042, .036], f, seg=10); a.ball(.045, (.24 * sx, -.19, .27), fc, seg=10); nodes.append(a)
    build('monkey', nodes, 60)
def goat():
    sk = lambda v: '#3a2c24' if v.y > .28 or v.z < .28 else '#f5efe2' if v.y > -.1 else '#b87a48'
    b = Node('body'); b.loft([(0, .5, .66, .02, .02), (0, .44, .64, .14, .15), (0, .2, .6, .2, .2), (0, -.1, .6, .2, .2), (0, -.34, .66, .15, .18), (0, -.46, .7, .03, .05)], sk, seg=16, smooth=5); b.tube([(0, .46, .74), (0, .54, .86), (0, .6, .84)], [.04, .035, .01], '#3a2c24', seg=8)
    h = Node('head', (0, -.38, .74)); h.loft([(0, -.32, .7, .11, .13), (0, -.45, .86, .085, .1), (0, -.5, 1.0, .05, .06)], '#b87a48', seg=12, smooth=3)
    h.loft([(0, -.42, 1.06, .04, .04), (0, -.48, 1.04, .095, .1), (0, -.62, .95, .075, .08), (0, -.74, .88, .05, .05), (0, -.77, .86, .02, .02)], lambda v: '#f5efe2' if abs(v.x) < .03 else '#b87a48', seg=14, smooth=4); h.tube([(0, -.7, .83), (0, -.7, .74), (0, -.67, .66)], [.035, .03, .004], '#f5efe2', seg=8)
    for sx in (-1, 1):
        h.ball(.03, (.085 * sx, -.53, 1.02), '#fff', seg=10, mat='gloss'); h.ball(.021, (.1 * sx, -.54, 1.02), '#1a0f0a', seg=8, mat='gloss'); h.loft([(.07 * sx, -.43, 1.06, .02, .015), (.18 * sx, -.43, 1.02, .02, .045), (.26 * sx, -.45, .93, .004, .008)], '#8a5730', seg=8, smooth=3)
        h.tube([(.04 * sx, -.43, 1.12), (.06 * sx, -.38, 1.24), (.1 * sx, -.28, 1.3)], [.026, .02, .004], '#6e5f4e', seg=8)
        h.ball(.01, (.02 * sx, -.775, .87), '#2a1a14', seg=6)
    nodes = [b, h]
    for nm, x, y in (('legFL', .11, -.28), ('legFR', -.11, -.28), ('legBL', .11, .34), ('legBR', -.11, .34)): l = Node(nm, (x, y, .5)); l.tube([(x, y, .58), (x, y, .32), (x, y, .06)], [.075, .045, .035], '#3a2c24' if 'B' in nm else '#8a5730', seg=10); l.cyl(.045, .035, .07, (x, y - .005, .035), '#1f1712', seg=10); nodes.append(l)
    build('goat', nodes, 60)
def fruits():
    n = Node('n')   # สะตอ
    for i in range(6):
        a = i * 1.05; d = Vector((math.cos(a), math.sin(a), 0)); pts = [Vector((0, 0, .95)) + d * .04]
        for k in range(1, 8): t = k / 7; pts.append(Vector((0, 0, .95 - t * .85)) + d * (.06 + .2 * math.sin(t * 2.4)) + Vector((-d.y, d.x, 0)) * .05 * math.sin(t * 7))
        n.loft([(*p, .075 if 0 < k < 7 else .015, .018) for k, p in enumerate(pts)], R.choice(['#6cb83c', '#7cc848', '#5aa632']), seg=8, smooth=3, up=(d.x, d.y, .01))
        for p in pts[1:-1]: n.ball(.062, tuple(p), '#8fd656', seg=8, scale=(1, 1, .9), mat='gloss')
    n.tube([(0, 0, .9), (0, 0, 1.1)], .045, '#8a6a45', seg=8, smooth=1); n.cyl(.07, .07, .06, (0, 0, .98), '#e0352b', seg=12); build('petai', [n], 60)
    d = Node('d')   # ทุเรียน
    d.ball(.26, (0, 0, .3), '#8fa53a', scale=(1, 1, 1.2), seg=14)
    for i in range(150):
        u = 1 - 2 * (i + .5) / 150; a = i * 2.39996; q = math.sqrt(1 - u * u); v = Vector((q * math.cos(a), q * math.sin(a), u)); p = Vector((v.x * .25, v.y * .25, v.z * .3 + .3)); t = v.orthogonal().normalized(); s = v.cross(t); r = .04
        d.add([p + t * r, p + s * r, p - t * r, p - s * r, p + v * .085], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], R.choice(['#a9bc46', '#94a83a', '#bccb57']))
    d.tube([(0, 0, .6), (.01, 0, .72), (.05, 0, .8)], [.04, .035, .04], '#7a5a35', seg=8); build('durian', [d], 20)
    t = Node('t')   # ชาชัก (แก้ว)
    t.cyl(.15, .2, .5, (0, 0, .25), '#d98245', seg=20, mat='gloss'); t.cyl(.205, .2, .09, (0, 0, .5), '#fff0da', seg=20)
    for i in range(7): t.ball(.07, (math.cos(i) * .11, math.sin(i) * .11, .56), '#fff6e6', seg=8)
    t.tube([(.19, 0, .42), (.34, 0, .36), (.33, 0, .18), (.17, 0, .14)], .025, '#e9eef2', seg=8, mat='gloss'); build('teaglass', [t], 50)
def extras():
    # กลองทับ + โหม่ง (วงโนรา)
    g = Node('g')
    for x in (-.35, .35): g.loft([(x, 0, 0, .1, .1), (x, 0, .25, .08, .08), (x, 0, .45, .16, .16), (x, 0, .6, .18, .18)], '#8d4a2b', seg=18, smooth=4, mat='gloss'); g.cyl(.18, .18, .02, (x, 0, .61), '#f2e6cd', seg=18); g.cyl(.185, .185, .05, (x, 0, .57), '#e0352b', seg=18)
    g.cyl(.04, .04, 1.4, (-.6, .5, .7), '#7a4a22', seg=8); g.cyl(.04, .04, 1.4, (.6, .5, .7), '#7a4a22', seg=8); g.cyl(.04, .04, 1.4, (0, .5, 1.38), '#e0352b', rot=(0, math.pi / 2, 0), seg=8)
    g.cyl(.36, .36, .08, (0, .5, .85), '#d9a93a', rot=(math.pi / 2, 0, 0), seg=28, mat='metal'); g.ball(.1, (0, .44, .85), '#e8bd4c', mat='metal'); build('drums', [g], 45)
for fn in (rubber, karst, nora, puppet, granny, teashop, sidecar, kolae, monkey, goat, fruits, extras): fn()
