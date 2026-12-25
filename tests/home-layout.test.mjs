import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {fixedBoxes,homePoints,crateSpawns} from '../sources/Game/World/HomeLayout.js';
import {terrainHeight,routes} from '../sources/Game/World/HomeTerrainData.js';
test('Home asset budgets and exact generated GLB size',()=>{const p=new URL('../static/jack/models/home/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',p)));const b=readFileSync(new URL('home-architecture.glb',p));assert.equal(b.length,m.bytes);assert.equal(b.toString('ascii',0,4),'glTF');assert.ok(m.bytes<5*1024*1024&&m.triangles<=150000&&m.draws<=100)});
const clear=(x,z,margin=.65)=>fixedBoxes.every(([,cx,cz,,w,,d])=>Math.abs(x-cx)>=w/2+margin||Math.abs(z-cz)>=d/2+margin);
test('all interactive locations and spawn are dry and outside solid geometry',()=>{for(const p of [...homePoints,{x:0,z:9}]){assert.equal(terrainHeight(p.x,p.z),0);assert.ok(clear(p.x,p.z),JSON.stringify(p))}});
test('main route centre lines have vehicle clearance from new colliders',()=>{for(const r of routes)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];for(let k=0;k<=100;k++){let t=k/100,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;assert.ok(clear(x,z,.65),JSON.stringify({x,z}))}}});
test('crate stack has three bodies and does not block the main loop',()=>{assert.equal(crateSpawns.length,3);for(const [x,z] of crateSpawns)assert.ok(x<11&&z===1)});
