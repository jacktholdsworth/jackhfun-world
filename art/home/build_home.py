"""Original Home district blockout. Blender 4/5; deterministic, editable.
Run blender -b -t 2 --python-exit-code 1 --python art/home/build_home.py
Local coordinates use (east, north, height); runtime x,z = x,-y.
This scene is an offline blockout, not a replacement for the live engine terrain.
"""
import bpy, math, random, json, os
from pathlib import Path
from mathutils import Vector
random.seed(27)
ROOT=Path.cwd()
layout=json.loads((ROOT/'docs/world/home/layout.json').read_text())
out=ROOT/'art/home/output'; out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def material(name,hexcode,rough=.8,metal=0):
    h=hexcode.lstrip('#'); srgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    lin=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in srgb]
    m=bpy.data.materials.new(name); m.diffuse_color=(*lin,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*lin,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    return m
M={name:material(name,c,r,m) for name,c,r,m in [
('stone','#A38B68',.86,0),('stoneLight','#B5A084',.88,0),('stoneDark','#86755D',.9,0),('slate','#474F55',.82,0),('slateLight','#5D646A',.83,0),('slateDark','#363F44',.88,0),('forest','#355B47',.55,0),('gravel','#D8B989',.95,0),('soil','#766748',.95,0),('grass','#788E57',.95,0),('grassLight','#96A875',.95,0),('amber','#F4BE63',.4,0),('violet','#8973B1',.5,0),('ivory','#F1E1BD',.7,0),('wood','#70533C',.88,0),('woodLight','#B09064',.86,0),('metal','#3E4749',.6,.25),('brass','#B69353',.45,.3),('glass','#68918C',.42,0),('pink','#C7818D',.8,0),('leaf','#53744D',.94,0)]}
# Individually named illuminated materials let the game switch lights with time of day.
M['studioWindow']=material('studioWindow','#D7AD6B',.55)
M['studioLamp']=material('studioLamp','#F3C67F',.5)
M['studioScreen']=material('studioScreen','#8DB8B1',.5)
M['studioCladding']=material('studioCladding','#7C8B70',.86)
M['studioCladdingLight']=material('studioCladdingLight','#85947A',.86)
groups={}
def group(name):
    if name not in groups:
        g=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(g);groups[name]=g
    return groups[name]
def assign(o,g,mat):
    for col in list(o.users_collection):col.objects.unlink(o)
    group(g).objects.link(o);o.data.materials.append(M[mat]);return o
def loc(x,z,h):return (x,-z,h)
def cube(name,x,z,h,w,d,height,mat,g,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc(x,z,h))
    o=bpy.context.object;o.name=name;o.dimensions=(w,d,height)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);assign(o,g,mat)
    if bevel:
        mod=o.modifiers.new('Dressed edge','BEVEL');mod.width=bevel;mod.segments=1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return o
def mesh(name,verts,faces,mat,g):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    o=bpy.data.objects.new(name,data);group(g).objects.link(o);data.materials.append(M[mat]);return o
def segment(name,a,b,width,mat,g,h=.025,depth=.05):
    x1,z1=a;x2,z2=b;length=math.hypot(x2-x1,z2-z1)
    if length<.001:return
    o=cube(name,(x1+x2)/2,(z1+z2)/2,h,length,width,depth,mat,g)
    o.rotation_euler.z=math.atan2(-(z2-z1),x2-x1);return o
def disc(name,x,z,r,h,mat,g):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=.05,location=loc(x,z,h))
    o=bpy.context.object;o.name=name;return assign(o,g,mat)
def roof(name,x,z,w,d,eave,ridge,g):
    # Two sloping planes and filled gables; ridge runs east-west.
    a=w/2;b=d/2
    vs=[loc(x-a,z-b,eave),loc(x+a,z-b,eave),loc(x+a,z+b,eave),loc(x-a,z+b,eave),loc(x-a,z,ridge),loc(x+a,z,ridge)]
    mesh(name,vs,[(0,1,5,4),(3,4,5,2),(0,4,3),(1,2,5)],'slate',g)
    # Staggered visible tile courses, slight variation without dense geometry.
    for side in [-1,1]:
        slope=math.hypot(b,ridge-eave);angle=math.atan2(ridge-eave,b)*side
        for row in range(7):
            t=(row+.5)/7;zz=z+side*b*(1-t);hh=eave+(ridge-eave)*t+.045
            for k in range(12):
                xx=x-a+(k+.5)*w/12+(0.10 if row%2 else 0)
                o=cube('Slate tile',xx,zz,hh,w/12-.025,slope/7-.018,.065,random.choice(['slate','slateLight','slateDark','slate']),g)
                o.rotation_euler.x=angle
