// Original terrain design, in world coordinates (x east, z south).
// Same 192 x 192 extent and 129 x 129 physics grid as the upstream engine.
import layout from '../../../docs/world/home/layout.json' with { type: 'json' };
import {fixedBoxes,lanternSpawns,futureLandmarks} from './HomeLayout.js';
import {bedStrength} from './HomeGardenPlan.js';
import {gardenFlags} from './HomeGardenDetailsPlan.js';
import {woodlandStrength,coastStrength,coastRadius} from './HomeWoodlandPlan.js';
export const SIZE=192, GRID=128, CELL=1.5, HEIGHT_STEP=3/128;
export const HEIGHT_OFFSET=64;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
export const routes=[
 {points:layout.roads.loop,r:layout.roads.width/2},
 ...layout.roads.spurs.map(points=>({points,r:1.42})),
 {points:[[13,-8],[20,-8],[33,-6],[48,-12],[61,-12]],r:1.7},
 {points:[[6,-12],[6,-18],[9,-31],[16,-44],[16,-60]],r:1.7},
 {points:[[0,9],[0,18],[4,31],[16,45],[23,57]],r:1.7},
 {points:[[0,9],[-20,10],[-33,8],[-45,18],[-60,21]],r:1.7},
 {points:[[6,-12],[9,-14]],r:1.5}
];
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz;const t=d?clamp(((x-a[0])*dx+(z-a[1])*dz)/d,0,1):0;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
export function roadDistance(x,z){
 let d=Infinity;
 for(const {points,r} of routes)for(let i=1;i<points.length;i++)d=Math.min(d,segmentDistance(x,z,points[i-1],points[i])-r);
 return Math.min(d,Math.hypot(x,z-9)-2.45,Math.hypot(x-9,z+14)-1.65,
 ...[[61,-12],[16,-60],[23,57],[-60,21]].map(([a,b])=>Math.hypot(x-a,z-b)-3.2));
}
const ellipse=(x,z,cx,cz,sx,sz)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
export function rawHeight(x,z){
 // A continuous dry island, asymmetric coast, four sculpted uplands.
 const angle=Math.atan2(z,x);
 const radius=coastRadius(angle);
 const rr=Math.hypot(x,z);
 const shore=-1.5*smooth(radius-6,radius+7,rr);
 const relief=3.4*ellipse(x,z,-33,-31,20,19)+2.6*ellipse(x,z,40,-35,22,16)
 +2.2*ellipse(x,z,-43,31,19,21)+1.7*ellipse(x,z,38,36,21,18)
 +1.25*ellipse(x,z,-23,-12,7,10)+1.05*ellipse(x,z,24,12,8,10);
 const terrace=smooth(22,35,Math.max(Math.abs(x),Math.abs(z)*20/18));
 // Flatten Home and route corridors; gradual transitions around tracks.
 const routeBlend=smooth(0.6,14,roadDistance(x,z));
 const dry=1-smooth(radius-11,radius+3,rr);
 const pads=futureLandmarks.reduce((f,p)=>Math.min(f,smooth(1.8,6,rectDistance(x,z,p.x,p.z,p.w,p.d))),1);
 return clamp(shore+relief*terrace*routeBlend*dry*pads,-1.5,4.45);
}
export function heightByte(h){return clamp(Math.round(h/HEIGHT_STEP)+HEIGHT_OFFSET,0,255)}
export function gridHeight(x,z){return (heightByte(rawHeight(x,z))-HEIGHT_OFFSET)*HEIGHT_STEP}
const heights=Array.from({length:GRID+1},(_,i)=>Array.from({length:GRID+1},(_,j)=>gridHeight(-96+i*CELL,-96+j*CELL)));
export function terrainHeight(x,z){
 const gx=clamp((x+96)/CELL,0,GRID-1e-8),gz=clamp((z+96)/CELL,0,GRID-1e-8);
 const i=Math.floor(gx),j=Math.floor(gz),a=gx-i,b=gz-j;
 return mix(mix(heights[i][j],heights[i+1][j],a),mix(heights[i][j+1],heights[i+1][j+1],a),b);
}
function rectDistance(x,z,cx,cz,w,d){return Math.hypot(Math.max(Math.abs(x-cx)-w/2,0),Math.max(Math.abs(z-cz)-d/2,0))}
// A separately sampled material map: surface only, never modifies the physics grid.
// R = driveway, G = garden stone, B = worn footpath.
// A = 0..127 wheel wear, 128..255 planted soil (mutually exclusive).
// Mask priorities are explicit so that the courtyard cannot bleed into the driving lane.
export function groundMasks(x,z){
 const h=terrainHeight(x,z),d=roadDistance(x,z);
 const edge=.12*Math.sin(x*1.73+z*.62)+.09*Math.sin(z*2.14-x*.41);
 const dry=smooth(-.25,-.04,h);
 const road=(1-smooth(-.26,.40,d+edge))*dry;
 // Workshop apron, cottage threshold and the small reading garden.
 const court=Math.min(rectDistance(x,z,-8.9,-1.6,4.4,2.95),rectDistance(x,z,-10,-3.12,3.25,1.2),rectDistance(x,z,-6.6,4,2.0,2.8));
 const stone=(1-smooth(.04,.36,court+edge*.4))*(1-road)*dry;
 const trail=Math.min(...gardenFlags.slice(1).map((b,i)=>segmentDistance(x,z,gardenFlags[i],b)),segmentDistance(x,z,[-8.8,-.65],[-5.9,-2.0]));
 const path=(1-smooth(.34,.67,trail+edge*.3))*(1-road)*(1-stone)*dry;
 let lane=Infinity;
 for(const route of routes)for(let i=1;i<route.points.length;i++)lane=Math.min(lane,segmentDistance(x,z,route.points[i-1],route.points[i]));
 const rut=(1-smooth(.12,.38,Math.abs(lane-.73)))*road*(1-stone);
 const soil=Math.max(bedStrength(x,z),woodlandStrength(x,z)*.78)*(1-road)*(1-stone)*(1-path)*dry;
 const encoded=soil>.012?.5+.5*soil:rut*.49;
 return [road,stone,path,encoded].map(v=>Math.round(clamp(v,0,1)*255));
}
export function makeGroundRaster(n=512){
 const data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)data.set(groundMasks((i+.5)/n*SIZE-96,(j+.5)/n*SIZE-96),(j*n+i)*4);
 return data;
}
export function terrainChannels(x,z){
 const h=terrainHeight(x,z),d=roadDistance(x,z);
 const edge=.17*Math.sin(x*1.73+z*.62)+.11*Math.sin(z*2.14-x*.41);
 const patches=.73+.27*Math.sin(x*.42+z*.21)*Math.cos(z*.52-x*.16);
 let grass=smooth(-.18,.50,d+edge)*smooth(-.36,-.06,h)*patches;
 for(const b of layout.buildings)grass*=smooth(0,.7,rectDistance(x,z,b.x,b.z,b.id==='cottage'?7.2:b.width+.5,b.id==='cottage'?5.7:b.depth+.5));
 grass*=smooth(0,.5,rectDistance(x,z,5,3,5.2,1.2));
 grass*=smooth(0,.5,rectDistance(x,z,8,-1,1.8,1));
 for(const [,cx,cz,,w,,d] of fixedBoxes)grass*=smooth(0,.35,rectDistance(x,z,cx,cz,w+.15,d+.15));
 for(const [cx,cz] of lanternSpawns)grass*=smooth(0,.3,rectDistance(x,z,cx,cz,.52,.52));
 for(const p of futureLandmarks)grass*=smooth(0,.9,rectDistance(x,z,p.x,p.z,p.w,p.d));
 grass*=smooth(0,.65,rectDistance(x,z,-8,-.7,4.2,2.25));
 const surface=groundMasks(x,z);grass*=1-Math.max(surface[1],surface[2])/255;
 grass*=1-bedStrength(x,z)*.84;
 grass*=1-woodlandStrength(x,z)*.68;
 grass*=1-coastStrength(x,z)*.94;
 // R: slab strength, G: grass, B: water depth, A: signed terrain elevation.
 return [Math.round((1-smooth(-.22,.42,d+edge)) * 42),Math.round(grass*255),Math.round(clamp(-h/1.5,0,1)*255),heightByte(h)];
}
export function makeRaster(n=512){
 const data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)data.set(terrainChannels((i+.5)/n*SIZE-96,(j+.5)/n*SIZE-96),(j*n+i)*4);
 return data;
}
export function makePositions(){
 const result=new Float32Array((GRID+1)**2*3);let i=0;
 for(let x=0;x<=GRID;x++)for(let z=0;z<=GRID;z++){result[i++]=x*CELL-96;result[i++]=heights[x][z];result[i++]=z*CELL-96}
 return result;
}
