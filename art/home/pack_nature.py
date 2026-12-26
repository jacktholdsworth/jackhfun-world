"""Build one material-sharing GLB from the exact free Standard source files.
Keep mesh/accessor bytes intact before Draco; retain base-color alpha and UVs.
Only runtime-unused normal maps are omitted. Source fork remains untouched."""
from pathlib import Path
import hashlib,json,struct,io,sys,copy
from PIL import Image
root=Path('/tmp/quaternius/Stylized Nature MegaKit[Standard]/glTF').resolve()
dest=Path('/tmp/home-nature');dest.mkdir(exist_ok=True)
names=["Pine_1","Pine_2","Pine_3","Pine_4","Pine_5","CommonTree_1","CommonTree_3","Bush_Common","Bush_Common_Flowers","Fern_1","Flower_3_Group","Flower_4_Group","Grass_Common_Short","Grass_Wispy_Tall","Rock_Medium_1","Rock_Medium_2","Rock_Medium_3","Mushroom_Common","Clover_1","Plant_1"]
cap=int(sys.argv[1]) if len(sys.argv)>1 else 512
g=dict(asset=dict(version='2.0',generator='jackh.fun Standard nature pack'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[dict(byteLength=0)])
data=bytearray()
def add_view(b,**kw):
    while len(data)%4:data.append(0)
    i=len(g['bufferViews']);g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b),**kw));data.extend(b);return i
def local(uri):
    p=(root/uri).resolve()
    assert p.is_relative_to(root) and p.is_file(),uri
    return p.read_bytes()
texture_map={};material_map={};records=[]
def tex(j,k):
    t=j['textures'][k];im=j['images'][t['source']];uri=im['uri']
    if uri not in texture_map:
        src=local(uri)
        pic=Image.open(io.BytesIO(src)).convert('RGBA')
        # Source alpha masks are essential to the original leaf silhouette.
        pic.thumbnail((cap,cap),Image.Resampling.LANCZOS)
        f=io.BytesIO()
        if pic.getchannel('A').getextrema()==(255,255):
            pic.convert('RGB').save(f,'JPEG',quality=90,subsampling=0);mime='image/jpeg'
        else:
            pic.save(f,'PNG',optimize=True);mime='image/png'
        i=len(g['images'])
        g['images'].append(dict(name=Path(uri).stem,mimeType=mime,bufferView=add_view(f.getvalue())))
        texture_map[uri]=len(g['textures']);g['textures'].append(dict(sampler=0,source=i))
    return texture_map[uri]
for name in names:
    source=local(name+'.gltf');j=json.loads(source)
    assert not j.get('extensionsRequired') and len(j['nodes'])==1 and len(j['meshes'])==1 and len(j['buffers'])==1,name
    binary=local(j['buffers'][0]['uri'])
    assert len(binary)>=j['buffers'][0]['byteLength']
    views={}
    for i,v in enumerate(j['bufferViews']):
        a=v.get('byteOffset',0);b=a+v['byteLength']
        views[i]=add_view(binary[a:b],**{k:v[k] for k in ['target','byteStride'] if k in v})
    offset=len(g['accessors'])
    for a in j['accessors']:
        assert 'sparse' not in a and 'bufferView' in a
        g['accessors'].append(dict(a,bufferView=views[a['bufferView']]))
    mats=[]
    for m in j['materials']:
        m=copy.deepcopy(m)
        for k in ['normalTexture','occlusionTexture','emissiveTexture','extensions']:m.pop(k,None)
        pbr=m.get('pbrMetallicRoughness',{});pbr.pop('metallicRoughnessTexture',None)
        if 'baseColorTexture' in pbr:
            t=pbr['baseColorTexture'];t['index']=tex(j,t['index'])
        key=json.dumps(m,sort_keys=True)
        if key not in material_map:material_map[key]=len(g['materials']);g['materials'].append(m)
        mats.append(material_map[key])
    prims=[];triangles=0
    for pr in j['meshes'][0]['primitives']:
        assert pr.get('mode',4)==4 and 'indices' in pr and 'material' in pr
        triangles+=j['accessors'][pr['indices']]['count']//3
        prims.append(dict(attributes={k:v+offset for k,v in pr['attributes'].items()},indices=pr['indices']+offset,material=mats[pr['material']]))
    n=len(g['nodes']);g['scenes'][0]['nodes'].append(n)
    g['nodes'].append(dict(name=name,mesh=len(g['meshes']),**{k:j['nodes'][0][k] for k in ['translation','rotation','scale','matrix'] if k in j['nodes'][0]}))
    g['meshes'].append(dict(name=name,primitives=prims))
    records.append(dict(name=name,triangles=triangles,source_sha256=hashlib.sha256(source).hexdigest(),geometry_sha256=hashlib.sha256(binary).hexdigest()))
while len(data)%4:data.append(0)
g['buffers'][0]['byteLength']=len(data)
js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
blob=struct.pack('<4sII',b'glTF',2,28+len(js)+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
(dest/'nature-uncompressed.glb').write_bytes(blob)
(dest/'source-record.json').write_text(json.dumps(dict(author='Quaternius',license='CC0-1.0',edition='Standard',fork='https://github.com/jacktholdsworth/FreeModels',commit='db3df04d1e4714298a09510b26fb6de6645138a2',texture_cap=cap,variants=records,source_bytes=len(blob),unique_textures=len(texture_map)),indent=2))
print('NATURE_SOURCE',len(names),len(texture_map),len(blob))
