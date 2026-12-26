"""Render downloaded CC0 candidates for a consistent comparative review.
No candidate is integrated by this script. Preserve source GLB unchanged.
"""
import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector
out=Path('art/home/workshop-review');out.mkdir(parents=True,exist_ok=True)
metrics=[]
for path in sorted(out.glob('*.glb')):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes, path
    bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
    lo=Vector([min(p[i] for p in corners) for i in range(3)]);hi=Vector([max(p[i] for p in corners) for i in range(3)])
    center=(lo+hi)/2;span=hi-lo;size=max(span)
    for o in meshes:o.data.calc_loop_triangles()
    metrics.append(dict(name=path.stem,source='https://mint.gg/free-3d-models/'+path.stem,license='CC0-1.0',bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),triangles=sum(len(o.data.loop_triangles) for o in meshes),dimensions=list(span)))
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=True
    scene.render.resolution_x=480;scene.render.resolution_y=420;scene.render.resolution_percentage=100
    scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.28,.30,.33,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.8
    def light(loc,power):
        bpy.ops.object.light_add(type='AREA',location=center+Vector(loc)*size);o=bpy.context.object;o.data.energy=power*size**2;o.data.shape='DISK';o.data.size=size*1.6;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
    light((1,-1.5,2),140);light((-1,1,1.5),75)
    bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=size*1.55;scene.camera=cam
    scene.view_settings.view_transform='AgX'
    for k,az in enumerate([32,122,212,302]):
        a=math.radians(az);cam.location=center+size*Vector((2.5*math.sin(a),-2.5*math.cos(a),1.65))
        cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(out/f'{path.stem}-{k}.png');bpy.ops.render.render(write_still=True)
(out/'manifest.json').write_text(json.dumps(metrics,indent=2))
print('HOME_CANDIDATE_METRICS',json.dumps(metrics))
