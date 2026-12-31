# Fotografa em Blender (Cycles) a maquete tirada por exportar.mjs. Gratuito, corre no processador.
# python fotografar.py <casa.glb> <pasta> [vistas separadas por vírgulas] [largura] [amostras]
import json, math, os, struct, sys
import bpy
from mathutils import Matrix, Vector
from PIL import Image

glb, pasta = sys.argv[1:3]
pedidas = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else None
W, N = int(sys.argv[4]) if len(sys.argv) > 4 else 1800, int(sys.argv[5]) if len(sys.argv) > 5 else 160
with open(glb, 'rb') as f:
    f.seek(12); n, _ = struct.unpack('<II', f.read(8)); J = json.loads(f.read(n))
X = J['nodes'][J['scenes'][0]['nodes'][0]]['extras']
Y2Z = Matrix.Rotation(math.pi / 2, 4, 'X')  # three.js tem o Y para cima, o Blender o Z

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
S = bpy.context.scene
C = S.cycles
S.render.engine = 'CYCLES'; C.samples = N; C.use_denoising = True; C.max_bounces = 10; C.sample_clamp_indirect = 6
S.render.resolution_x, S.render.resolution_y = W, W * 5 // 8
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
S.view_settings.use_white_balance = True

def vidro(m):  # deixa entrar o sol; o reflexo é igual dos dois lados, senão uma chapa fina fica preta vista de cima
    t = m.node_tree; t.nodes.clear(); nw, ln = t.nodes.new, t.links.new
    o, mix, tr, gl, fr = (nw('ShaderNode' + k) for k in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'BsdfGlossy', 'LayerWeight'))
    tr.inputs[0].default_value = (.93, .97, .96, 1); gl.inputs['Roughness'].default_value = .01; fr.inputs[0].default_value = .12
    ln(fr.outputs['Facing'], mix.inputs[0]); ln(tr.outputs[0], mix.inputs[1]); ln(gl.outputs[0], mix.inputs[2]); ln(mix.outputs[0], o.inputs[0])
for m in bpy.data.materials:
    p = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if p and p.inputs['Alpha'].default_value < .5 and not p.inputs['Alpha'].is_linked: vidro(m)
for o in S.objects:
    if o.name.split('.')[0] == 'teto': o['teto'] = True
# Nos cantos as paredes sobrepõem-se com os topos à mesma altura, o que dá manchas pretas.
for i, o in enumerate(o for o in S.objects if o.type == 'MESH' and o.active_material and o.active_material.name == 'parede'):
    for v in o.data.vertices: v.co.z += v.co.z * i * 2e-5

w = S.world = bpy.data.worlds.new('ceu'); w.use_nodes = True; T = w.node_tree
sky, bg = T.nodes.new('ShaderNodeTexSky'), T.nodes['Background']
d = (Y2Z @ Vector(X['sol'])).normalized()
sky.sun_elevation = max(math.radians(24), math.asin(d.z)); sky.sun_rotation = math.atan2(d.x, d.y); sky.sun_disc = False
T.links.new(sky.outputs[0], bg.inputs[0])
sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); S.collection.objects.link(sol)
e = sky.sun_elevation; k = math.hypot(d.x, d.y)
sol.rotation_euler = Vector((d.x / k * math.cos(e), d.y / k * math.cos(e), math.sin(e))).to_track_quat('Z', 'Y').to_euler()
sol.data.angle = math.radians(1.2); sol.data.color = (1, .93, .82)
bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, -.16)); chao = bpy.context.object
m = bpy.data.materials.new('chao'); m.use_nodes = True; chao.data.materials.append(m)
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.6, .53, .43, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
cam.data.sensor_fit = 'VERTICAL'; cam.data.clip_start = .05
os.makedirs(pasta, exist_ok=True)
for nome, v in X['camaras'].items():
    if pedidas and nome not in pedidas: continue
    a = v['m']; cam.matrix_world = Y2Z @ Matrix([a[i::4] for i in range(4)])
    maq = nome == 'maquete'; cam.data.angle_y = math.radians(v['fov'] * (.76 if maq else 1))
    fora = maq or v.get('div') in ('terraco', 'varanda')
    for o in S.objects:
        if o.get('teto'): o.hide_render = maq
    bg.inputs[1].default_value = .11 if fora else .3; sol.data.energy = 2.6 if fora else 5; S.view_settings.exposure = .3 if fora else 1.55; S.view_settings.white_balance_temperature = 8000 if fora else 8600
    S.render.image_settings.file_format = 'PNG'; S.render.filepath = os.path.join(pasta, nome + '.png'); bpy.ops.render.render(write_still=True)
    im = Image.open(S.render.filepath).convert('RGB'); im.save(os.path.join(pasta, nome + '.webp'), quality=84, method=6)
    im.resize((640, 400), Image.LANCZOS).save(os.path.join(pasta, nome + '-mini.webp'), quality=74, method=6)
    os.remove(S.render.filepath)
