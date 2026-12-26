// Composition anchors, not random scatter. All positions in metres, x east/z south.
// Beds define both planted objects and the ground mask.
export const beds=[
 {x:-14.0,z:-7.2,rx:1.5,rz:2.1,style:0},
 {x:-10.4,z:-9.15,rx:2.7,rz:.55,style:1},
 {x:-5.6,z:-7.2,rx:.65,rz:1.9,style:1},
 {x:-12.6,z:-1.65,rx:1.35,rz:1.05,style:0},
 {x:-10.65,z:-.35,rx:1.30,rz:.48,style:2},
 {x:-5.8,z:1.2,rx:.7,rz:.65,style:2},
 {x:-6.9,z:-.9,rx:.45,rz:.55,style:1},
 {x:-12.0,z:7.6,rx:1.5,rz:.85,style:0},
 {x:6.1,z:4.6,rx:1.25,rz:.65,style:1},
 {x:9.3,z:-3.7,rx:1.0,rz:.75,style:2}
];
export const hedges=[
 [[-15,-8.6],[-15,-3.2]], [[-14.8,-9.35],[-11.9,-9.35]],
 [[-8.0,-9.35],[-5.45,-9.35]], [[-5.45,-9.35],[-5.45,-5.5]],
 [[-14.4,-.65],[-11.7,-.65]]
];
export const woodlandAnchors=[[-18,-10],[-18,-5],[-18,1],[-17,5],[-16,9],[-13,-13],[-9,-13],[-4,-14],[-20,-16],[20,-10],[21,-4],[20,8],[15,13],[11,14]];
export function bedStrength(x,z){
 let strength=0;
 for(const b of beds){
  const d=Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);
  const t=Math.max(0,Math.min(1,(1.18-d)/.36));
  strength=Math.max(strength,t*t*(3-2*t));
 }
 return strength;
}
export function plantingPlan(roadDistance,terrainHeight,fixedBoxes){
 const clear=(x,z,margin)=>roadDistance(x,z)>margin&&terrainHeight(x,z)>=-.08&&!fixedBoxes.some(([,cx,cz,,w,,d])=>Math.abs(cx-x)<w/2+margin&&Math.abs(cz-z)<d/2+margin);
 const shrubs=[],flowers=[];
 for(const [i,[a,b]] of hedges.entries()){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(length/.65);
  for(let k=0;k<=count;k++){
   const t=k/count,x=a[0]+(b[0]-a[0])*t+.07*Math.sin(k*2.4),z=a[1]+(b[1]-a[1])*t+.07*Math.cos(k*2.1);
   if(clear(x,z,.45))shrubs.push({x,z,size:.46+.09*Math.sin(k*1.7+i),style:0});
  }
 }
 for(const [i,b] of beds.entries()){
  for(let k=0;k<14;k++){
   const a=k*2.399+i*.83,r=Math.sqrt((k+.5)/14)*.83,x=b.x+Math.cos(a)*r*b.rx,z=b.z+Math.sin(a)*r*b.rz;
   if(!clear(x,z,.24))continue;
   if(k%4===0)shrubs.push({x,z,size:.22+(k%3)*.05,style:1});
   else flowers.push({x,z,size:.7+(k%4)*.16,style:b.style});
  }
 }
 return {shrubs,flowers};
}
