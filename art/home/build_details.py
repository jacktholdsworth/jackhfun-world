"""Original small Home props and skyline prototypes, editable Blender source.
The glTF is a library of named, origin-centred models, not a placed level.
"""
import bpy, math, os, random
from pathlib import Path
from mathutils import Vector
random.seed(27)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
out=Path('art/home/details-output');out.mkdir(parents=True,exist_ok=True)
def material(n,h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c]
    m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
    return m
M={n:material(n,c) for n,c in [('cream','#E9D0A0'),('ruff','#FFF0D0'),('honey','#BA8A56'),('dark','#393536'),('pink','#B97870'),('forest','#355B47'),('brass','#C2A165'),('stone','#A38B68'),('stoneD','#786D59'),('slate','#46585D'),('ivory','#E6D9BC'),('glass','#739EAC'),('brick','#A45E45'),('brickD','#7D4639'),('iron','#464B4B'),('ochre','#C79B53'),('wood','#79543B'),('leaf','#527A50')]}
roots={}
def root(n):
    o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);roots[n]=o;return o
def attach(o,n,m,p):
    o.name=n;o.parent=p;o.data.materials.append(M[m]);return o
def box(n,p,loc,dim,m,bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);attach(o,n,m,p)
    if bevel:
        mod=o.modifiers.new('Bevel','BEVEL');mod.width=bevel;mod.segments=1;bpy.ops.object.modifier_apply(modifier=mod.name)
    return o
def ball(n,p,loc,dim,m,sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc);o=bpy.context.object;o.scale=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return attach(o,n,m,p)
def cyl(n,p,loc,r,depth,m,verts=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc);return attach(bpy.context.object,n,m,p)
def beam(n,p,a,b,width,m):
    a,b=Vector(a),Vector(b);d=b-a;o=box(n,p,(a+b)/2,(width,width,d.length),m,.015);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
# Stylised Pomeranian. Local +X is forward. Broad coat, ruff, short legs, curled tail.
p=root('Mignon')
ball('Coat',p,(0,0,.43),(.43,.25,.30),'cream')
ball('Chest ruff',p,(.26,0,.48),(.26,.28,.31),'ruff')
ball('Head',p,(.38,0,.72),(.22,.23,.22),'cream')
ball('Cheek left',p,(.41,-.14,.67),(.16,.13,.14),'ruff')
ball('Cheek right',p,(.41,.14,.67),(.16,.13,.14),'ruff')
ball('Muzzle',p,(.55,0,.65),(.13,.12,.10),'ruff')
ball('Nose',p,(.65,0,.68),(.045,.06,.038),'dark')
for side in [-1,1]:
    bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.105,radius2=0,depth=.23,location=(.33,side*.15,.91))
    o=attach(bpy.context.object,'Ear','honey',p);o.rotation_euler.x=side*-.22
    ball('Ear inner',p,(.386,side*.149,.91),(.04,.06,.072),'pink',1)
    ball('Eye',p,(.505,side*.163,.75),(.036,.036,.038),'dark')
    ball('Eye glint',p,(.522,side*.183,.767),(.009,.009,.009),'ruff',1)
    for xx in [-.23,.20]:
        ball('Leg',p,(xx,side*.15,.22),(.083,.085,.19),'cream')
        ball('Paw',p,(xx+.035,side*.15,.065),(.11,.085,.055),'ruff')
cyl('Collar tag',p,(.43,0,.42),.065,.035,'brass',10).rotation_euler.y=math.pi/2
tail=bpy.data.objects.new('MignonTail',None);bpy.context.collection.objects.link(tail);tail.parent=p;tail.location=(-.32,0,.58)
for i,(x,z,s) in enumerate([(-.10,.05,.12),(-.18,.18,.14),(-.15,.34,.15),(-.02,.43,.16),(.13,.41,.16),(.20,.30,.13)]):
    ball('Tail fluff',tail,(x,0,z),(s,s*.9,s),'ruff' if i>2 else 'cream')
# Little enamel lantern and stone base, repeatable Home accents.
p=root('Lantern')
box('Foot',p,(0,0,.07),(.44,.44,.14),'stoneD',.045)
cyl('Post',p,(0,0,.74),.065,1.32,'iron')
box('Lantern lower',p,(0,0,1.38),(.30,.30,.09),'iron',.02)
box('Warm panes',p,(0,0,1.55),(.23,.23,.29),'ochre',.02)
for x in [-.125,.125]:
    for y in [-.125,.125]:box('Corner frame',p,(x,y,1.55),(.035,.035,.34),'iron',.005)
bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.23,radius2=0,depth=.19,location=(0,0,1.81),rotation=(0,0,math.pi/4));attach(bpy.context.object,'Cap','iron',p)
# Industrial skyline: brick engine house, sawtooth roof, chimney and crane.
p=root('Industry')
box('Factory foundation',p,(0,0,.15),(7.8,5.3,.3),'stoneD')
box('Engine house',p,(0,0,1.7),(7.4,5.0,3.2),'brick',.06)
for k in range(3):
    x=-2.46+k*2.46
    # sawtooth roof as wedge
    v=[(x-1.24,-2.6,3.25),(x+1.24,-2.6,3.25),(x+1.24,2.6,3.25),(x-1.24,2.6,3.25),(x+1.24,-2.6,4.4),(x+1.24,2.6,4.4)]
    me=bpy.data.meshes.new('Sawtooth');me.from_pydata(v,[],[(0,1,4),(3,5,2),(0,3,2,1),(0,4,5,3),(1,2,5,4)]);me.update()
    o=bpy.data.objects.new('Sawtooth roof',me);bpy.context.collection.objects.link(o);attach(o,'Sawtooth roof','slate',p)
for xx in [-2.7,-.9,.9,2.7]:
    box('Window sill',p,(xx,-2.54,1.04),(1.15,.23,.15),'stoneD')
    box('Factory window',p,(xx,-2.55,1.8),(.96,.11,1.4),'glass')
    box('Window mullion',p,(xx,-2.62,1.8),(.07,.07,1.43),'iron')
    box('Lintel',p,(xx,-2.56,2.6),(1.15,.24,.16),'brickD')
cyl('Chimney plinth',p,(-2.85,1.45,.6),.72,1.2,'brickD')
bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=.59,radius2=.40,depth=7.6,location=(-2.85,1.45,4.5));attach(bpy.context.object,'Brick chimney','brick',p)
for h in [2.4,5.7,8.3]:cyl('Chimney band',p,(-2.85,1.45,h),.49 if h>5 else .61,.18,'brickD')
for h in [0.2,4.3]:box('Crane base',p,(4.6,1,h),(.75,.75,.35),'ochre')
for x in [4.36,4.84]:
    for y in [.76,1.24]:beam('Crane leg',p,(x,y,.25),(x,y,6.3),.1,'iron')
for h in [1,2.2,3.4,4.6,5.8]:beam('Crane brace',p,(4.36,.76,h),(4.84,.76,h+1.0),.07,'ochre')
beam('Crane jib',p,(4.6,1,6.3),(-1.4,1,6.3),.23,'ochre')
beam('Crane tie',p,(4.6,1,7.3),(-1.4,1,6.3),.08,'iron')
beam('Cable',p,(1,1,6.3),(1,1,4.8),.025,'iron')
# Frontier: observatory with segmented dome and dark slit, communications mast.
p=root('Observatory')
cyl('Foundation',p,(0,0,.17),3.6,.34,'stoneD',32)
cyl('Drum',p,(0,0,1.65),3.12,3.0,'ivory',32)
cyl('Ring',p,(0,0,3.16),3.27,.26,'slate',32)
# Geodesic-like dome via latitude rings and a narrow meridian slit.
verts=[];faces=[];n=32;rows=10;r=3.08
for j in range(rows+1):
    a=math.pi/2*j/rows
    for k in range(n+1):
        t=2*math.pi*k/n;verts.append((r*math.cos(a)*math.cos(t),r*math.cos(a)*math.sin(t),3.25+r*math.sin(a)))
for j in range(rows):
    for k in range(n):
        if k in [0,1]:continue
        i=j*(n+1)+k;faces.append((i,i+1,i+n+2,i+n+1))
me=bpy.data.meshes.new('Dome');me.from_pydata(verts,[],faces);me.update()
o=bpy.data.objects.new('Dome shell',me);bpy.context.collection.objects.link(o);attach(o,'Dome shell','glass',p)
ball('Dark dome inner',p,(0,0,3.20),(2.97,2.97,2.97),'slate',3)
for k in range(8):
    t=2*math.pi*k/8
    x,y=3.14*math.cos(t),3.14*math.sin(t)
    o=box('Observatory panel',p,(x,y,1.5),(.12,.75,.9),'slate');o.rotation_euler.z=t
cyl('Mast base',p,(4.4,0,.2),.45,.4,'stoneD')
cyl('Mast',p,(4.4,0,2.8),.12,5.2,'iron')
beam('Aerial',p,(3.3,0,5.2),(5.5,0,5.2),.09,'iron')
# Merge repeated parts per root/material, but preserve tail as an animation pivot.
def merge_children(parent):
    for child in list(parent.children):
        if child.type=='EMPTY':merge_children(child)
    groups={}
    for o in list(parent.children):
        if o.type=='MESH':groups.setdefault(o.data.materials[0].name,[]).append(o)
    for m,obs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:o.select_set(True)
        bpy.context.view_layer.objects.active=obs[0]
        if len(obs)>1:bpy.ops.object.join()
        bpy.context.object.name=parent.name+'_'+m
for p in roots.values():merge_children(p)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'home_details.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'home_details.glb'),export_format='GLB',export_yup=True,export_apply=True)