def window(x,z,y,g,width=1.05):
    cube('Stone lintel',x,z,y+.64,width+.24,.20,.16,'stoneLight',g,.025)
    cube('Sill',x,z+.04,y-.57,width+.25,.24,.14,'stoneLight',g,.022)
    cube('Dark recess',x,z,y,width,.09,1.1,'wood',g,.035)
    cube('Amber pane',x,z+.065,y,width-.16,.045,.94,'amber',g,.015)
    cube('Mullion',x,z+.10,y,.065,.06,.98,'wood',g)
    cube('Transom',x,z+.10,y,width-.10,.06,.065,'wood',g)
def cottage():
    g='H01 Cottage';x,z=-10,-6
    cube('Cottage foundation',x,z,.14,9.25,6.25,.28,'stoneDark',g,.04)
    cube('Main stone walls',x,z,2.0,9,6,3.8,'stone',g,.06)
    roof('Slate roof',x,z,9.6,6.7,3.85,5.8,g)
    # Irregular coursed stone accent on the primary facade, not full individual brick geometry.
    for row in range(7):
        for k in range(14):
            xx=x-4.2+k*.62+(row%2)*.12;hh=.43+row*.44
            if abs(xx-x)<.8 and hh<2.45:continue
            if (abs(xx-(x-2.65))<.75 or abs(xx-(x+2.65))<.75) and 1.05<hh<2.35:continue
            cube('Stone face',xx,z+3.035,hh,.58+random.uniform(-.04,.03),.10,.36,random.choice(['stone','stoneLight','stoneDark','stone']),g,.025)
    for xx in [x-2.65,x+2.65]:window(xx,z+3.12,1.75,g)
    cube('Door recess',x,z+3.09,1.16,1.35,.16,2.25,'wood',g,.04)
    cube('Forest door',x,z+3.20,1.12,1.10,.10,2.03,'forest',g,.025)
    cube('Door lintel',x,z+3.15,2.35,1.7,.3,.20,'stoneLight',g,.04)
    cube('Porch step',x,z+3.37,.15,1.9,.6,.24,'stoneLight',g,.03)
    # Side elevation: window trim and stone quoins make the cottage read from
    # the actual arrival angle instead of only its front facade.
    for zz in [z-1.25,z+1.25]:
        cube('Side recess',x+4.54,zz,1.76,.12,1.03,1.12,'wood',g,.03)
        cube('Side amber pane',x+4.615,zz,1.76,.035,.86,.94,'amber',g,.01)
        cube('Side mullion',x+4.65,zz,1.76,.04,.06,.98,'wood',g)
        cube('Side transom',x+4.65,zz,1.76,.04,.88,.06,'wood',g)
        cube('Side sill',x+4.60,zz,1.19,.26,1.24,.15,'stoneLight',g,.025)
        cube('Side lintel',x+4.60,zz,2.39,.23,1.25,.17,'stoneLight',g,.025)
    for row in range(8):
        for zz in [z-2.82,z+2.82]:
            cube('Corner dressed stone',x+4.51,zz,.36+row*.43,.14,.42 if row%2 else .62,.35,'stoneLight',g,.025)
    cube('Chimney',x-2.9,z-.7,5.28,.85,.85,2.1,'stoneDark',g,.045)
    cube('Chimney coping',x-2.9,z-.7,6.32,1.06,1.05,.15,'stoneLight',g,.025)
