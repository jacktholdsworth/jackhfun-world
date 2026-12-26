"""Separate the actual collection into independently instanced trees.
Keep the artist's surfaces and proportions; no generated stand-ins."""
import bpy,bmesh,math,json,hashlib
from pathlib import Path
from mathutils import Vector
out=Path('art/home/pine-review')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(out/'original.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert meshes
# Bake world transforms before joining; preserve material slots and UVs.
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    m=o.matrix_world.copy();o.parent=None;o.matrix_world=m;o.select_set(True)
bpy.context.view_layer.objects.active=meshes[0]
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.join()
o=bpy.context.object
# Weld duplicate positions only to identify connected components. Do not
# weld the source mesh used for export; split by connected vertex islands
# using a temporary bmesh, then export the material-preserving copy.
bm=bmesh.new();bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
bm.to_mesh(o.data);bm.free()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='LOOSE');bpy.ops.object.mode_set(mode='OBJECT')
parts=[o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.polygons)]
def bounds(o):
    pts=[o.matrix_world@Vector(c) for c in o.bound_box]
    return [min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]
boxes=[bounds(o) for o in parts]
parent=list(range(len(parts)))
def root(i):
    while parent[i]!=i:
        parent[i]=parent[parent[i]];i=parent[i]
    return i
# Overlapping horizontal component footprints belong to the same tree.
for i,(a,b) in enumerate(boxes):
    for j in range(i):
        c,d=boxes[j]
        if all(min(b[k],d[k])+0.002>=max(a[k],c[k]) for k in (0,1)):parent[root(i)]=root(j)
groups={}
for i,o in enumerate(parts):groups.setdefault(root(i),[]).append(o)
assert 2<=len(groups)<=12, f'Collection segmentation needs review: {len(groups)} groups'
variants=[]
for i,group in enumerate(sorted(groups.values(),key=lambda g:min(bounds(o)[0][0] for o in g))):
    lo=[min(bounds(o)[0][k] for o in group) for k in range(3)]
    hi=[max(bounds(o)[1][k] for o in group) for k in range(3)]
    h=hi[2]-lo[2];assert h>0 and max(hi[0]-lo[0],hi[1]-lo[1])<h*2.2
    center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
    obj=bpy.data.objects.new('PineVariant_%02d'%i,None);bpy.context.collection.objects.link(obj)
    for p in group:
        m=p.matrix_world.copy();m.translation-=center;p.parent=obj;p.matrix_world=m
    obj.scale=(1/h,)*3
    for p in group:p.data.calc_loop_triangles()
    variants.append(dict(name=obj.name,height=h,triangles=sum(len(p.data.loop_triangles) for p in group)))
    obj.location.x=i*1.5
bpy.context.view_layer.update()
# Render all variants in a neutral comparison, then reset the roots for runtime.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=1200;scene.render.resolution_y=620;scene.render.resolution_percentage=100
center=Vector(((len(variants)-1)*.75,0,.5))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
for loc,power in [((1,-3,5),350),((-2,2,4),220)]:
    bpy.ops.object.light_add(type='AREA',location=center+Vector(loc));o=bpy.context.object;o.data.energy=power;o.data.size=4;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=center+Vector((1,-7,3.2)));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=max(3,len(variants)*1.6);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
scene.render.filepath=str(out/'review.png');bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for v in variants:
    o=bpy.data.objects[v['name']];o.location.x=0;o.select_set(True)
    for p in o.children_recursive:p.select_set(True)
bpy.context.view_layer.update()
dest=out/'home-pines.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_yup=True)
b=dest.read_bytes();assert len(b)<700*1024
assert max(v['triangles'] for v in variants)<6000
record=json.loads((out/'source.json').read_text());record.update(variants=variants,bytes=len(b),runtime_sha256=hashlib.sha256(b).hexdigest())
(out/'manifest.json').write_text(json.dumps(record,indent=2)+'\n');print('PINE_METRICS',json.dumps(record))
