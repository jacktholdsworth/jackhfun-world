"""Inspect the actual animated GLB in Blender, not illustrative concept art."""
import bpy, math
from pathlib import Path
from mathutils import Vector
out=Path('art/mignon/rig-review')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=24
bpy.ops.import_scene.gltf(filepath=str(out/'mignon-idle.glb'))
rigs=[o for o in scene.objects if o.type=='ARMATURE']
assert len(rigs)==1
assert bpy.data.actions, 'Clip not imported'
scene.frame_set(1)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=20;scene.cycles.use_denoising=True
scene.render.resolution_x=500;scene.render.resolution_y=460;scene.render.resolution_percentage=100
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.25,.28,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.75
def area(name,loc,energy,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.2))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(.8,-1.1,1.3),32,1.1);area('Fill',(-.8,-.3,.7),15,.8);area('Rim',(.2,.9,1.2),25,.7)
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.72;scene.camera=cam
scene.view_settings.view_transform='AgX'
for i,(angle,frame) in enumerate([(45,1),(45,37),(45,61),(135,1),(135,37),(135,61)]):
    scene.frame_set(frame)
    a=math.radians(angle);e=math.radians(18);cam.location=(1.5*math.sin(a)*math.cos(e),-1.5*math.cos(a)*math.cos(e),.20+1.5*math.sin(e))
    cam.rotation_euler=(Vector((0,0,.20))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/f'pose-{i}.png');bpy.ops.render.render(write_still=True)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'mignon-idle-review.blend'))