def workshop():
    # Compact timber garden studio: a sheltered rear room and an open,
    # roofless-front pergola. The game camera can see the actual equipment.
    g='H02 Workshop';x,z=-10,4
    cube('Raised stone foundation',x,z,.10,6.2,4.2,.20,'stoneDark',g,.04)
    for k in range(15):
        cube('Oiled deck board',x,z-1.89+k*.27,.215,5.91,.258,.035,'woodLight' if k%4 else 'wood',g,.009)
    # Low masonry plinth, then vertically boarded rear and north walls.
    cube('Back plinth',-12.9,4,.37,.22,4,.38,'stone',g,.025)
    cube('North plinth',-10,2.1,.37,6,.22,.38,'stone',g,.025)
    cube('Rear south plinth',-11.55,5.9,.37,2.9,.22,.38,'stone',g,.025)
    for k in range(16):
        zz=2.2+k*.235
        cube('Back vertical cladding',-12.88,zz,1.70,.18,.226,2.28,'studioCladdingLight' if k%5==0 else 'studioCladding',g,.012)
    for k in range(24):
        xx=-12.88+k*.245
        cube('North vertical cladding',xx,2.10,1.70,.235,.18,2.28,'studioCladdingLight' if k%7==0 else 'studioCladding',g,.012)
    for k in range(12):
        xx=-12.87+k*.245
        cube('South vertical cladding',xx,5.90,1.70,.235,.18,2.28,'studioCladdingLight' if k%5==0 else 'studioCladding',g,.012)
    # A real architectural break at the rear roof / open terrace.
    for xx in [-12.84,-10.05,-7.14]:
        for zz in [2.24,5.76]:
            cube('Structural oak post',xx,zz,1.53,.24,.24,2.66,'wood',g,.025)
        cube('Cross beam',xx,4,2.86,.24,3.8,.25,'wood',g,.025)
    for zz in [2.24,5.76]:
        cube('Long eave beam',-10,zz,2.86,6.0,.24,.25,'wood',g,.025)
    roof('Rear slate roof',-11.52,4,3.28,4.52,3.01,3.72,g)
    for k in range(5):
        zz=2.25+k*.87
        cube('Open pergola rafter',-8.56,zz,3.03,2.96,.13,.14,'woodLight',g,.018)
    # Trim and framed window on the rear south wall.
    cube('Window sill',-11.7,6.02,1.35,1.42,.26,.12,'woodLight',g,.02)
    cube('Window surround',-11.7,6.03,1.91,1.35,.11,1.02,'wood',g,.025)
    cube('Window glass',-11.7,6.10,1.91,1.17,.045,.86,'studioWindow',g,.012)
    for xx in [-11.91,-11.49]:cube('Window mullion',xx,6.14,1.91,.045,.05,.88,'wood',g)
    cube('Window transom',-11.7,6.14,1.91,1.2,.05,.045,'wood',g)
    # A desk devoted to the actual games/software, not a closed garage.
    cube('Computer desk top',-8.95,2.92,.99,1.55,.74,.13,'woodLight',g,.035)
    for xx in [-9.59,-8.31]:
        cube('Desk support',xx,2.92,.63,.13,.59,.75,'wood',g,.02)
    cube('CRT case',-9.1,2.92,1.34,.55,.65,.61,'ivory',g,.05)
    cube('CRT screen',-8.80,2.92,1.36,.045,.47,.40,'studioScreen',g,.025)
    cube('Keyboard',-8.64,2.92,1.07,.30,.56,.06,'ivory',g,.018)
    cube('Small prototype board',-9.43,3.17,1.08,.33,.25,.035,'forest',g,.008)
    for k in range(3):cube('Chip',-9.53+k*.1,3.17,1.12,.06,.14,.045,'metal',g,.005)
    # An outward-facing game cabinet in the open part of the studio.
    a='H04 Cabinet';xx,zz=-8.05,4.85
    cube('Arcade cabinet',xx,zz,1.08,.84,1.0,1.73,'forest',a,.07)
    cube('Screen bezel',xx+.45,zz,1.55,.12,.78,.65,'metal',a,.035)
    cube('Game screen',xx+.54,zz,1.55,.045,.65,.52,'studioScreen',a,.012)
    cube('Control deck',xx+.40,zz,1.19,.50,.92,.13,'ivory',a,.025)
    for dz in [-.16,.16]:disc('Arcade button',xx+.55,zz+dz,.07,1.28,'amber',a)
    # A small brass pendant at the threshold; real-time warm light appearance
    # is handled by the engine, not by adding unbudgeted shadow-casting lights.
    cube('Pendant cable',-9.90,4,2.69,.045,.045,.40,'metal',g)
    cube('Pendant housing',-9.90,4,2.47,.30,.30,.16,'brass',g,.025)
    cube('Pendant light',-9.90,4,2.37,.23,.23,.08,'studioLamp',g,.018)
    cube('Threshold step',-6.92,4,.095,.42,3.38,.15,'stoneLight',g,.03)
