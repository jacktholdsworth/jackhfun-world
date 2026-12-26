// Preserve the authored GLB and its material names, compress only its runtime
// geometry using the same Draco decoder already shipped with the engine.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const p='static/jack/models/home/';
const source=p+'home-architecture.glb',target=p+'home-architecture-runtime.glb';
execFileSync('node_modules/.bin/gltf-transform',['draco',source,target,'--method','edgebreaker','--quantization-volume','mesh','--quantize-position','16','--quantize-normal','12','--quantize-texcoord','14','--quantize-color','10','--quantize-generic','12'],{stdio:'inherit'});
const read=f=>{const b=readFileSync(f);return {b,j:JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())}};
const a=read(source),b=read(target);
const count=j=>j.meshes.reduce((n,m)=>n+m.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),0);
const names=j=>j.materials.map(m=>m.name).sort();
assert.equal(count(a.j),count(b.j));assert.deepEqual(names(a.j),names(b.j));
assert.ok(b.j.extensionsRequired.includes('KHR_draco_mesh_compression'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(readFileSync(p+'licensed-runtime-manifest.json'));
const total=b.b.length+readFileSync(p+'home-details.glb').length+manifest.reduce((n,m)=>n+readFileSync(p+m.name).length,0);
assert.ok(total<=5*1024*1024,'Home runtime model budget exceeded: '+total);
const record={source:source.split('/').at(-1),source_sha256:hash(a.b),file:target.split('/').at(-1),sha256:hash(b.b),bytes:b.b.length,original_bytes:a.b.length,triangles:count(b.j),runtime_model_bytes:total};
writeFileSync(p+'release-runtime-manifest.json',JSON.stringify(record,null,2)+'\n');console.log('HOME_RELEASE_BUDGET',JSON.stringify(record));
