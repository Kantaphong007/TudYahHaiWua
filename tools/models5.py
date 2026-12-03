# โอ่งสมบัติ: python3 tools/bl.py tools/models5.py
_src = open('/Users/kantaphong/งาน/tiktok/grass-cow/tools/models.py').read()
_src = _src[:_src.index('# ---------------- เครื่องตัดหญ้า')].replace("'GrassCow'", "'GrassCow5'").replace("'GC_' + name", "'GC5_' + name")
exec(_src)
def jar():
    j = Node('j'); j.loft([(0, 0, 0, .28, .28), (0, 0, .25, .46, .46), (0, 0, .58, .5, .5), (0, 0, .86, .34, .34), (0, 0, .95, .38, .38), (0, 0, 1.0, .38, .38)], lambda v: '#e0a43a' if abs(v.z - .55) < .06 else '#8d4a2b', seg=22, smooth=5, mat='gloss')
    for i in range(22): a = i * 2.4; r = .3 * math.sqrt((i + .5) / 22); j.cyl(.085, .085, .025, (math.cos(a) * r, math.sin(a) * r, 1.02 + .1 * (1 - r / .3) + R.uniform(0, .03)), '#ffd23e', rot=(R.uniform(-.6, .6), R.uniform(-.6, .6), 0), seg=12, mat='gloss')
    build('jar', [j], 50)
jar()
