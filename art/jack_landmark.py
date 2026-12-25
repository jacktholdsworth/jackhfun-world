"""Create the original Jack landmark in Blender; units are metres.
Run: blender -b -t 2 --python art/jack_landmark.py
Exports a compact GLB with independent stone, enamel, brass and engraved text.
"""
import bpy, math, os, random
from mathutils import Vector
random.seed(27)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def material(name, rgb, roughness=.8, metallic=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=roughness
    p.inputs['Metallic'].default_value=metallic
    m.diffuse_color=(*rgb,1)
    return m
stone=material('Millstone grit',(.52,.40,.28))
stone2=material('Warm stone',(.63,.50,.36))
stone3=material('Weathered stone',(.43,.35,.27))
enamel=material('Deep forest enamel',(.075,.22,.15),.48)
cream=material('Warm ivory lettering',(.96,.83,.57),.53)
brass=material('Antique brass',(.66,.40,.14),.4,.35)
def cube(name,loc,dim,mat,bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    ob=bpy.context.object;ob.name=name;ob.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.data.materials.append(mat)
    mod=ob.modifiers.new('Rounded hand-cut edges','BEVEL');mod.width=bevel;mod.segments=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob
# A low dressed-stone plinth, offset joints and rounded enamel plaque.
cube('Ground plinth',(0,0,.13),(4.8,1.05,.26),stone3,.075)
for row in range(2):
    for i in range(6):
        x=-1.94+i*.77+(0.03 if row else 0)
        cube('Dressed block %d-%d'%(row,i),(x,0,.40+row*.30),(.73,.78,.28),[stone,stone2,stone3][(i+row*2)%3],.045)
cube('Coping',(0,0,.90),(4.75,.97,.20),stone2,.065)
cube('Enamel plaque',(0,0,1.48),(4.52,.33,1.12),enamel,.10)
for side in (-1,1):
    y=.18*side
    for x in (-2.04,2.04):
        cube('Brass end trim',(x,y,1.48),(.07,.035,.90),brass,.012)
    for z in (1.02,1.94):
        cube('Brass long trim',(0,y,z),(4.10,.035,.05),brass,.012)
def text(name,body,loc,size,mat,side):
    curve=bpy.data.curves.new(name,type='FONT');curve.body=body;curve.align_x='CENTER';curve.align_y='CENTER';curve.size=size;curve.extrude=.014;curve.bevel_depth=.006;curve.bevel_resolution=2
    ob=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(ob);ob.location=loc
    ob.rotation_euler=(math.pi/2,0,0 if side==-1 else math.pi)
    curve.materials.append(mat)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.convert(target='MESH');ob.select_set(False)
    return ob
for side in (-1,1):
    text('Raised wordmark','jackh.fun',(0,side*.187,1.60),.76,cream,side)
    text('Raised tagline','GAMES  /  AI  /  WRITING',(0,side*.189,1.22),.23,cream,side)
    for x in (-1.97,1.97):
        for z in (1.08,1.88):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=.035,location=(x,side*.21,z))
            ob=bpy.context.object;ob.name='Brass stud';ob.data.materials.append(brass)
# Apply every modifier and export all selected meshes, with origin at ground.
bpy.ops.object.select_all(action='SELECT')
os.makedirs('static/jack/models',exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('static/jack/models/jack-landmark.glb'),export_format='GLB',export_yup=True,export_apply=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('jack-landmark.blend'))
