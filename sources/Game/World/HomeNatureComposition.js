// Home landscape composition. Named groves, preserved sightlines and
// source-derived conservative canopy envelopes; no random global scatter.
// Coordinates in metres, x east, z south. Bounds ratios include a small
// allowance for Draco quantization; runtime also checks the actual GLB.
export const treeRadiusRatio={Pine_1:.50,Pine_2:.56,Pine_3:.44,Pine_4:.43,Pine_5:.61,CommonTree_1:.46,CommonTree_3:.34};
export const groves=[
 {id:'west-cottage',x:-19,z:-5,rx:5,rz:8,n:6,near:true},
 {id:'north-cottage',x:-12,z:-15,rx:7,rz:4,n:6,near:true},
 {id:'studio-back',x:-19,z:8,rx:5,rz:5,n:5,near:true},
 {id:'east-frame',x:21,z:5,rx:4,rz:9,n:5,near:true},
 {id:'north-frame',x:0,z:-21,rx:6,rz:5,n:5,near:true},
 {id:'western-ridge',x:-32,z:-18,rx:8,rz:7,n:6},
 {id:'wilderness-gate',x:-31,z:15,rx:8,rz:5,n:6},
 {id:'western-forest',x:-48,z:4,rx:8,rz:8,n:6},
 {id:'southwest-forest',x:-43,z:32,rx:9,rz:7,n:6},
 {id:'northwest-forest',x:-30,z:-41,rx:9,rz:7,n:5},
 {id:'frontier-flank',x:-1,z:-44,rx:7,rz:7,n:4},
 {id:'frontier-east',x:32,z:-47,rx:7,rz:7,n:4},
 {id:'industrial-fringe',x:47,z:-24,rx:7,rz:5,n:4},
 {id:'east-woods',x:42,z:13,rx:8,rz:8,n:5},
 {id:'culture-west',x:-9,z:34,rx:6,rz:7,n:4},
 {id:'culture-east',x:30,z:35,rx:6,rz:8,n:4},
 {id:'southern-woods',x:3,z:54,rx:7,rz:5,n:3}
];
const broadleafAnchors=[
 [-16.5,-12,4.4],[-17.4,2.8,4.2],[-12.4,10.3,4.1],
 [-7.5,22.5,4.6],[7.8,25.5,4.2],[-2,36,4.6],[19,31,4.2],[13,44,4.8],[30,49,4.2],[33,21,4.5]
];
export const sightlines=[
 [[0,9],[-10,-6],1.0],[[0,9],[-10,4],1.0],[[0,9],[5,3],1.0],
 [[9,-14],[22.5,-33],2.0],[[13,-8],[36,-18],1.8]
];
export function segmentDistance(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],n=dx*dx+dz*dz;
 const t=n?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/n)):0;
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
}
const rectDistance=(x,z,cx,cz,w,d)=>Math.hypot(Math.max(0,Math.abs(x-cx)-w/2),Math.max(0,Math.abs(z-cz)-d/2));
export function treeClearance(p,env){
 const {x,z,radius:r}=p;
 if(env.height(x,z)<-.04||env.coast(x,z)>.5)return false;
 if(env.road(x,z)<r+.45)return false;
 if(rectDistance(x,z,6.5,-.5,9,15)<r)return false;
 if(env.boxes.some(([,cx,cz,,w,,d])=>rectDistance(x,z,cx,cz,w,d)<r+.45))return false;
 if(env.landmarks.some(v=>rectDistance(x,z,v.x,v.z,v.w,v.d)<r+1))return false;
 if(env.points.some(v=>Math.hypot(x-v.x,z-v.z)<r+1.8))return false;
 if(sightlines.some(([a,b,margin])=>segmentDistance(x,z,a,b)<r+margin))return false;
 return true;
}
export function makeTreePlan(env){
 const trees=[];
 const add=(name,x,z,height,zone,angle)=>{
  const p={name,x,z,height,zone,angle,radius:height*treeRadiusRatio[name]};
  if(!treeClearance(p,env)||trees.some(q=>Math.hypot(x-q.x,z-q.z)<Math.max(2.8,(p.radius+q.radius)*.72)))return false;
  trees.push(p);return true;
 };
 for(const [i,[cx,cz,h]] of broadleafAnchors.entries()){
  const name=i<3&&i%2===0?'CommonTree_1':'CommonTree_3';
  for(let k=0;k<18;k++){
   const a=k*2.399+i*.71,r=k===0?0:.6+Math.sqrt(k)*.83;
   if(add(name,cx+Math.cos(a)*r,cz+Math.sin(a)*r,h,i<3?'cottage':'cultural',a))break;
  }
 }
 for(const [i,g] of groves.entries()){
  let count=0;
  for(let k=0;k<100&&count<g.n;k++){
   const a=k*2.399963+i*.83,r=k===0?0:Math.sqrt((k+.5)/100)*1.05;
   const x=g.x+Math.cos(a)*g.rx*r,z=g.z+Math.sin(a)*g.rz*r;
   const variant=g.near?(count+i)%4+1:((count+i)%3===0?((i+count)%4)+1:5);
   const h=(g.near?3.7:4.7)+((i*7+k*13)%17)*.10;
   if(add('Pine_'+variant,x,z,h,g.id,a))count++;
  }
 }
 return trees;
}
// Planting palettes are chosen by habitat, not a global alternating sequence.
export function gardenFlower(p,i){
 if(p.x>0)return i%3===0?'Flower_3_Group':'Clover_1';
 if(p.z>2)return i%3===0?'Flower_3_Group':'Plant_1';
 return p.style===0?'Flower_4_Group':p.style===1?'Flower_3_Group':(i%2?'Clover_1':'Plant_1');
}
export function woodlandPlant(p,i,trees){
 const shaded=trees.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<t.radius+1.8);
 if(!shaded)return i%3===0?'Bush_Common':'Grass_Common_Short';
 return i%7===0?'Mushroom_Common':i%3===0?'Bush_Common':'Fern_1';
}
