"""Review small CC0 ground textures before integration. No runtime changes."""
import json, hashlib, io, urllib.request
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageEnhance, ImageFilter
out=Path('art/home/ground-review');out.mkdir(parents=True,exist_ok=True)
assets=[('gravel_road','Worn driveway'),('grass_path_2','Soft track'),('grey_stone_path','Garden paving')]
def fetch(url):
    req=urllib.request.Request(url,headers={'User-Agent':'jackh.fun open asset review/1.0'})
    with urllib.request.urlopen(req,timeout=40) as r:return r.read()
manifest=[]
sheet=Image.new('RGB',(960,340*len(assets)), '#e8e3d7')
draw=ImageDraw.Draw(sheet)
for i,(slug,role) in enumerate(assets):
    files=json.loads(fetch('https://api.polyhaven.com/files/'+slug))
    print('GROUND_API_KEYS',slug,list(files))
    # Poly Haven file keys are not uniform across legacy and newer assets.
    # Select only diffuse/albedo colour maps; never pick normal/roughness data.
    def flatten(obj):
        if isinstance(obj,dict):
            if isinstance(obj.get('url'),str):yield obj
            for v in obj.values():yield from flatten(v)
    all_files=list(flatten(files))
    import re
    choices=[v for v in all_files if re.search(r'(?:diff|diffuse|albedo|basecolor|base_color)[_.-]',v['url'],re.I) and re.search(r'1k\.(?:jpg|jpeg|png)(?:\?|$)',v['url'],re.I)]
    if not choices:
        print('GROUND_API_AVAILABLE',slug,[v['url'] for v in all_files][:35])
        raise ValueError('No 1K colour map for '+slug)
    rec=sorted(choices,key=lambda v: (not v['url'].lower().endswith('.jpg'),v.get('size',0)))[0]
    assert rec and rec['url'].startswith('https://'),slug
    source=fetch(rec['url'])
    if rec.get('md5'):assert hashlib.md5(source).hexdigest()==rec['md5'],slug
    im=Image.open(io.BytesIO(source)).convert('RGB')
    im.save(out/(slug+'-original.jpg'),quality=96,subsampling=0)
    im=im.resize((512,512),Image.Resampling.LANCZOS)
    # A muted texture variant for comparison, not photo-realistic final art.
    muted=ImageEnhance.Color(im).enhance(.32)
    muted=ImageEnhance.Contrast(muted).enhance(.72)
    muted=muted.filter(ImageFilter.GaussianBlur(.55))
    muted.save(out/(slug+'-muted.jpg'),quality=88,subsampling=0)
    lum=ImageOps.grayscale(im);lum=ImageEnhance.Contrast(lum).enhance(.58)
    # Neutral luminance map intended to blend with native terrain shader colors.
    mean=sum(lum.histogram()[k]*k for k in range(256))/(512*512)
    lut=[max(0,min(255,round(128+(k-mean)*.75))) for k in range(256)]
    detail=lum.point(lut)
    detail.save(out/(slug+'-detail.jpg'),quality=88)
    for j,pic in enumerate([im,muted,detail.convert('RGB')]):sheet.paste(pic.resize((320,320)),(j*320,i*340))
    draw.text((8,i*340+322),f'{role} | {slug} | original / muted / shader detail',fill='#34312e')
    manifest.append(dict(asset=slug,role=role,license='CC0-1.0',page='https://polyhaven.com/a/'+slug,download=rec['url'],sha256=hashlib.sha256(source).hexdigest(),runtime_bytes=(out/(slug+'-detail.jpg')).stat().st_size))
sheet.save(out/'comparison.jpg',quality=88)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('GROUND_CANDIDATES',json.dumps(manifest))