def sign_text(name,body,x,z,y,size,g):
    c=bpy.data.curves.new(name,type='FONT');c.body=body;c.align_x='CENTER';c.align_y='CENTER';c.size=size;c.extrude=.009;c.bevel_depth=.003;c.bevel_resolution=1
    o=bpy.data.objects.new(name,c);group(g).objects.link(o);o.location=loc(x,z,y);o.rotation_euler=(math.pi/2,0,0);c.materials.append(M['ivory'])
    return o
def landmark():
    g='H03 Landmark';x,z=5,3
    cube('Stone plinth',x,z,.21,5.2,1,.42,'stoneDark',g,.06)
    for k in range(6):cube('Stone course',x-2.1+k*.84,z,.52,.8,.83,.22,['stone','stoneLight','stoneDark'][k%3],g,.035)
    cube('Coping',x,z,.70,5.1,.95,.14,'stoneLight',g,.045)
    cube('Enamel panel',x,z,1.32,4.8,.34,1.1,'forest',g,.09)
    for xx in [x-2.22,x+2.22]:cube('Brass trim',xx,z+.19,1.32,.06,.035,.87,'brass',g,.01)
    sign_text('Wordmark','jackh.fun',x,z+.185,1.47,.65,g)
    sign_text('Tagline','GAMES / AI / WRITING',x,z+.185,1.02,.22,g)
def kiosk():
    g='H05 Kiosk';x,z=8,-1
    for xx in [x-.55,x+.55]:cube('Kiosk post',xx,z,.82,.14,.18,1.64,'wood',g,.025)
    cube('Map frame',x,z,1.5,1.5,.20,.90,'woodLight',g,.04)
    cube('Map board',x,z+.12,1.5,1.27,.045,.68,'forest',g,.025)
    for i in range(4):cube('Map line',x,z+.15,1.26+i*.13,1.05,.025,.025,'ivory',g)
    sign_text('Map title','MAP',x,z+.15,1.92,.22,g)
def wall(a,b,g='H06 Walls'):
    x1,z1=a;x2,z2=b;n=max(1,math.ceil(math.hypot(x2-x1,z2-z1)/.62))
    for row in range(2):
        for i in range(n):
            t=(i+.5)/n
            o=cube('Dry stone',x1+(x2-x1)*t,z1+(z2-z1)*t,.19+row*.24,.56,.39,.22,random.choice(['stone','stoneLight','stoneDark']),g,.045)
            o.rotation_euler.z=math.atan2(-(z2-z1),x2-x1)
def flower(x,z):
    g='H10 Garden';h=random.uniform(.20,.43)
    cube('Stem',x,z,h/2,.025,.025,h,'leaf',g)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.105,location=loc(x,z,h))
    o=bpy.context.object;o.name='Flower';assign(o,g,random.choice(['pink','amber','ivory']))
