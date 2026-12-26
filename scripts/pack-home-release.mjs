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
const originalTriangles=count(a.j),runtimeTriangles=count(b.j);
assert.ok(runtimeTriangles<=originalTriangles&&originalTriangles-runtimeTriangles<=Math.ceil(originalTriangles*.001),'Unexpected triangle count change');
assert.deepEqual(names(a.j),names(b.j));
// Draco can drop collapsed/degenerate faces during encoding. Require all mesh
// primitives and their material associations to survive, with close bounds.
const primitives=j=>j.meshes.flatMap(m=>m.primitives.map(p=>({name:j.materials[p.material]?.name,min:j.accessors[p.attributes.POSITION].min,max:j.accessors[p.attributes.POSITION].max})));
const before=primitives(a.j),after=primitives(b.j);
assert.equal(before.length,after.length);
for(let i=0;i<before.length;i++){
 assert.equal(before[i].name,after[i].name);
 for(const k of ['min','max'])for(let axis=0;axis<3;axis++)assert.ok(Math.abs(before[i][k][axis]-after[i][k][axis])<.006,'Primitive bounds changed');
}

assert.ok(b.j.extensionsRequired.includes('KHR_draco_mesh_compression'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(readFileSync(p+'licensed-runtime-manifest.json'));
const total=b.b.length+readFileSync(p+'home-details.glb').length+manifest.reduce((n,m)=>n+readFileSync(p+(m.name==='mignon-runtime.glb'?'mignon-idle.glb':m.name)).length,0);
assert.ok(total<=5*1024*1024,'Home runtime model budget exceeded: '+total);
const record={source:source.split('/').at(-1),source_sha256:hash(a.b),file:target.split('/').at(-1),sha256:hash(b.b),bytes:b.b.length,original_bytes:a.b.length,triangles:runtimeTriangles,original_triangles:originalTriangles,removed_triangles:originalTriangles-runtimeTriangles,mignon_runtime:'mignon-idle.glb',runtime_model_bytes:total};
writeFileSync(p+'release-runtime-manifest.json',JSON.stringify(record,null,2)+'\n');console.log('HOME_RELEASE_BUDGET',JSON.stringify(record));
