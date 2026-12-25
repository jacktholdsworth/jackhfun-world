"""Adapt the existing CC0 Mint Pomeranian asset; never replace its mesh.
Run: blender -b -t 2 --python-exit-code 1 --python art/mignon/adapt_mint.py
The reference photo is not committed or uploaded to any third party.
"""
import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector
out=Path('art/mignon/output');out.mkdir(parents=True,exist_ok=True)
src=out/'original.glb'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert meshes, 'No imported mesh'
bpy.context.view_layer.update()
corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
lo=Vector([min(p[i] for p in corners) for i in range(3)])
hi=Vector([max(p[i] for p in corners) for i in range(3)])
center=(lo+hi)/2
span=hi-lo
assert max(span)>0
# Preserve the original model topology and all material maps; gently shift
# warm coat pigments toward Mignon's golden-orange and cream colour range.
# Work in linear colour as Blender exposes image pixels.
import numpy as np
changed=[]
for m in list(bpy.data.materials):
    if not m.use_nodes:continue
    for p in m.node_tree.nodes:
        if p.type!='BSDF_PRINCIPLED':continue
        links=p.inputs['Base Color'].links
        if not links:continue
        tex=links[0].from_node
        if tex.type!='TEX_IMAGE' or not tex.image:continue
        im=tex.image
        if im.name in changed:continue
        pix=np.empty(len(im.pixels),dtype=np.float32);im.pixels.foreach_get(pix)
        a=pix.reshape(-1,4)
        r,g,b=a[:,0],a[:,1],a[:,2]
        mx=np.maximum(np.maximum(r,g),b)
        # Soft masks preserve dark facial features and pale cream markings.
        warm=np.clip((r-b-.035)/.19,0,1)*np.clip((r-g+.015)/.11,0,1)*np.clip((mx-.08)/.24,0,1)
        pale=np.clip((mx-.28)/.42,0,1)*np.clip((.19-(r-b))/.15,0,1)
        a[:,:3]=np.clip(a[:,:3]*(1+warm[:,None]*np.array([.065,.035,-.065])+pale[:,None]*np.array([.025,.02,-.025])),0,1)
        im.pixels.foreach_set(pix);im.update()
        im.pack();changed.append(im.name)
assert changed, 'No base-colour image found; refuse unreviewed edit'
# Normalize to a small dog, keeping the original proportions.
factor=.48/max(span)
root=bpy.data.objects.new('Mignon candidate',None);bpy.context.collection.objects.link(root)
for o in list(bpy.context.scene.objects):
    if o!=root and o.parent is None:o.parent=root
root.scale=(factor,)*3
root.location=(-center.x*factor,-center.y*factor,-lo.z*factor)
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in [root,*root.children_recursive]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'mignon-candidate.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'mignon-candidate.blend'))
# Review geometry in neutral light, with no world-engine styling.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=560;scene.render.resolution_y=500;scene.render.resolution_percentage=100
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.25,.28,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.75
def area(name,loc,energy,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.2))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(.8,-1.1,1.3),32,1.1);area('Fill',(-.8,-.3,.7),15,.8);area('Rim',(.2,.9,1.2),25,.7)
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.72;scene.camera=cam
scene.view_settings.view_transform='AgX'
for i,(angle,elev) in enumerate([(0,18),(60,18),(120,18),(180,18),(240,18),(300,18)]):
    a=math.radians(angle);e=math.radians(elev);cam.location=(1.5*math.sin(a)*math.cos(e),-1.5*math.cos(a)*math.cos(e),.20+1.5*math.sin(e))
    cam.rotation_euler=(Vector((0,0,.20))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/f'view-{i}.png');bpy.ops.render.render(write_still=True)
print('MIGNON_ADAPTED',json.dumps({'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'edited_textures':changed,'scale':factor,'mesh_count':len(meshes)}))
