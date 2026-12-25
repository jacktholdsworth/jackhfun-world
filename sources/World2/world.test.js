import test from 'node:test';
import assert from 'node:assert/strict';
import { destinations, spawn, mailSpots, dailyMail, ukDate, formatTime, worldObstacles } from './catalog.js';
import { isFree, lineFree, routeTo } from './navigation.js';
const obstacles=worldObstacles();
test('daily route is deterministic, distinct and contains five letters',()=>{
 const a=dailyMail('2026-12-25');assert.deepEqual(a,dailyMail('2026-12-25'));assert.equal(a.length,5);assert.equal(new Set(a.map(String)).size,5);assert.notDeepEqual(a,dailyMail('2026-12-26'));
});
test('daily challenge follows UK midnight, including summer time',()=>{
 assert.equal(ukDate(new Date('2026-06-30T23:10:00Z')),'2026-07-01');assert.equal(ukDate(new Date('2026-12-25T00:10:00Z')),'2026-12-25');
});
test('displayed time uses minutes and tenths',()=>{assert.equal(formatTime(65.54),'1:05.5');assert.equal(formatTime(0),'0:00.0')});
test('all published destinations are first-party and the three games have distinct URLs',()=>{
 for(const d of destinations)assert.equal(new URL(d.url).origin,'https://jackh.fun');
 assert.equal(new Set(destinations.slice(0,3).map(d=>d.url)).size,3);
});
test('collision boundaries and building interiors are blocked',()=>{
 assert.equal(isFree(30,0,obstacles),false);assert.equal(isFree(-22,-15,obstacles),false);assert.equal(isFree(spawn.x,spawn.z,obstacles),true);
});
function verify(start,end){const path=routeTo(start,end.x,end.z,obstacles);assert.ok(path.length>0,JSON.stringify(end));let a=start;for(const b of path){assert.ok(lineFree(a,b,obstacles),JSON.stringify({a,b}));a=b}assert.ok(Math.hypot(a.x-end.x,a.z-end.z)<1.5)}
test('every destination entrance can be reached from the village',()=>{
 for(const d of destinations)verify(spawn,{x:d.x,z:d.z+(d.z>0?-4.5:4.5)});
});
test('every daily mail spot and return postbox can be reached from every other spot',()=>{
 const points=[...mailSpots.map(([x,z])=>({x,z})),{x:0,z:10},spawn];for(const a of points)for(const b of points)verify(a,b);
});
test('route planner goes around buildings instead of through them',()=>{
 const a={x:-22,z:-9},b={x:-22,z:-21};assert.equal(lineFree(a,b,obstacles),false);verify(a,b)
});

test('farm fence and tree trunks are physical obstacles',()=>{assert.equal(isFree(-20,25,obstacles),false);assert.equal(isFree(-10,-15,obstacles),false);verify(spawn,{x:-20,z:22})});

test('regression: courier cannot cut the cottage corner from the observed stuck position',()=>{
 const a={x:-6.42,z:-3.57},b={x:22,z:22};assert.equal(isFree(a.x,a.z,obstacles),true);assert.equal(lineFree(a,b,obstacles),false);verify(a,b);
});
test('a shallow corner intersection is blocked even when shorter than a sampling interval',()=>{
 const o=[{x:0,z:0,hx:1,hz:1}];assert.equal(lineFree({x:.99,z:1.01},{x:1.02,z:.95},o),false);
});
