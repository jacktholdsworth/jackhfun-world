"""Add a conservative three-joint idle rig to the exact approved Mint GLB.
No resculpt, no texture changes, no procedural replacement. The original mesh
rests at its exact bind pose; only head and tail move, while paws stay planted.
"""
from pathlib import Path
import struct,json,hashlib,math
src=Path('static/jack/models/home/mignon-runtime.glb')
out=Path('art/mignon/rig-review');out.mkdir(parents=True,exist_ok=True)
b=src.read_bytes();assert hashlib.sha256(b).hexdigest()=='dcf20899ce8e6a6f674eba78d27e8235e2d1ca7b14ba26af9ce5eac713d71acf'
n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);data=bytearray(b[28+n:])
original=bytes(data)
assert len(g['nodes'])==2 and len(g['meshes'])==1 and len(g['meshes'][0]['primitives'])==1
pr=g['meshes'][0]['primitives'][0]
assert g['nodes'][0]['mesh']==0 and g['nodes'][1]['children']==[0]
a=g['accessors'][pr['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']]
assert a['type']=='VEC3' and a['componentType']==5126
off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
points=[struct.unpack_from('<3f',data,off+i*stride) for i in range(a['count'])]
def ramp(x,lo,hi):
    t=min(1,max(0,(x-lo)/(hi-lo)));return t*t*(3-2*t)
def weights(x,y,z):
    head=ramp(y,-.13,.43)*ramp(z,.12,.61)
    tail=ramp(y,.12,.57)*ramp(-z,.26,.67)
    return (1-head-tail,head,tail,0)
W=[weights(*p) for p in points]
assert all(abs(sum(w)-1)<1e-8 and min(w)>=0 for w in W)
assert all(w[0]==1 for p,w in zip(points,W) if p[1]<-.40)
def acc(payload,ctype,kind,count,target=None,bounds=None):
    while len(data)%4:data.append(0)
    idx=len(g['bufferViews'])
    view=dict(buffer=0,byteOffset=len(data),byteLength=len(payload))
    if target:view['target']=target
    g['bufferViews'].append(view);data.extend(payload)
    idx2=len(g['accessors']);record=dict(bufferView=idx,componentType=ctype,count=count,type=kind)
    if bounds:record.update(min=bounds[0],max=bounds[1])
    g['accessors'].append(record)
    return idx2
pr['attributes']['JOINTS_0']=acc(bytes([0,1,2,0])*len(points),5121,'VEC4',len(points),34962)
pr['attributes']['WEIGHTS_0']=acc(b''.join(struct.pack('<4f',*w) for w in W),5126,'VEC4',len(points),34962)
head=(0,.10,.36);tail=(0,.22,-.48)
g['nodes'] += [dict(name='Body',children=[3,4]),dict(name='Head',translation=head),dict(name='Tail',translation=tail)]
g['nodes'][1]['children'].append(2);g['nodes'][0]['skin']=0
def inverse(p):return [1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1]
ibm=acc(b''.join(struct.pack('<16f',*inverse(p)) for p in [(0,0,0),head,tail]),5126,'MAT4',3)
g['skins']=[dict(name='Mignon idle rig',inverseBindMatrices=ibm,skeleton=2,joints=[2,3,4])]
def quat(axis,angle):
    r=math.radians(angle)/2
    return tuple(x*math.sin(r) for x in axis)+(math.cos(r),)
times=[i*.25 for i in range(25)]
# Seamless six-second loop: one small head tilt, three gentle tail movements.
headq=[quat((0,0,1),4.0*math.sin(2*math.pi*t/6)*math.sin(math.pi*t/6)) for t in times]
tailq=[quat((0,0,1),7.0*math.sin(2*math.pi*t/2)*(.65+.35*math.sin(math.pi*t/6)**2)) for t in times]
ta=acc(struct.pack('<'+str(len(times))+'f',*times),5126,'SCALAR',len(times),bounds=([0],[6]))
samplers=[];channels=[]
for node,qs in [(3,headq),(4,tailq)]:
    qa=acc(b''.join(struct.pack('<4f',*q) for q in qs),5126,'VEC4',len(qs))
    channels.append(dict(sampler=len(samplers),target=dict(node=node,path='rotation')))
    samplers.append(dict(input=ta,output=qa,interpolation='LINEAR'))
g['animations']=[dict(name='Mignon idle',samplers=samplers,channels=channels)]
# Prove the existing buffer is bit-identical. New skin/clip data only appended.
assert bytes(data[:len(original)])==original
while len(data)%4:data.append(0)
g['buffers'][0]['byteLength']=len(data)
js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
result=struct.pack('<4sII',b'glTF',2,28+len(js)+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
dest=out/'mignon-idle.glb';dest.write_bytes(result)
# Maximum displacement at all keyframes; paws and rest geometry are unchanged.
def rot(p,pivot,q):
    x,y,z=(p[i]-pivot[i] for i in range(3));s=q[2];c=q[3];co=1-2*s*s;si=2*s*c
    return (x*co-y*si+pivot[0],x*si+y*co+pivot[1],z+pivot[2])
worst=0
for q1,q2 in zip(headq,tailq):
    for p,w in zip(points,W):
        h=rot(p,head,q1);t=rot(p,tail,q2)
        delta=math.sqrt(sum((w[1]*(h[i]-p[i])+w[2]*(t[i]-p[i]))**2 for i in range(3)))
        worst=max(worst,delta)
assert worst<.18,worst
manifest=dict(source_sha256=hashlib.sha256(b).hexdigest(),sha256=hashlib.sha256(result).hexdigest(),bytes=len(result),vertices=len(points),triangles=g['accessors'][pr['indices']]['count']//3,clips=1,joints=3,head_vertices=sum(w[1]>.05 for w in W),tail_vertices=sum(w[2]>.05 for w in W),max_local_displacement=worst,license='CC0-1.0')
(out/'rig-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('MIGNON_RIG',json.dumps(manifest))
