// Landscape compositions, not uniform scatter. The open meadow and vehicle
// approaches remain intentionally clear. All locations use world x,z.
export const woodlandPatches=[
 [-18,-10,3.3,2.8],[-18,-5,2.8,3.1],[-18,1,2.7,2.5],
 [-13,-13,3.7,2.6],[-7,-14,3.6,2.6],[-18,14,3.0,2.4],
 [-9,15.2,2.8,2.1],[6,17,2.6,2.0],[21,8,3.3,3.0],
 [20,-12,3.8,3.1],[-29,-9,4.1,3.0],[-29,24,3.8,3.6],
 [26,-25,3.6,3.0],[35,31,4.5,3.2]
];
const clamp=(x)=>Math.max(0,Math.min(1,x));
const ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function woodlandStrength(x,z){
 let v=0;
 for(const [cx,cz,rx,rz] of woodlandPatches){
  if(Math.abs(x-cx)>rx*1.3||Math.abs(z-cz)>rz*1.3)continue;
  const d=Math.hypot((x-cx)/rx,(z-cz)/rz);
  v=Math.max(v,1-ramp(.25,1.25,d+.07*Math.sin(x*2.3+z*.7)));
 }
 return v;
}
export function coastRadius(angle){return 76+5*Math.sin(3*angle+.7)+3*Math.cos(5*angle)}
export function coastStrength(x,z){
 const r=Math.hypot(x,z),edge=coastRadius(Math.atan2(z,x));
 return ramp(edge-11,edge-5,r);
}
export function landscapePlan(height,roadDistance,boxes,landmarks){
 const clear=(x,z,margin)=>roadDistance(x,z)>margin&&!boxes.some(([,cx,cz,,w,,d])=>Math.abs(x-cx)<w/2+margin&&Math.abs(z-cz)<d/2+margin)&&!landmarks.some(p=>Math.abs(p.x-x)<p.w/2+margin&&Math.abs(p.z-z)<p.d/2+margin);
 const shrubs=[],stones=[],reeds=[];
 for(const [i,[cx,cz,rx,rz]] of woodlandPatches.entries()){
  for(let k=0;k<4;k++){
   const angle=(k+1)*2.399+i*.81,r=.48+.12*k,x=cx+Math.cos(angle)*rx*r,z=cz+Math.sin(angle)*rz*r;
   if(height(x,z)<-.08||!clear(x,z,.95))continue;
   if(k<3)shrubs.push({x,z,size:.48+.13*((i+k)%4),tone:i%2});
   else stones.push({x,z,w:.42+.12*(i%3),d:.38+.08*(i%4),h:.23,angle:i*2.399,shore:false});
  }
 }
 // Six discrete shoreline groups near existing route ends, no continuous
 // decorative ring. Sample the actual heightfield rather than assuming a circle.
 for(const [i,a] of [-.22,.16,.97,1.28,2.78,-1.37].entries()){
  for(let k=0;k<9;k++){
   const angle=a+(k-4)*.024,r0=coastRadius(angle);
   let target=null,best=Infinity;
   for(let r=r0-8;r<=r0+3;r+=.2){
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r,h=height(x,z);
    const score=Math.abs(h-(-.09));
    if(score<best&&clear(x,z,2.0)){best=score;target={x,z,h}}
   }
   if(!target||best>.13)continue;
   const {x,z}=target;
   if(k%3===0)stones.push({x,z,w:.75+.15*(k%4),d:.55,h:.36,angle:i+k*.7,shore:true});
   else reeds.push({x,z,size:.45+.12*(k%4),angle:i*1.8+k*.7});
  }
 }
 return {shrubs,stones,reeds};
}
