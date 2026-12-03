# งูบองหลา (จงอาง): python3 tools/bl.py tools/models4.py
_src = open('/Users/kantaphong/งาน/tiktok/grass-cow/tools/models.py').read()
_src = _src[:_src.index('# ---------------- เครื่องตัดหญ้า')].replace("'GrassCow'", "'GrassCow4'").replace("'GC_' + name", "'GC4_' + name")
exec(_src)
def cobra():
    dk, md, pale, cream = '#2e3320', '#4d5430', '#c9bf86', '#e9d79a'
    def cy(z):
        k = [(.06, .12), (.16, .1), (.32, .06), (.46, .03), (.6, .02), (.72, 0), (.82, -.03), (.87, -.06)]
        for (z0, y0), (z1, y1) in zip(k, k[1:]):
            if z <= z1: return y0 + (y1 - y0) * max(0, (z - z0) / (z1 - z0))
        return -.06
    def back(v):
        if v.y < cy(v.z) - .004 and abs(v.x) < .85 * wid(v.z): return '#f0dfa0' if int(v.z * 34) % 3 else '#cfa551'
        return pale if int(v.z * 13) % 4 == 0 else md if abs(v.x) < .05 else dk
    def wid(z): return .06 if z < .34 else .235 if z < .78 else .07
    h = Node('head')
    h.loft([(0, .12, .0, .05, .05), (0, .1, .14, .05, .05), (0, .07, .3, .055, .048), (0, .045, .4, .1, .036), (0, .03, .5, .2, .028), (0, .02, .6, .245, .026), (0, .005, .69, .215, .028), (0, -.02, .78, .11, .04), (0, -.06, .87, .065, .05)], back, seg=32, smooth=6)
    h.loft([(0, .06, .86, .035, .035), (0, .0, .895, .085, .06), (0, -.1, .89, .1, .058), (0, -.19, .868, .07, .044), (0, -.24, .85, .028, .024)], lambda v: md if v.z > .87 else cream, seg=16, smooth=4, mat='gloss')
    for sx in (-1, 1):
        h.ball(.023, (.078 * sx, -.12, .912), '#e8a21a', seg=10, mat='gloss'); h.ball(.014, (.091 * sx, -.13, .914), '#120b06', scale=(.6, .7, 1.3), seg=8)
        h.box((.03, .05, .01), (.072 * sx, -.115, .938), dk, rot=(0, .35 * sx, -.2 * sx), bev=.003)
        h.cyl(.002, .006, .035, (.022 * sx, -.2, .83), '#fffdf2', seg=6)
        h.tube([(0, -.23, .845), (.004 * sx, -.28, .842), (.022 * sx, -.32, .85)], [.005, .004, .001], '#c21f2d', seg=5, smooth=2)
    s = Node('seg'); s.ball(.062, (0, 0, .055), lambda v: cream if v.z < .03 else pale if abs(v.y) < .014 else md if v.z > .085 else dk, scale=(1, 1.75, .9), seg=14, mat='gloss')
    build('cobra', [h, s], 60)
cobra()
