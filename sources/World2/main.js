import * as THREE from 'three';
import { Events } from '../Game/Events.js';
import { isFree as navFree, lineFree as navLineFree, routeTo as planRoute } from './navigation.js';
import { HOME, destinations, spawn, dailyMail, ukDate, formatTime, villageFences, villageTrees, villageCottages, worldObstacles } from './catalog.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('world'), shelf=$('shelf'), labelLayer=$('labels');
const events=new Events();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const P={grass:0x92ad70,grass2:0xa5bc82,stone:0xc9b99a,roof:0x69716b,road:0xd9c298,water:0x71a4a9,wood:0x927c58,ink:0x485448};
let renderer,scene,camera,routeLine,car,carWheels=[],mapPins=[],mailMeshes=[],sheep=[],train,active=true,overview=true,ready=false,selected=null,nearby=null,path=[],speed=0,heading=0,position=new THREE.Vector3(spawn.x,0,spawn.z),viewTarget=new THREE.Vector3(),camOffset=new THREE.Vector3(24,43,43);
const obstacles=worldObstacles(),roadRects=[],materials=new Map(),keys=new Set(),temp=new THREE.Vector3(),ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),pointer=new THREE.Vector2();
const challenge={state:'idle',day:null,spots:[],collected:new Set(),start:0,finish:0};
let seed=1691;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function mat(c){if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.92}));return materials.get(c)}
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,12),coneGeo=new THREE.ConeGeometry(1,1,7),sphereGeo=new THREE.IcosahedronGeometry(1,0);
function mesh(geo,c,x,y,z,sx,sy,sz,parent=scene,shadow=true){const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
function box(c,x,y,z,w,h,d,parent=scene,shadow=true){return mesh(boxGeo,c,x,y,z,w,h,d,parent,shadow)}
function cyl(c,x,y,z,r,h,parent=scene){return mesh(cylGeo,c,x,y,z,r,h,r,parent)}
function group(x=0,z=0,parent=scene){let g=new THREE.Group();g.position.set(x,0,z);parent.add(g);return g}
function house(x,z,w,d,h,wall,roof=P.roof,front=1){
 const g=group(x,z);box(wall,0,h/2,0,w,h,d,g);
 const shape=new THREE.Shape();shape.moveTo(-w/2-.25,0);shape.lineTo(w/2+.25,0);shape.lineTo(0,h*.45);shape.closePath();
 const roofGeo=new THREE.ExtrudeGeometry(shape,{depth:d+.5,bevelEnabled:false});const r=new THREE.Mesh(roofGeo,mat(roof));r.position.set(0,h,-d/2-.25);r.castShadow=true;r.receiveShadow=true;g.add(r);
 const frontZ=front*(d/2+.035);box(0x5b6254,0,.8,frontZ,.78,1.6,.08,g);
 for(const side of [-1,1]){
  const xx=side*w*.29;box(0xede7cb,xx,h*.62,frontZ,.92,.89,.09,g);box(0x526d71,xx,h*.62,frontZ+front*.06,.71,.67,.06,g);
  box(0xe4d8b8,xx,h*.62,frontZ+front*.10,.06,.74,.03,g);box(0xe4d8b8,xx,h*.62,frontZ+front*.10,.78,.06,.03,g);
 }
 box(0x9b8a73,-w*.28,h+.78,0,.65,1.9,.65,g);
 box(0xc6b49a,-w*.28,h+1.66,0,.82,.16,.82,g);
 box(0xa89875,0,.1,frontZ+front*.7,1.4,.2,1.2,g);
 return g
}
function tree(x,z,size=1,colour=0x638d5d){const g=group(x,z);mesh(cylGeo,0x806649,0,size*.7,0,size*.16,size*1.4,size*.16,g);for(const [dx,dy,dz,s] of [[0,1.8,0,1.0],[-.38,1.38,.05,.66],[.4,1.4,.2,.68]])mesh(sphereGeo,colour,dx*size,dy*size,dz*size,s*size,s*size,s*size,g);return g}
function pine(x,z,s){const g=group(x,z);cyl(0x79694b,0,s*.45,0,s*.13,s*.9,g);for(let i=0;i<3;i++)mesh(coneGeo,i===2?0x759361:0x527b59,0,s*(.9+i*.5),0,s*(.85-i*.19),s*1.25,s*(.85-i*.19),g);return g}
function fence(x1,z1,x2,z2){const g=group();let len=Math.hypot(x2-x1,z2-z1),a=Math.atan2(x2-x1,z2-z1);let n=Math.ceil(len/2);for(let i=0;i<=n;i++){let t=i/n;box(0xaca181,lerp(x1,x2,t),.45,lerp(z1,z2,t),.2,.9,.2,g)}for(let y of [.33,.68]){let m=box(0xb7aa86,(x1+x2)/2,y,(z1+z2)/2,.13,.14,len,g);m.rotation.y=a}return g}
function road(x,z,w,d){roadRects.push({x,z,w,d});box(P.road,x,.018,z,w,.055,d,scene,false)}
function roadAt(x,z){return roadRects.some(r=>Math.abs(x-r.x)<=r.w/2&&Math.abs(z-r.z)<=r.d/2)}
function stepping(x,z){for(let i=0;i<3;i++)box(0xb9ae8c,x,.055,z+i*.45,.78,.07,.29,scene,false)}
function lamp(x,z){cyl(0x586252,x,1.1,z,.055,2.2);box(0x6a6d55,x,2.15,z,.55,.13,.23);box(0xf6d797,x+.15,2,z,.24,.28,.24)}
function sign(x,z,col){cyl(0x927c58,x,.65,z,.1,1.3);box(col,x,1.35,z,1.45,.58,.13);box(0xe9d9b7,x,1.35,z+.075,1.12,.06,.015)}
function sheepAt(x,z){const g=group(x,z);mesh(sphereGeo,0xf6edd7,0,.42,0,.53,.42,.67,g);mesh(sphereGeo,0x56574c,0,.46,.58,.23,.27,.25,g);for(const a of [-1,1])for(const b of [-1,1])box(0x69634f,a*.26,.16,b*.33,.095,.32,.095,g);sheep.push({g,x,z,phase:rnd()*6.28});return g}
function buildTerrain(){
 box(0x95886e,0,-1.0,0,75,1.8,65,scene,false);box(P.grass,0,-.08,0,74,.16,64,scene,false);
 // Distinct fields, stone walls and roads give a readable map.
 box(P.grass2,-25,.012,13,16,.035,27,scene,false);box(0xb6c59b,23,.012,15,12,.035,26,scene,false);
 box(0x98b37c,0,.012,-22,14,.035,14,scene,false);
 road(0,6,54,4);road(0,-9,48,3.8);road(-17,-1,3.6,22);road(17,-1,3.6,22);road(0,-4,4,43);
 road(-22,11,3.6,8);road(21,11,3.6,8);road(-22,-12,3,7);road(20,-12,3,7);
 // The canal runs on the east edge, with a lock and bridge.
 box(0x8c9877,30,.015,0,6,.06,63,scene,false);box(P.water,30,.044,0,4.6,.045,62,scene,false);
 for(let i=0;i<23;i++){let z=-29+i*2.6;box(0xc1b798,27.45,.16,z,.45,.28,2.5);box(0xc1b798,32.55,.16,z,.45,.28,2.5)}
 box(0xc3b192,30,.18,6,6,.32,4.2);fence(27,4,33,4);fence(27,8,33,8);
 // A railway on the northern boundary, distinct from the upcoming workshop.
 for(let i=0;i<42;i++)box(0x938771,-33+i*1.6,.09,-29.3,.22,.11,2.2,scene,false);
 for(let z of [-30,-28.6])box(0x636b69,0,.18,z,68,.10,.12,scene,false);
 train=group(-23,-29.3);box(0x3e615b,0,.69,0,3.5,1.02,1.65,train);box(0xdac99b,.6,1.27,0,1.5,.9,1.65,train);box(0x46534d,.6,1.77,0,1.8,.15,1.85,train);box(0x344c47,-2,.7,0,.5,1.1,1.3,train);for(let x of [-1.25,1.25])for(let z of [-.85,.85]){const m=mesh(cylGeo,0x3c4139,x,.36,z,.33,.2,.33,train);m.rotation.x=Math.PI/2}
 // Peripheral hills and trees frame rather than obstruct the playable streets.
 for(let i=0;i<15;i++){let x=-34+rnd()*68,z=i%2===0?-32:31;mesh(sphereGeo,i%3===0?0x94ae7b:0x9bb481,x,-.1,z,3+rnd()*6,1.0+rnd()*2.2,2.8+rnd()*3,scene,false)}
 for(let i=0;i<35;i++){let x=i%2?-33:25,z=-27+rnd()*54;if(Math.abs(z-6)<3)continue;tree(x+(rnd()-.5)*1.5,z,.7+rnd()*.6,i%3?0x699260:0x849e66)}
 for(let i=0;i<13;i++)pine(-29+i*4.8,29,.7+rnd()*.5);
 for(let i=0;i<85;i++){let x=-32+rnd()*57,z=-27+rnd()*54;if(Math.abs(z-6)<3||Math.abs(z+9)<3||Math.abs(x)<3||Math.abs(Math.abs(x)-17)<3)continue;
  const s=.07+rnd()*.13;mesh(sphereGeo,i%5?0x839b68:0xe8c777,x,.08,z,s,s*.8,s,scene,false)
 }
}
function buildVillage(){
 // Puzzle shop: large playing cards outside a stone cottage.
 let g=house(-22,-15,5,4.2,2.9,0xcbbb97,0xa35e45);
 for(let i=0;i<3;i++){let c=box(0xffefd1,-1.1+i*.7,2.15,2.23,.57,.84,.09,g);c.rotation.z=(i-1)*.18;box(i===1?0xb65f46:0x5f8168,-1.1+i*.7,2.14,2.29,.21,.23,.04,g)}
 sign(-24,-10.7,0xb86c43);stepping(-22,-11.6);
 // Picture house: asymmetric roof, two coloured images on the facade.
 g=house(20,-15,5.7,4.1,3.2,0xbfc6b6,0x63818b);
 for(const [x,col] of [[-1.6,0xe3b954],[1.6,0x7b9568]]){box(0xe8dbc0,x,2.3,2.1,1.15,.85,.10,g);box(col,x,2.3,2.17,.82,.57,.04,g)}
 sign(22,-10.6,0x688c9c);stepping(20,-11.7);
 // Farm: stone barn, fenced pasture and a moving flock.
 g=house(-22,14,5.8,4.4,2.8,0xc1b391,0x7a795c,-1);
 box(0x7c654c,-22,.95,11.75,1.6,1.9,.09);sign(-24,9.1,0x7d8554);
 for(const f of villageFences)fence(...f);
 for(let i=0;i<8;i++)sheepAt(-29+rnd()*12,20+rnd()*3.8);
 for(let i=0;i<4;i++){const m=mesh(cylGeo,0xd4b66c,-29+i*.9,.4,14,.44,.7,.44);m.rotation.z=Math.PI/2}
 // Mill library: red brick, tall chimney, water wheel and an outdoor bench.
 g=house(21,14,6,5,4.1,0xa97860,0x625e55,-1);
 box(0xb58067,24,3.1,16,1.1,6.2,1.1);box(0x6b5b4e,24,6.22,16,1.4,.18,1.4);
 const wheel=group(24.8,14);const hub=mesh(cylGeo,0x826b4b,0,1.45,0,1.25,.25,1.25,wheel);hub.rotation.z=Math.PI/2;
 for(let i=0;i<8;i++){const m=box(0xb39c70,0,1.45,0,.35,2.25,.13,wheel);m.rotation.x=i*Math.PI/4}
 sign(23,9.4,0xa96c55);box(0x9e8860,19,.58,9.5,2,.14,.56);for(let x of [18.3,19.7])box(0x76684e,x,.28,9.5,.15,.56,.4);
 // Workshop: original planned destination, not a fictional playable game.
 g=house(0,-24,7,4.3,3.5,0xbba278,0x697469);
 box(0x605e50,0,1.3,-21.79,2.2,2.6,.12);box(0xc8b38a,0,1.3,-21.70,1.8,2.25,.08);
 for(let x of [-2.5,2.5])box(0xa8946b,x,.4,-20.4,.7,.8,.7);
 sign(2.4,-19.5,0xa78a52);
 // Two smaller cottages give the village a lived-in centre without confusing the destinations.
 for(const [x,z,w,d,h] of villageCottages){
  house(x,z,w,d,h,0xc0ad8e,0x6d7167);
  for(const a of [-1,1]){box(0x877b60,x+a*1.25,.18,z+2.7,.88,.36,.78);for(let i=0;i<3;i++)mesh(sphereGeo,[0x76935b,0xcd8c68,0xe7c776][i],x+a*1.25+(i-1)*.23,.46,z+2.7,.13,.22,.13)}
 }
 // Cultivated gardens and dry-stone strips fill the otherwise empty field edges.
 for(const [x,z] of [[-8,-7],[8,-7],[-12,13],[12,12]]){
  for(let i=0;i<6;i++)box(0xb9a17c,x-1.6+i*.64,.09,z,.58,.13,1.35,scene,false);
  for(let i=0;i<12;i++)mesh(sphereGeo,i%3?0x728a53:0xc6936d,x-1.6+(i%6)*.64,.24,z+(i<6?-.35:.35),.17,.23,.17,scene,false);
 }
 // Central green and postbox, the start/finish of the in-world challenge.
 box(0xc3ba9a,0,.05,8,6,.09,5,scene,false);cyl(0xa6533e,0,.72,10,.40,1.44);cyl(0xb6694f,0,1.48,10,.5,.18);box(0x3d4135,0,1.23,10.38,.45,.14,.04);box(0xf5dfb6,0,.85,10.39,.38,.28,.04);
 for(const [x,z] of [[-7,4],[7,4],[-14,-9],[14,-9],[-17,10],[17,10],[0,-16]])lamp(x,z);
 for(const [x,z] of villageTrees)tree(x,z,1+rnd()*.45);
 // Roadside benches, garden beds and a stone village sign.
 for(let x of [-4,4]){box(0x9f8963,x,.48,10,1.7,.14,.5);for(let dx of [-.6,.6])box(0x756b54,x+dx,.23,10,.12,.46,.38)}
 for(let x of [-5,5]){box(0x9c8d70,x,.16,11,2.5,.32,1.2);for(let i=0;i<6;i++)mesh(sphereGeo,[0x76935b,0xc18a6b,0xe2c472][i%3],x-1+i*.4,.47,11,.16,.25,.16)}
}
function batchScenery(){
 scene.updateMatrixWorld(true);
 const animated=new Set([train,...sheep.map(s=>s.g)]);
 const batches=new Map();
 scene.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;
  for(let p=o;p;p=p.parent)if(animated.has(p))return;
  const key=o.geometry.uuid+':'+o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(o);
 });
 for(const items of batches.values()){
  if(items.length<3)continue;
  const first=items[0],batch=new THREE.InstancedMesh(first.geometry,first.material,items.length);
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
  items.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent()});
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.computeBoundingBox();scene.add(batch);
 }
}
function buildRouteLine(){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*128),3));
 geometry.setDrawRange(0,0);
 routeLine=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xc08545,transparent:true,opacity:.8,depthTest:true}));
 routeLine.frustumCulled=false;scene.add(routeLine);
}
function drawRoute(){
 const points=path.length?[{x:position.x,z:position.z},...path].slice(0,128):[];
 const a=routeLine.geometry.attributes.position;
 points.forEach((p,i)=>a.setXYZ(i,p.x,.11,p.z));a.needsUpdate=true;
 routeLine.geometry.setDrawRange(0,points.length);
 $('map-route').setAttribute('points',points.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' '));
}
function buildCar(){
 car=group(spawn.x,spawn.z);box(0x536d65,0,.49,0,1.12,.45,1.85,car);
 box(0xeee1bc,0,.8,-.25,1.03,.39,.83,car);box(0x8aa8a6,0,1.04,-.25,.92,.44,.72,car);
 box(0x56675a,0,1.29,-.25,1.08,.12,.91,car);box(0x3b4740,0,.38,.96,1.23,.18,.12,car);box(0x3b4740,0,.38,-.96,1.23,.18,.12,car);
 for(let x of [-.42,.42]){box(0xf4dd9e,x,.63,.94,.18,.16,.08,car);box(0xa14b39,x,.62,-.94,.18,.16,.08,car)}
 for(let x of [-.62,.62])for(let z of [-.59,.59]){const pivot=group(x,z,car);pivot.position.y=.30;const tire=mesh(cylGeo,0x343b34,0,0,0,.30,.23,.30,pivot);tire.rotation.z=Math.PI/2;const hub=mesh(cylGeo,0xb3a68a,Math.sign(x)*.13,0,0,.13,.04,.13,pivot);hub.rotation.z=Math.PI/2;carWheels.push(pivot)}
 const shadow=mesh(new THREE.CircleGeometry(.75,16),0x6a8558,0,.06,0,1,1.4,1,car,false);shadow.rotation.x=-Math.PI/2;
}
const isFree=(x,z)=>navFree(x,z,obstacles);
const routeTo=(x,z)=>planRoute({x:position.x,z:position.z},x,z,obstacles);
const entry=d=>({x:d.x,z:d.z+(d.z>0?-4.5:4.5)});
function announce(t){$('announcement').textContent=t}
function el(tag,cls,text){let n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
function setPlace(d){
 selected=d;const p=$('place');p.replaceChildren();p.append(el('div','eyebrow',d.type),el('h2','',d.name),el('p','',d.description));const actions=el('div','actions');
 if(d.id==='lab'){const link=el('button','primary','See upcoming games');link.onclick=()=>{selectMode(false);$('coming-soon').scrollIntoView({block:'start'})};actions.append(link)}else{const link=el('a','button primary',d.id==='writing'?'Read writing':'Play now');link.href=d.url;actions.append(link)}
 const travel=el('button','','Drive there');travel.onclick=()=>{const e=entry(d);path=routeTo(e.x,e.z);overview=false;announce(path.length?'Driving to '+d.place:'Could not find a route. Try driving manually.');};actions.append(travel);
 const close=el('button','','Close');close.setAttribute('aria-label','Close destination');close.onclick=()=>{selected=null;p.hidden=true};actions.append(close);p.append(actions);p.hidden=false;
}
function setLabels(){
 for(const d of destinations){const b=el('button','pin');b.append(el('small','',d.place),document.createTextNode(d.name));b.title=d.description;b.onclick=()=>setPlace(d);labelLayer.append(b);mapPins.push({d,b});const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',d.x);c.setAttribute('cy',d.z);c.setAttribute('r',2.2);c.setAttribute('fill','#76593c');$('map-destinations').append(c)}
}
function createShelf(){
 if($('play-list').children.length)return;
 for(const d of destinations.slice(0,3)){const a=el('a','shelf-item');a.href=d.url;a.append(el('small','',d.type),el('strong','',d.name),el('span','',d.description));$('play-list').append(a)}
}
function selectMode(world){
 if(world&&!ready)return;
 if(!world&&ready&&(challenge.state==='running'||challenge.state==='armed'))cancelRun();active=world;stage.hidden=!world;shelf.hidden=world;$('world-mode').setAttribute('aria-pressed',String(world));$('shelf-mode').setAttribute('aria-pressed',String(!world));keys.clear();path=[];speed=0;if(world&&ready){resize();last=performance.now()}if(!world)shelf.focus({preventScroll:true})
}
function readBest(day){try{let v=Number(localStorage.getItem('jack-world-post-'+day));return Number.isFinite(v)&&v>0?v:null}catch{return null}}
function showBest(){const best=readBest(challenge.day||ukDate());$('best').textContent=best?'Your best: '+formatTime(best):''}
function clearMail(){
 for(const m of mailMeshes){scene.remove(m.g)}mailMeshes=[];$('map-mail').replaceChildren()
}
function startRun(){
 clearMail();challenge.day=ukDate();challenge.spots=dailyMail(challenge.day);challenge.collected.clear();challenge.state='armed';challenge.start=0;challenge.finish=0;resetCar();overview=false;$('place').hidden=true;selected=null;
 for(const [i,[x,z]] of challenge.spots.entries()){
  const g=group(x,z);const envelope=box(0xf7e4b7,0,.8,0,.86,.54,.11,g);box(0xa97147,0,.8,.063,.20,.14,.02,g);const pedestal=mesh(new THREE.TorusGeometry(.7,.065,6,18),0xc69b55,0,.08,0,1,1,1,g,false);pedestal.rotation.x=-Math.PI/2;
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',x);c.setAttribute('cy',z);c.setAttribute('r',1.45);c.setAttribute('fill','#a6533e');$('map-mail').append(c);mailMeshes.push({i,g,envelope,c});
 }
 $('challenge-action').textContent='Cancel run';$('mission').textContent='Choose your route. Roads are faster than fields; the clock starts on your first move.';showBest();announce('Post run ready. Collect five letters.');
}
function cancelRun(){path=[];clearMail();challenge.state='idle';challenge.collected.clear();$('score').textContent='5 letters · daily route';$('mission').textContent='Collect the letters and bring them back to the village.';$('challenge-action').textContent='Start run';showBest()}
function updateRun(now,moving){
 if(challenge.state==='armed'&&moving){challenge.state='running';challenge.start=now;$('mission').textContent='Roads are quicker. Collect five letters, then return to the postbox.'}
 if(challenge.state!=='running')return;
 for(const m of mailMeshes){if(challenge.collected.has(m.i))continue;m.g.position.y=.14*Math.sin(now/300+m.i);m.g.rotation.y=now/950+m.i;
  if(Math.hypot(m.g.position.x-position.x,m.g.position.z-position.z)<1.55){challenge.collected.add(m.i);m.g.visible=false;m.c.remove();announce('Letter '+challenge.collected.size+' of 5 collected');if(challenge.collected.size===5)$('mission').textContent='All letters collected. Return to the red postbox.'}
 }
 let seconds=(now-challenge.start)/1000;$('score').textContent=challenge.collected.size+'/5 · '+formatTime(seconds);
 if(challenge.collected.size===5&&Math.hypot(position.x-spawn.x,position.z-10)<2.1){challenge.state='finished';challenge.finish=seconds;const best=readBest(challenge.day);if(!best||seconds<best){try{localStorage.setItem('jack-world-post-'+challenge.day,String(seconds))}catch{}}
 $('mission').textContent=!best||seconds<best?'Delivered! New personal best.':'Delivered! Try a faster route.';$('challenge-action').textContent='Run again';showBest();announce('Post run complete in '+formatTime(seconds));clearMail()}
}
function resetCar(){position.set(spawn.x,0,spawn.z);path=[];keys.clear();speed=0;heading=0;if(car){car.position.copy(position);car.rotation.y=0}}
function resize(){if(!renderer||!active)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();updateCamera(1,true)}
function updateCamera(dt,instant=false){
 const aspect=Math.max(.4,stage.clientWidth/Math.max(1,stage.clientHeight));const portrait=aspect<.9;
 const size=overview?Math.max(67,93/aspect):Math.max(26,25/aspect);
 const half=size/2;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
 const target=overview?new THREE.Vector3(0,0,0):position;
 if(instant||reduce)viewTarget.copy(target);else viewTarget.lerp(target,1-Math.exp(-dt*5));
 camera.position.copy(viewTarget).add(camOffset);camera.lookAt(viewTarget);
}
function updateLabels(){
 const w=stage.clientWidth,h=stage.clientHeight;let closest=null,dist=Infinity;
 for(const {d,b} of mapPins){temp.set(d.x,5.5,d.z).project(camera);let x=(temp.x+1)*w/2,y=(1-temp.y)*h/2;
  const visible=temp.z>=-1&&temp.z<=1&&x>30&&x<w-30&&y>65&&y<h-26;
  b.hidden=!visible;if(visible){b.style.left=x+'px';b.style.top=y+'px'}const e=entry(d),v=Math.hypot(e.x-position.x,e.z-position.z);b.classList.toggle('active',v<3.2);if(v<dist){dist=v;closest=d}
 }
 const n=dist<3.2?closest:null;if(n!==nearby){nearby=n;$('near').hidden=!n;if(n)$('near').textContent=(n.id==='lab'?'Visit ':n.id==='writing'?'Read ':'Play ')+n.name}
 $('map-player').setAttribute('cx',position.x.toFixed(2));$('map-player').setAttribute('cy',position.z.toFixed(2));
}
let last=performance.now(),simTime=0;
function move(dt){
 let dx=0,dz=0;const side=(keys.has('right')?1:0)-(keys.has('left')?1:0),forward=(keys.has('up')?1:0)-(keys.has('down')?1:0);
 if(side||forward){path=[];overview=false;dx=side*.873-forward*.487;dz=-side*.487-forward*.873}
 else if(path.length){const p=path[0];dx=p.x-position.x;dz=p.z-position.z;if(Math.hypot(dx,dz)<=.05){position.set(p.x,0,p.z);path.shift();dx=0;dz=0}}
 const moving=Math.hypot(dx,dz)>.05;
 const surface=roadAt(position.x,position.z)?9.4:6.4;
 speed=lerp(speed,moving?surface:0,1-Math.exp(-dt*(moving?9:13)));
 if(moving){const length=Math.hypot(dx,dz);dx/=length;dz/=length;const a=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(a-heading),Math.cos(a-heading));heading+=delta*Math.min(1,dt*13);
  const distance=path.length?Math.min(speed*dt,length):speed*dt;const sx=dx*distance,sz=dz*distance;if(navLineFree(position,{x:position.x+sx,z:position.z+sz},obstacles)){position.x+=sx;position.z+=sz}else if(path.length){const goal=path.at(-1);path=routeTo(goal.x,goal.z);if(path.length&&Math.hypot(path[0].x-position.x,path[0].z-position.z)<=.05)path.shift()}else{if(navLineFree(position,{x:position.x+sx,z:position.z},obstacles))position.x+=sx;if(navLineFree(position,{x:position.x,z:position.z+sz},obstacles))position.z+=sz}
 }
 return moving;
}
function step(now){
 const dt=clamp((now-last)/1000,0,.25);last=now;if(!active||!ready)return;simTime+=dt;
 // Separate simulation from rendering; swept collision and bounded substeps avoid
 // tunnelling, and a slow GPU no longer slows driving to a crawl.
 const count=Math.max(1,Math.ceil(dt/.025));let moving=false;
 for(let i=0;i<count;i++)moving=move(dt/count)||moving;
 car.position.copy(position);car.rotation.y=heading;for(const w of carWheels)w.rotation.x+=speed*dt/.3;
 if(!reduce){train.position.x=((simTime*2.1+10)%64)-32;for(const s of sheep){s.g.position.x=s.x+Math.sin(simTime*.27+s.phase)*.42;s.g.position.z=s.z+Math.cos(simTime*.18+s.phase)*.28;s.g.rotation.y=Math.sin(simTime*.22+s.phase)*.7}}
 updateRun(now,moving);updateCamera(dt);camera.updateMatrixWorld();updateLabels();drawRoute();renderer.render(scene,camera)
}
const keymap={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
function installChallengeDismiss(){
 const panel=$('challenge');
 const wrapper=el('div','challenge-wrapper');
 wrapper.style.marginLeft='auto';
 wrapper.style.display='flex';
 wrapper.style.flexDirection='column';
 wrapper.style.alignItems='flex-end';
 panel.before(wrapper);wrapper.append(panel);
 const close=el('button','close','×');close.type='button';close.setAttribute('aria-label','Close village post run');close.title='Cancel and close post run';
 Object.assign(close.style,{float:'right',width:'44px',minHeight:'44px',padding:'0',fontSize:'22px',margin:'-4px -4px 4px 6px'});
 panel.prepend(close);
 const reopen=el('button','','Post run');reopen.type='button';reopen.hidden=true;reopen.setAttribute('aria-controls','challenge');reopen.setAttribute('aria-expanded','false');wrapper.append(reopen);
 function dismiss(){
  if(challenge.state==='armed'||challenge.state==='running')cancelRun();
  panel.hidden=true;reopen.hidden=false;reopen.focus({preventScroll:true});
  announce('Post run closed. Explore freely.');
 }
 close.addEventListener('click',dismiss);
 reopen.addEventListener('click',()=>{reopen.hidden=true;panel.hidden=false;$('challenge-action').focus({preventScroll:true})});
 close.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}});
}
function installControls(){
 installChallengeDismiss();
 addEventListener('keydown',e=>{if(!active||!ready||e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA'].includes(e.target.tagName))return;const k=keymap[e.key];if(k){e.preventDefault();keys.add(k)}else if(e.key.toLowerCase()==='e'&&nearby){e.preventDefault();setPlace(nearby)}else if(e.key==='Escape'){keys.clear();path=[];selected=null;$('place').hidden=true}});
 addEventListener('keyup',e=>{const k=keymap[e.key];if(k)keys.delete(k)});addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{keys.clear();last=performance.now();if(document.hidden&&challenge.state==='running'){cancelRun();announce('Run cancelled while the page was hidden.')}});
 for(const b of document.querySelectorAll('[data-dir]')){const dir=b.dataset.dir;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(dir)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(dir));b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keys.add(dir)}});b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keys.delete(dir)}})}
 let down=null;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(down.x-e.clientX,down.y-e.clientY)>12)return;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);if(ray.ray.intersectPlane(ground,temp)){path=routeTo(temp.x,temp.z);overview=false}down=null});
 const map=$('map');map.addEventListener('click',e=>{if(!ready||!active)return;let x,z;if(e.target.tagName.toLowerCase()==='circle'&&e.target.id!=='map-player'){x=Number(e.target.getAttribute('cx'));z=Number(e.target.getAttribute('cy'))}else{const p=map.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const matrix=map.getScreenCTM();if(!matrix)return;const q=p.matrixTransform(matrix.inverse());x=q.x;z=q.y}if(!Number.isFinite(x)||!Number.isFinite(z))return;path=routeTo(x,z);overview=false;announce(path.length?'Route set':'No route available')});
 $('zoom').onclick=()=>{overview=!overview;announce(overview?'Overview':'Follow view')};$('home').onclick=()=>{if(challenge.state==='running'||challenge.state==='armed')cancelRun();resetCar();overview=true;announce('Returned to village')};
 $('near').onclick=()=>{if(nearby)setPlace(nearby)};$('challenge-action').onclick=()=>{if(challenge.state==='running'||challenge.state==='armed')cancelRun();else startRun()};
 $('start-explore').onclick=()=>{$('place').hidden=true;overview=false;announce('Use the driving controls or tap the ground.')};
 new ResizeObserver(resize).observe(stage)
}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xd9e4d1);scene.fog=new THREE.Fog(0xd9e4d1,105,185);
 renderer=new THREE.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 renderer.shadowMap.enabled=!coarse;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 camera=new THREE.OrthographicCamera(-40,40,40,-40,.1,220);
 scene.add(new THREE.HemisphereLight(0xfff6df,0x70805e,1.8));
 const sun=new THREE.DirectionalLight(0xffead0,2.45);sun.position.set(-29,48,21);sun.castShadow=!coarse;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-44,right:44,top:39,bottom:-39,near:1,far:100});sun.shadow.normalBias=.035;scene.add(sun);
 buildTerrain();buildVillage();batchScenery();buildCar();buildRouteLine();setLabels();installControls();ready=true;resize();showBest();$('loading').hidden=true;events.on('tick',step);renderer.setAnimationLoop(now=>events.trigger('tick',[now]));
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;selectMode(false);announce('Graphics unavailable. All games remain available in the list.');$('world-mode').disabled=true});
}
createShelf();shelf.hidden=true;
$('world-mode').onclick=()=>selectMode(true);$('shelf-mode').onclick=()=>selectMode(false);$('skip').onclick=e=>{e.preventDefault();selectMode(false)};
try{init()}catch(e){console.error('World failed to initialise',e);ready=false;selectMode(false);$('world-mode').disabled=true;const note=el('p','notice','The 3D village is unavailable on this device. You can still play every game below.');shelf.prepend(note)}
