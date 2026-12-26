import {chromium} from 'playwright';
import {routes,terrainHeight} from '../sources/Game/World/HomeTerrainData.js';
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:960,height:600}});
await p.goto('http://127.0.0.1:4173/?world=home-terrain&graphics=safe#skip');
await p.waitForFunction(()=>document.documentElement.dataset.jackWorldState==='ready',{},{timeout:150000});
await p.waitForTimeout(1500);
const paths=routes.map((r,i)=>({id:i,points:r.points.map(([x,z])=>[x,z,terrainHeight(x,z)])}));
const result=await p.evaluate(({paths})=>{
const g=window.game,v=g.physicalVehicle,pl=g.player,t=g.ticker;
g.rendering.renderer.setAnimationLoop(null);
const dt=1/60; t.delta=dt;t.deltaScaled=dt;t.deltaAverage=dt;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const results=[];
function step(acc,steer,brake=0){
pl.accelerating=acc;pl.steering=steer;pl.boosting=0;pl.braking=brake;
t.elapsed+=dt;t.elapsedScaled+=dt;
v.updatePrePhysics();g.physics.update();v.updatePostPhysics();
}
function trial(path,rev,n){
const pts=(rev?[...path.points].reverse():path.points);
const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
function sample(s){s=clamp(s,0,cum.at(-1));let i=1;while(i<cum.length-1&&cum[i]<s)i++;const a=pts[i-1],b=pts[i],u=(s-cum[i-1])/(cum[i]-cum[i-1]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
const a=pts[0],q=pts[1];v.moveTo({x:a[0],y:a[2]+1,z:a[1]},Math.atan2(a[1]-q[1],q[0]-a[0]));
v.stuck.active=false;v.stuck.savedItems=[];v.stuck.durationSaved=0;v.stuck.distance=0;
for(let i=0;i<90;i++)step(0,0,.3);
let progress=0,maxDeviation=0,offGround=0,stalls=0,last=0;
for(let frame=0;frame<12000;frame++){
const x=v.position.x,z=v.position.z;
let best=Infinity,next=progress;
for(let i=1;i<pts.length;i++){if(cum[i]<progress-1||cum[i-1]>progress+6)continue;
const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=cum[i]-cum[i-1],f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(len*len),0,1),d=Math.hypot(x-a[0]-dx*f,z-a[1]-dz*f);
if(d<best){best=d;next=cum[i-1]+len*f}}
progress=Math.max(progress,next);maxDeviation=Math.max(maxDeviation,best);
const remaining=cum.at(-1)-progress,end=pts.at(-1);
if(remaining<.75&&Math.hypot(x-end[0],z-end[1])<1.2)return {id:path.id,rev,n,pass:true,progress,maxDeviation,seconds:frame*dt,offGround};
const target=sample(progress+Math.min(3.2,Math.max(1.7,remaining)));
const desired=Math.atan2(target[1]-z,target[0]-x),heading=Math.atan2(v.forward.z,v.forward.x);
let angle=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
const steer=clamp(-angle*1.5,-1,1);
const speed=remaining<3?1.5:Math.abs(angle)>.35?2.0:3.1;
const acc=clamp(.35+(speed-v.xzSpeed)*.4,.08,.8);
step(acc,steer,v.xzSpeed>speed+1?.25:0);
if(v.wheels.inContactCount===0)offGround++;
if(!Number.isFinite(v.position.y)||v.position.y<-.5||v.upsideDown.active||best>5)return {id:path.id,rev,n,pass:false,reason:'outside corridor or inverted',progress,maxDeviation,seconds:frame*dt,position:v.position.toArray()};
if(frame%180===0){if(progress-last<.2)stalls++;else stalls=0;last=progress;if(stalls>=3)return {id:path.id,rev,n,pass:false,reason:'no forward progress',progress,maxDeviation,seconds:frame*dt,position:v.position.toArray()}}
}
return {id:path.id,rev,n,pass:false,reason:'time limit',progress,maxDeviation};
}
for(const path of paths)for(const rev of [false,true])for(let n=0;n<3;n++)results.push(trial(path,rev,n));
return results;
},{paths});
for(const r of result)console.log('HOME_ROUTE_TRIAL',JSON.stringify(r));
console.log('HOME_ROUTE_TOTAL',JSON.stringify({passed:result.filter(x=>x.pass).length,total:result.length}));
if(result.some(x=>!x.pass))process.exitCode=1;
}finally{await b.close()}