def route():
    g='H07 Blockout ground';cube('Local terrain slab',0,0,-.17,40,36,.3,'grass',g,.10)
    roads=layout['roads'];paths=[roads['loop'],*roads['spurs'],*[e['path'] for e in roads['reservedExits']]]
    # Single non-overlapping mesh clipped to the signed distance of the union
    # of road capsules. Avoid coplanar discs/strips (z-fighting).
    capsules=[]
    for i,path in enumerate(paths):
        radius=(roads['width'] if i==0 else 3.7)/2
        for a,b in zip(path,path[1:]):capsules.append((a,b,radius))
    capsules += [((0,9),(0,9),3),((9,-14),(9,-14),1.65),((6,-12),(9,-14),1.5)]
    def sd(x,z):
        best=1000
        for a,b,r in capsules:
            dx=b[0]-a[0];dz=b[1]-a[1];d=dx*dx+dz*dz
            t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/d)) if d else 0
            best=min(best,math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-r)
        return best
    step=.25;nx=160;nz=144
    samples={(i,j):(-20+i*step,-18+j*step,sd(-20+i*step,-18+j*step)) for i in range(nx+1) for j in range(nz+1)}
    verts=[];faces=[];index={}
    def vertex(x,z):
        key=(round(x,6),round(z,6))
        if key not in index:index[key]=len(verts);verts.append(loc(*key,.015))
        return index[key]
    def clip_triangle(poly):
        pts=[]
        for a,b in zip(poly,poly[1:]+poly[:1]):
            if a[2]<=0:pts.append(a[:2])
            if (a[2]<0)!=(b[2]<0):
                t=a[2]/(a[2]-b[2]);pts.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
        ids=list(dict.fromkeys(vertex(*p) for p in pts))
        for i in range(1,len(ids)-1):faces.append((ids[0],ids[i+1],ids[i]))
    for i in range(nx):
        for j in range(nz):
            a,b,c,d=[samples[k] for k in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]]
            clip_triangle([a,b,c]);clip_triangle([a,c,d])
    mesh('Unified gravel lane',verts,faces,'gravel',g)
    wall((-16,-10),(-16,1));wall((-16,-10),(-5,-10));wall((-16,1),(-13,1))
    for x,z in [(-14,-2),(-12,-2),(-15,-8),(-6,-10),(-12,7),(-8,7),(5,4.15),(7,4.15)]:
        for i in range(8):flower(x+random.uniform(-.48,.48),z+random.uniform(-.36,.36))
    # Small optional crate toy; placeholder static in offline scene.
    for x,z,h in [(10,1,.32),(10.75,1,.32),(10.36,1,.97)]:
        cube('Crate',x,z,h,.62,.62,.62,'woodLight','H11 Toys',.045)
    # Tree silhouettes for camera composition. Original engine trees will replace these.
    for x,z,s in [(-18,-15,1.2),(-17,11,1),(-14,15,1.2),(17,12,1.1),(17,-13,1.2),(-7,-15,.9),(1,-15,.8),(18,1,1)]:
        cube('Trunk',x,z,1.2*s,.34*s,.34*s,2.4*s,'wood','H14 Vegetation placeholders',.03)
        for dx,dy,h,r in [(0,0,2.8,1.5),(.6,.2,2.4,1.0),(-.6,-.3,2.45,1.1)]:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r*s,location=loc(x+dx*s,z+dy*s,h*s));o=bpy.context.object;o.name='Canopy placeholder';assign(o,'H14 Vegetation placeholders','leaf')
def car():
    g='Reference vehicle (not exported)';x,z=0,9
    cube('Car blockout',x,z,.61,1.38,2.5,.64,'forest',g,.10)
    cube('Cab',x,z+.35,1.13,1.2,1.35,.58,'ivory',g,.08)
    cube('Windscreen',x,z-.33,1.15,1.06,.055,.40,'glass',g,.025)
    for xx in [-.72,.72]:
        for zz in [8.15,9.85]:
            bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.34,depth=.24,location=loc(xx,zz,.34),rotation=(0,math.pi/2,0))
            o=bpy.context.object;o.name='Tyre';assign(o,g,'metal')
