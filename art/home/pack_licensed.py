"""Build lightweight runtime GLBs from selected, checksum-pinned CC0 originals.
This engine uses base colour only. Source PBR maps remain in the review artifacts.
No mesh decimation or UV edits. Repack buffer views after dropping unused textures.
"""
import hashlib,io,json,struct,sys
from pathlib import Path
from PIL import Image
dst=Path('static/jack/models/home')
sources=Path('/tmp/home-candidates')
entries=[
 ('english-stone-cottage',sources/'english-stone-cottage.glb','cottage-runtime.glb','0bd028858bdff8169549368cff77b580ee1899940080b04c20ef87b903c463d4',1024,90),
 ('wooden-workbench',sources/'wooden-workbench.glb','workbench-runtime.glb','5e51adf7ae41f9bfbae77de8db98e517064713b6699dbe497bfd827026b12719',512,88),
 ('weathered-metal-watering-can',sources/'weathered-metal-watering-can.glb','watering-can-runtime.glb','40a3336cf55bd701420baa70cf3bedc756af9ef70c7651f8292a8ffb5dae3a59',256,87),
 ('pomeranian-dog',dst/'mignon-mint.glb','mignon-runtime.glb','a7125407d61ca014975adc421621f37309bb932633d0ee84887ee94cadfead7a',1024,94)
]
manifest=[]
for slug,p,name,expected,cap,quality in entries:
    b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==expected,slug
    assert b[:4]==b'glTF'
    n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);binary=b[28+n:]
    source_bytes=len(b)
    # EXT_texture_webp changes only the image source pointer. Decode that
    # actual image with Pillow and write core JPEG/PNG; never re-export geometry.
    required=set(j.get('extensionsRequired',[]))
    assert required <= {'EXT_texture_webp'}, (slug,required)
    assert len(j['buffers'])==1,slug
    for t in j['textures']:
        ext=t.get('extensions',{})
        if 'EXT_texture_webp' in ext:
            t['source']=ext.pop('EXT_texture_webp')['source']
        assert not ext,(slug,ext)
        t.pop('extensions',None)
    for k in ['extensionsRequired','extensionsUsed']:
        if k in j:
            j[k]=[e for e in j[k] if e!='EXT_texture_webp']
            if not j[k]:del j[k]
    oldviews=j['bufferViews'];oldimages=j['images'];oldtex=j['textures']
    usedtex=[]
    for m in j['materials']:
        pbr=m.get('pbrMetallicRoughness',{})
        for key in ['normalTexture','occlusionTexture','emissiveTexture','extensions']:m.pop(key,None)
        pbr.pop('metallicRoughnessTexture',None)
        t=pbr.get('baseColorTexture')
        if t is not None:
            if t['index'] not in usedtex:usedtex.append(t['index'])
            t['index']=usedtex.index(t['index'])
    imageids=list(dict.fromkeys(oldtex[t]['source'] for t in usedtex))
    j['textures']=[dict(oldtex[t],source=imageids.index(oldtex[t]['source'])) for t in usedtex]
    j['images']=[oldimages[i] for i in imageids]
    # Retain all geometry/accessor buffer views. Only drop unreferenced image views.
    removed={im['bufferView'] for i,im in enumerate(oldimages) if i not in imageids}
    views={};data=bytearray();newviews=[];replacements={}
    for im in j['images']:
        idx=im['bufferView'];v=oldviews[idx];off=v.get('byteOffset',0)
        pic=Image.open(io.BytesIO(binary[off:off+v['byteLength']]))
        pic.thumbnail((cap,cap),Image.Resampling.LANCZOS)
        f=io.BytesIO()
        if 'A' not in pic.getbands() or pic.getchannel('A').getextrema()==(255,255):
            pic.convert('RGB').save(f,'JPEG',quality=quality,subsampling=0);im['mimeType']='image/jpeg'
        else:pic.save(f,'PNG',optimize=True);im['mimeType']='image/png'
        replacements[idx]=f.getvalue()
    for i,v in enumerate(oldviews):
        if i in removed:continue
        off=v.get('byteOffset',0);chunk=replacements.get(i,binary[off:off+v['byteLength']])
        while len(data)%4:data.append(0)
        views[i]=len(newviews);newviews.append(dict(v,byteOffset=len(data),byteLength=len(chunk)));data.extend(chunk)
    for a in j['accessors']:
        if 'bufferView' in a:a['bufferView']=views[a['bufferView']]
        if 'sparse' in a:
            for k in ['indices','values']:a['sparse'][k]['bufferView']=views[a['sparse'][k]['bufferView']]
    for im in j['images']:im['bufferView']=views[im['bufferView']]
    j['bufferViews']=newviews
    while len(data)%4:data.append(0)
    j['buffers'][0]['byteLength']=len(data)
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
    result=struct.pack('<4sII',b'glTF',2,28+len(js)+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
    # Verify geometry data is byte-identical for every accessor, including UVs.
    for old_i,new_i in views.items():
        if old_i in replacements:continue
        a,bv=oldviews[old_i],newviews[new_i]
        assert binary[a.get('byteOffset',0):a.get('byteOffset',0)+a['byteLength']]==data[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]
    assert all(im['mimeType'] in ('image/jpeg','image/png') for im in j['images'])
    (dst/name).write_bytes(result)
    triangles=sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives'])
    manifest.append(dict(name=name,source='https://mint.gg/free-3d-models/'+slug,license='CC0-1.0',original_sha256=expected,sha256=hashlib.sha256(result).hexdigest(),bytes=len(result),triangles=triangles,texture_cap=cap,source_bytes=source_bytes))
(dst/'licensed-runtime-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('LICENSED_RUNTIME',json.dumps(manifest))
