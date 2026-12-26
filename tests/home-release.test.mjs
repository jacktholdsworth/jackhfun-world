import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const p=new URL('../static/jack/models/home/',import.meta.url);
const b=name=>readFileSync(new URL(name,p));
const sha=x=>createHash('sha256').update(x).digest('hex');
test('compressed Home architecture preserves the reviewed source and meets the runtime model budget',()=>{const r=JSON.parse(b('release-runtime-manifest.json'));assert.equal(sha(b(r.source)),r.source_sha256);assert.equal(sha(b(r.file)),r.sha256);assert.equal(b(r.file).length,r.bytes);const m=JSON.parse(b('licensed-runtime-manifest.json'));assert.equal(r.runtime_model_bytes,r.bytes+b('home-details.glb').length+m.reduce((n,x)=>n+b(x.name).length,0));assert.ok(r.runtime_model_bytes<=5*1024*1024);assert.ok(r.bytes<r.original_bytes);});