def dress_home():
    g='H12 Writing nook'
    # Porch reading corner, outside the car's approach.
    cube('Writing bench seat',-8.6,-1.68,.62,1.8,.55,.12,'woodLight',g,.025)
    cube('Writing bench back',-8.6,-1.94,.95,1.8,.12,.52,'wood',g,.025)
    for xx in [-9.25,-7.95]:cube('Bench leg',xx,-1.68,.31,.13,.42,.62,'wood',g,.015)
    cube('Reading side table',-7.25,-1.65,.73,.64,.65,.11,'woodLight',g,.03)
    cube('Table pedestal',-7.25,-1.65,.35,.16,.16,.65,'wood',g,.02)
    cube('Closed book',-7.25,-1.65,.825,.38,.28,.09,'forest',g,.008)
    cube('Book pages',-7.25,-1.51,.825,.33,.015,.055,'ivory',g)
    cube('Notebook',-7.25,-1.63,.90,.30,.22,.045,'ivory',g,.005)
    cube('Pencil',-7.13,-1.61,.94,.023,.20,.023,'brass',g,.004)
    for x,z in [(-5.7,1.4),(-5.7,6.7),(-12.8,-2.4),(-7.1,-2.65)]:
        cube('Planter',x,z,.22,.7,.56,.44,'wood','H10 Garden',.03)
        cube('Potting soil',x,z,.455,.60,.46,.045,'soil','H10 Garden',.01)
        for i in range(4):
            xx=x+random.uniform(-.24,.24);zz=z+random.uniform(-.16,.16)
            cube('Raised leaf stem',xx,zz,.58,.028,.028,.24,'leaf','H10 Garden')
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.1,location=loc(xx,zz,.74))
            assign(bpy.context.object,'H10 Garden',random.choice(['pink','amber','ivory']))
    # Roadside directional markers, far enough from road centre lines.
    for label,x,z in [('INDUSTRY',18,-5),('LAB / FRONTIER',9,-17),('CULTURE',3.5,16),('WILDS',-17,13)]:
        g='H15 Waymarkers'
        cube('Sign post',x,z,.78,.14,.14,1.56,'wood',g,.025)
        cube('Enamel waymarker',x,z,1.55,2.05,.14,.52,'forest',g,.05)
        sign_text('Direction '+label,label,x,z+.085,1.55,.19,g)
    # Finished garage fascia, visible from the east-facing entrance.
    g='H02 Workshop'
    cube('Workshop plaque',-7.02,4,2.76,.14,2.5,.4,'forest',g,.025)
    t=sign_text('Workshop name','GAMES',-6.93,4,2.76,.30,g)
    t.rotation_euler=(math.pi/2,0,math.pi/2)
route();cottage();workshop();landmark();kiosk();dress_home();car()
# Camera/render: preview only, not a proxy for runtime screenshot acceptance.
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.render.resolution_x=1100;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.world.color=(.19,.23,.28)
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.19,.23,.28,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
bpy.ops.object.light_add(type='SUN',location=(0,0,20));sun=bpy.context.object;sun.rotation_euler=(math.radians(28),math.radians(-32),math.radians(-38));sun.data.energy=3.0;sun.data.angle=.12
bpy.ops.object.light_add(type='AREA',location=(-12,2,15));fill=bpy.context.object;fill.data.energy=1500;fill.data.shape='DISK';fill.data.size=14
bpy.ops.object.camera_add(location=(32,-43,32));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=52;camera.rotation_euler=(Vector((0,0,1.1))-camera.location).to_track_quat('-Z','Y').to_euler();scene.camera=camera
scene.view_settings.view_transform='AgX'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'home_blockout.blend'))
if os.environ.get('HOME_RUNTIME_ONLY')!='1':
    scene.render.filepath=str(out/'home_overview.png');bpy.ops.render.render(write_still=True)
    camera.location=(16,-24,15);camera.data.ortho_scale=26;camera.rotation_euler=(Vector((-5,0,1.1))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/'home_arrival.png');bpy.ops.render.render(write_still=True)
# Keep architecture assets separately exportable; merge repeated meshes by material
# within each group to reduce draw calls. Source .blend remains editable.
def export(name,group_names):
    bpy.ops.object.select_all(action='DESELECT')
    duplicates=[]
    for gn in group_names:
        for ob in list(groups[gn].objects):
            if ob.type not in ('MESH','FONT'):continue
            o=ob.copy();o.data=ob.data.copy();bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
            if o.type=='FONT':bpy.ops.object.convert(target='MESH');o=bpy.context.object
            o.select_set(False);duplicates.append(o)
    # Merge all meshes sharing each material; GLB primitives preserve colour.
    bymat={}
    for ob in duplicates:bymat.setdefault(ob.data.materials[0].name,[]).append(ob)
    combined=[]
    for key,obs in bymat.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:o.select_set(True)
        bpy.context.view_layer.objects.active=obs[0]
        if len(obs)>1:bpy.ops.object.join()
        combined.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT')
    for o in combined:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=True)
    bpy.ops.object.delete(use_global=False)
if os.environ.get('HOME_RUNTIME_ONLY')!='1':
    export('home_blockout',[k for k in groups if not k.startswith('Reference vehicle')])
export('home_architecture',(['H01 Cottage'] if os.environ.get('HOME_LICENSED')!='1' else [])+['H02 Workshop','H03 Landmark','H04 Cabinet','H05 Kiosk','H06 Walls','H10 Garden','H12 Writing nook','H15 Waymarkers'])
print('HOME_EXPORT_COMPLETE')
