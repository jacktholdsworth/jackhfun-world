"""Acquire the exact selected Quaternius Poly Pizza collection from public page metadata.
Fail closed on ambiguity, unavailable access or invalid GLB. No API credentials."""
import urllib.request,re,struct,json,hashlib,html
from pathlib import Path
out=Path('art/home/pine-review');out.mkdir(parents=True,exist_ok=True)
page='https://poly.pizza/m/oYtDty0fR6'
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; jackh.fun asset review)'}),timeout=35) as r:return r.read()
raw=html.unescape(get(page).decode('utf-8')).replace('\\/','/').replace('\\u002F','/').replace('\\u002f','/')
assert 'Quaternius' in raw and 'Pine Trees' in raw, 'Unexpected asset page'
urls=list(dict.fromkeys(re.findall(r'https://static\.poly\.pizza/[A-Za-z0-9_./%-]+\.glb',raw)))
# Only use the exact model page's download field if there are several links.
if len(urls)!=1:
    preferred=list(dict.fromkeys(re.findall(r'["\\]*(?:Download|download|downloadUrl|modelUrl|glbUrl|gltfUrl)["\\]*\s*:\s*["\\]*(https://static\.poly\.pizza/[A-Za-z0-9_./%-]+\.glb)',raw,re.I)))
    if len(preferred)==1:urls=preferred
assert len(urls)==1, f'Expected unambiguous GLB URL; found {len(urls)}'
b=get(urls[0]);assert b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0] and len(b)<20*1024*1024
(out/'original.glb').write_bytes(b)
(out/'source.json').write_text(json.dumps(dict(author='Quaternius',license='CC0-1.0',page=page,download=urls[0],sha256=hashlib.sha256(b).hexdigest()),indent=2))
print('PINE_SOURCE',urls[0],len(b))
