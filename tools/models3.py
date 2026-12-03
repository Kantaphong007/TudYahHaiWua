# ขวดน้ำสมุนไพร: python3 tools/bl.py tools/models3.py
_src = open('/Users/kantaphong/งาน/tiktok/grass-cow/tools/models.py').read()
_src = _src[:_src.index('# ---------------- เครื่องตัดหญ้า')].replace("'GrassCow'", "'GrassCow3'").replace("'GC_' + name", "'GC3_' + name")
exec(_src)
def herb():
    b = Node('b'); Z = []
    def rad(z):
        if z < .012: return .038 + z * .5
        if z < .255:
            r = .0455
            if .15 < z < .24: r -= .0028 * (1 + math.cos((z - .15) / .0225 * 2 * P)) * .5
            elif z < .145: r -= .0016 * (1 + math.cos(z / .02 * 2 * P)) * .5
            return r
        t = min(1, (z - .255) / .065); return .0455 + (.0145 - .0455) * (t * t * (3 - 2 * t))
    def col(v):
        z = v.z
        if z > .288: return '#dfe3d2'
        if z > .281: return '#d9b87c'
        k = z / .281; a, c = hexc('#5e2a06'), hexc('#8f4c12'); m = [a[i] + (c[i] - a[i]) * k for i in range(3)]
        if .15 < z < .24 and abs(rad(z) - .0455) < .0005: m = [min(1, x * 1.15) for x in m]
        return '#%02x%02x%02x' % tuple(int(x * 255) for x in m)
    n = 74; b.loft([(0, 0, i / n * .33, rad(i / n * .33), rad(i / n * .33)) for i in range(n + 1)], col, seg=28, mat='gloss')
    b.cyl(.0165, .0165, .008, (0, 0, .322), '#2f7d86', seg=20, mat='gloss')
    b.cyl(.0185, .0175, .03, (0, 0, .341), '#17181a', seg=20)
    for i in range(20): b.box((.002, .002, .026), (math.cos(i * P / 10) * .0185, math.sin(i * P / 10) * .0185, .341), '#0c0d0e', rot=(0, 0, i * P / 10))
    h = Node('hand'); g = '#efe0c0'
    h.ball(.045, (.052, .012, .13), g, scale=(.7, 1, 1.15), seg=14)
    for i in range(4): h.tube([(.05, .03, .1 + i * .022), (.012, .06, .1 + i * .022), (-.036, .042, .1 + i * .022)], .013, g, seg=8, smooth=3)
    h.tube([(.05, -.02, .14), (.02, -.054, .16), (-.02, -.05, .165)], .0135, g, seg=8, smooth=3)
    h.cyl(.042, .046, .04, (.1, .03, .105), '#c23a2c', rot=(0, P / 2.3, .2), seg=14)
    h.loft([(.11, .03, .1, .045, .045), (.22, .06, .05, .055, .055), (.42, .12, -.06, .075, .075)], lambda v: '#f3ece2' if int((v.x + 1) * 22) % 3 == 0 else '#d8402f', seg=18, smooth=8)
    build('herb', [b, h], 50)
herb()
