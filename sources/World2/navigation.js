const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export function isFree(x,z,obstacles){if(x<-32||x>26||z<-26.8||z>28)return false;return !obstacles.some(o=>Math.abs(x-o.x)<o.hx&&Math.abs(z-o.z)<o.hz)}
export function lineFree(a,b,obstacles){const dist=Math.hypot(b.x-a.x,b.z-a.z);const n=Math.max(1,Math.ceil(dist/.45));for(let i=1;i<=n;i++)if(!isFree(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n),obstacles))return false;return true}
export function routeTo(start,x,z,obstacles){let goal={x:clamp(x,-31,25),z:clamp(z,-26,27)};
 if(isFree(goal.x,goal.z,obstacles)&&lineFree(start,goal,obstacles))return [goal];
 const grid=1.5,key=(x,z)=>x+','+z,pt=(x,z)=>({x:x*grid,z:z*grid});
 const nearest=(p)=>{let bx=Math.round(p.x/grid),bz=Math.round(p.z/grid),best=null,dist=Infinity;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){let q=pt(bx+i,bz+j);let d=Math.hypot(q.x-p.x,q.z-p.z);if(d<dist&&isFree(q.x,q.z,obstacles)){best=[bx+i,bz+j];dist=d}}return best};
 const a=nearest(start),b=nearest(goal);if(!a||!b)return [];
 const q=[a],prev=new Map([[key(...a),null]]);let found=false;
 for(let i=0;i<q.length;i++){let [gx,gz]=q[i];if(gx===b[0]&&gz===b[1]){found=true;break}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){let nx=gx+dx,nz=gz+dz,k=key(nx,nz),p=pt(nx,nz);if(prev.has(k)||!isFree(p.x,p.z,obstacles)||!lineFree(pt(gx,gz),p,obstacles))continue;prev.set(k,[gx,gz]);q.push([nx,nz])}}
 if(!found)return [];
 let raw=[],at=b;while(at){raw.push(pt(...at));at=prev.get(key(...at))}raw.reverse();
 if(isFree(goal.x,goal.z,obstacles)&&lineFree(raw.at(-1),goal,obstacles))raw.push(goal);
 const result=[];let anchor=start,i=0;while(i<raw.length){let best=i;for(let j=raw.length-1;j>=i;j--)if(lineFree(anchor,raw[j],obstacles)){best=j;break}result.push(raw[best]);anchor=raw[best];i=best+1}return result
}
