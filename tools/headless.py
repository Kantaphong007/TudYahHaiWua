# ปั้นโมเดลโดยไม่ต้องเปิด Blender: Blender -b --factory-startup -P tools/headless.py -- tools/models5.py
import sys, bpy
f = sys.argv[sys.argv.index('--') + 1]
def SCN(sc): bpy.context.window_manager.windows[0].scene = sc
src = open(f).read().replace("exec(_src)", "exec(_src.replace('bpy.context.window.scene = sc', 'SCN(sc)'))")
exec(compile(src, f, 'exec'), {'SCN': SCN, '__name__': '__main__'})
