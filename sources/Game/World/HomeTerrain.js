import * as THREE from 'three/webgpu'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import { color, texture, uv, uniform } from 'three/tsl'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { makeRaster, makeGroundRaster, makePositions, terrainHeight, roadDistance } from './HomeTerrainData.js'
import { fixedBoxes, homePoints, crateSpawns, lanternSpawns, futureLandmarks } from './HomeLayout.js'
import { woodlandAnchors } from './HomeGardenPlan.js'
import { homeNightStrength } from './HomeLighting.js'
import { makeCottageWindowMask } from './HomeCottageWindows.js'
import { installGardenDetails } from './HomeGardenDetails.js'

export function installHomeTerrain(game){
 const texture=new THREE.DataTexture(makeRaster(),512,512,THREE.RGBAFormat,THREE.UnsignedByteType)
 texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter
 texture.generateMipmaps=false;texture.needsUpdate=true
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.BufferAttribute(makePositions(),3))
 // The original Floor consumes only the regular height-grid positions.
 game.resources.terrainModel={scene:{children:[{geometry}]}}
 game.resources.terrainTexture=texture
 const groundMask=new THREE.DataTexture(makeGroundRaster(),512,512,THREE.RGBAFormat,THREE.UnsignedByteType)
 groundMask.colorSpace=THREE.NoColorSpace;groundMask.flipY=false;groundMask.minFilter=THREE.LinearFilter;groundMask.magFilter=THREE.LinearFilter;groundMask.generateMipmaps=false;groundMask.needsUpdate=true
 game.resources.homeGroundMask=groundMask
 // Pack the three reviewed grayscale maps in RGB once, at startup. One GPU
 // sample replaces three per fragment; originals remain separately archived.
 const n=512,canvas=document.createElement('canvas');canvas.width=n;canvas.height=n
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const detail=new Uint8Array(n*n*4);detail.fill(255)
 for(const [channel,key] of ['homeGravel','homeTrack','homePaving'].entries()){
  ctx.clearRect(0,0,n,n);ctx.drawImage(game.resources[key].image,0,0,n,n)
  const pixels=ctx.getImageData(0,0,n,n).data
  for(let i=0;i<n*n;i++)detail[i*4+channel]=pixels[i*4]
 }
 const packed=new THREE.DataTexture(detail,n,n,THREE.RGBAFormat,THREE.UnsignedByteType)
 packed.colorSpace=THREE.NoColorSpace;packed.flipY=true
 packed.wrapS=THREE.RepeatWrapping;packed.wrapT=THREE.RepeatWrapping
 packed.minFilter=THREE.LinearMipmapLinearFilter;packed.magFilter=THREE.LinearFilter;packed.generateMipmaps=true;packed.needsUpdate=true
 game.resources.homeGroundDetail=packed
 document.documentElement.dataset.jackTerrain='original-home'
}

export function treeReferences(kind){
 const points=[...woodlandAnchors,
 [-18,-14],[-18,11],[-14,15],[17,12],[17,-13],[-7,-15],[1,-17],[18,1],
 [-25,-22],[-29,-18],[-29,-9],[-29,24],[-18,27],[-10,30],[12,27],[24,20],
 [26,8],[29,-14],[26,-25],[18,-25],[-36,-35],[-40,-28],[-40,30],[-28,36],
 [35,31],[37,23],[43,-29],[29,-40],[8,-39],[-9,-31],[-44,1],[-50,-9],
 [47,10],[49,22],[10,46],[-13,46],[-24,-48],[36,-48],[-44,43],[49,42]
 ];
 // Deterministic woodland clusters, outside the built terrace and road margins.
 for(let i=0;i<54;i++){
  const angle=i*2.3999632297,radius=29+((i*17)%35)
  const x=Math.round(Math.cos(angle)*radius*10)/10,z=Math.round(Math.sin(angle)*radius*10)/10
  if(Math.abs(x)<23&&Math.abs(z)<21)continue
  if(points.some(([a,b])=>Math.hypot(x-a,z-b)<3.5))continue
  if(terrainHeight(x,z)<-.08||roadDistance(x,z)<2.7)continue
  points.push([x,z])
 }
 return points.filter(([x,z],i)=>i%3===kind&&roadDistance(x,z)>2.3&&terrainHeight(x,z)>-.08&&!futureLandmarks.some(p=>Math.abs(p.x-x)<p.w/2+2&&Math.abs(p.z-z)<p.d/2+2)&&!fixedBoxes.some(([,cx,cz,,w,,d])=>Math.abs(cx-x)<w/2+1.4&&Math.abs(cz-z)<d/2+1.4)).map(([x,z],i)=>{
  const o=new THREE.Object3D();o.position.set(x,terrainHeight(x,z),z);o.rotation.y=(i*2.399+kind);o.updateMatrix();o.updateMatrixWorld(true);return o
 })
}
export class HomeTerrainWorld{
 constructor(game){
  this.game=game;this.isIn=false;this.points={}
  this.nightGlow=uniform(homeNightStrength(game.dayCycles.progress))
  this.nightMaterials=0
  const model=game.resources.homeArchitecture.scene.clone(true)
  model.name='Home architecture'
  const mats=new Map()
  const convert=m=>{
   if(!mats.has(m)){
    const name=m.name.toLowerCase()
    // The original slate palette produced a checkerboard roof at gameplay distance.
    const slate=name.startsWith('slate')
    const c=slate?color(name.includes('light')?'#535d60':name.includes('dark')?'#454e51':'#4d575a'):color(m.color)
    const lit=name.startsWith('studiowindow')||name.startsWith('studiolamp')||name.startsWith('studioscreen')
    const emission=lit?{emissionColorNode:color(name.startsWith('studioscreen')?'#a0dfc7':'#ffd49a'),emissionStrengthNode:this.nightGlow.mul(.92)}:{}
    if(lit)this.nightMaterials++
    mats.set(m,new MeshDefaultMaterial({colorNode:c,hasWater:true,...emission}))
   }
   return mats.get(m)
  }
  model.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material)})
  this.architecture=game.objects.add({model,updateMaterials:false,castShadow:true,receiveShadow:true},
   {type:'fixed',position:new THREE.Vector3(),friction:.65,restitution:.1,
    colliders:fixedBoxes.map(([,x,z,y,w,h,d])=>({shape:'cuboid',parameters:[w/2,h/2,d/2],position:{x,y,z},category:'object'}))})
  this.crates=crateSpawns.map(([x,z,y])=>this.makeCrate(x,z,y))
  this.installDetails(convert)
  this.installLicensedHome()
  this.installHomeLights()
  this.gardenDetails=installGardenDetails(game)
  document.documentElement.dataset.jackGarden='ready'
  for(const p of homePoints)this.points[p.id]=this.point(p.x,p.z,p.label,()=>game.modals.open(p.modal))
  document.documentElement.dataset.jackHomeArchitecture='ready'
 }
 // Fit reviewed, textured models to the established Home coordinates.
 // The source GLBs remain untouched in the review artifacts.
 installLicensedHome(){
  const g=this.game
  const adapt=(resource,name,center,width,height,depth,rotation=0)=>{
   const scene=g.resources[resource].scene.clone(true),root=new THREE.Group()
   root.name=name
   const materials=new Map()
   scene.traverse(o=>{if(o.isMesh){
    const mat=m=>{
     if(!materials.has(m)){
      const base=m.map?texture(m.map,uv()).rgb.mul(color(m.color)):color(m.color)
      let emission={}
      if(resource==='homeCottage'&&m.map){
       // The windows are painted into a shared albedo atlas. Generate a tiny
       // local mask for the five reviewed UV islands instead of overlaying fake
       // rectangles or illuminating the entire cottage texture.
       const image=m.map.image,canvas=document.createElement('canvas')
       canvas.width=image.width;canvas.height=image.height
       const ctx=canvas.getContext('2d',{willReadFrequently:true})
       ctx.drawImage(image,0,0)
       const result=makeCottageWindowMask(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
       const mask=new THREE.DataTexture(result.data,canvas.width,canvas.height,THREE.RGBAFormat,THREE.UnsignedByteType)
       mask.colorSpace=THREE.NoColorSpace;mask.flipY=m.map.flipY
       mask.minFilter=THREE.LinearMipmapLinearFilter;mask.magFilter=THREE.LinearFilter;mask.generateMipmaps=true;mask.needsUpdate=true
       emission={emissionColorNode:color('#ffd59c'),emissionStrengthNode:texture(mask,uv()).r.mul(this.nightGlow).mul(.88)}
       this.cottagePanePixels=result.count;this.nightMaterials++
      }
      materials.set(m,new MeshDefaultMaterial({colorNode:base,hasWater:false,side:m.side,...emission}))
     }
     return materials.get(m)
    }
    o.material=Array.isArray(o.material)?o.material.map(mat):mat(o.material)
    o.castShadow=true;o.receiveShadow=true
   }})
   scene.rotation.y+=rotation
   root.add(scene);root.updateMatrixWorld(true)
   const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),mid=bounds.getCenter(new THREE.Vector3())
   if(Math.min(size.x,size.y,size.z)<=0)throw Error('Invalid model bounds '+name)
   // Uniform fit: preserve the reviewed proportions, keep within collider envelope.
   const scale=Math.min(width/size.x,height/size.y,depth/size.z)
   scene.position.add(new THREE.Vector3(-mid.x,-bounds.min.y,-mid.z))
   root.scale.setScalar(scale);root.position.set(center[0],terrainHeight(...center),center[1]);g.scene.add(root)
   root.updateMatrixWorld(true)
   return root
  }
  this.cottage=adapt('homeCottage','Mint stone cottage',[-10,-6],6.4,6.5,4.9)
  this.workbench=adapt('homeWorkbench','Mint tool bench',[-11.05,4],.94,1.8,2.35,Math.PI/2)
  this.workbench.position.y+=.23
  this.wateringCan=adapt('homeWateringCan','Poly Haven watering can',[-7.85,-1.1],.55,.55,.55,.6)
  document.documentElement.dataset.jackLicensedHome='ready'
 }
 installDetails(convert){
  const g=this.game,library=g.resources.homeDetails.scene
  const modelFor=name=>{
   const source=library.getObjectByName(name)
   if(!source)throw Error('Missing Home detail '+name)
   const model=source.clone(true)
   model.traverse(o=>{if(o.isMesh){const material=m=>{if(name==='Lantern'&&m.name.toLowerCase().startsWith('ochre')){this.nightMaterials++;return new MeshDefaultMaterial({colorNode:color(m.color),hasWater:false,emissionColorNode:color('#ffcc83'),emissionStrengthNode:this.nightGlow.mul(.95)})}return convert(m)};o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);o.castShadow=true;o.receiveShadow=true}})
   return model
  }
  this.landmarks=futureLandmarks.map(p=>{
   const model=modelFor(p.name)
   const colliders=p.name==='Industry'?
    [{shape:'cuboid',parameters:[3.9,2.2,2.65],position:{x:0,y:2.2,z:0},category:'object'},{shape:'cuboid',parameters:[.48,3.2,.48],position:{x:4.6,y:3.2,z:-1},category:'object'}]:
    [{shape:'cylinder',parameters:[3.1,3.6],position:{x:0,y:3.1,z:0},category:'object'},{shape:'cuboid',parameters:[.46,2.8,.46],position:{x:4.4,y:2.8,z:0},category:'object'}]
   return g.objects.add({model,updateMaterials:false},{type:'fixed',position:new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z),friction:.6,colliders})
  })
  this.lanterns=lanternSpawns.map(([x,z])=>g.objects.add({model:modelFor('Lantern'),updateMaterials:false},{type:'fixed',position:new THREE.Vector3(x,terrainHeight(x,z),z),colliders:[{shape:'cuboid',parameters:[.22,.9,.22],position:{x:0,y:.9,z:0},category:'object'}]}))
  const portrait=new THREE.Group();portrait.name='Pixel Jack plaque'
  const frame=new THREE.Mesh(new THREE.BoxGeometry(1.16,1.27,.075),new MeshDefaultMaterial({colorNode:color('#355b47')}));
  const sprite=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.085),this.spriteMaterial(g.resources.homeJackIdle))
  sprite.position.z=.046;portrait.add(frame,sprite);portrait.position.set(-10.78,1.6,6.12);g.scene.add(portrait)
  this.portrait=portrait;this.sprite=sprite;this.spriteIdle=sprite.material;this.spriteWave=this.spriteMaterial(g.resources.homeJackWave)
  // Preserve the approved imported geometry and painted albedo. The original
  // engine shader supplies the same shadows, fog and reveal as the rest of Home.
  this.dog=new THREE.Group();this.dog.name='Mignon — Mint CC0'
  const dogAsset=cloneSkeleton(g.resources.homeMignon.scene)
  const dogMats=new Map()
  let texturedMeshes=0
  dogAsset.traverse(o=>{
   if(!o.isMesh)return
   const material=m=>{
    if(!m.map)throw Error('Approved Mignon missing base colour texture')
    if(!dogMats.has(m)){
     const base=texture(m.map,uv()).rgb.mul(color(m.color))
     dogMats.set(m,new MeshDefaultMaterial({colorNode:base,hasWater:false,side:m.side}))
    }
    return dogMats.get(m)
   }
   o.material=Array.isArray(o.material)?o.material.map(material):material(o.material)
   o.castShadow=true;o.receiveShadow=true;texturedMeshes++
  })
  if(!texturedMeshes)throw Error('Approved Mignon has no meshes')
  // Three-joint idle rig reviewed separately on the original, unchanged mesh.
  // No walking or sliding: the paws and body remain planted.
  dogAsset.scale.setScalar(1.35);this.dog.add(dogAsset)
  this.dog.position.set(-6.85,terrainHeight(-6.85,-.2),-.2)
  this.dog.rotation.y=.38;g.scene.add(this.dog)
  this.dog.userData.source='mint-cc0';this.dog.userData.texturedMeshes=texturedMeshes
  const clip=g.resources.homeMignon.animations.find(a=>a.name==='Mignon idle')
  if(!clip||!dogAsset.getObjectByName('Head')||!dogAsset.getObjectByName('Tail'))throw Error('Approved Mignon idle rig missing')
  this.dogMixer=new THREE.AnimationMixer(dogAsset);this.dogAction=this.dogMixer.clipAction(clip);this.dogAction.play()
  this.dog.userData.rigged=true
  document.documentElement.dataset.jackMignonRig='ready'
  document.documentElement.dataset.jackMignon='mint-cc0'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let hello=0,wasNear=false
  g.ticker.events.on('tick',()=>{
   if(g.reveal.step<2)return
   if(reduced.matches){this.sprite.material=this.spriteIdle;if(this.dogMixer.time!==0)this.dogMixer.setTime(0);return}
   const dogNear=Math.hypot(g.player.position.x-this.dog.position.x,g.player.position.z-this.dog.position.z)<18
   if(dogNear)this.dogMixer.update(g.ticker.deltaScaled)
   const near=Math.hypot(g.player.position.x+10.78,g.player.position.z-6.12)<7
   if(near&&!wasNear)hello=1
   wasNear=near;hello=Math.max(0,hello-g.ticker.delta)
   this.sprite.material=hello>0?this.spriteWave:this.spriteIdle
  },9)
  document.documentElement.dataset.jackHomeDetails='ready'
 }
 installHomeLights(){
  const g=this.game
  const material=new MeshDefaultMaterial({
   colorNode:color('#e9b770'),emissionColorNode:color('#e9b770'),emissionStrengthNode:uniform(1),
   alphaNode:uv().sub(.5).length().mul(2).oneMinus().max(0).pow(2).mul(this.nightGlow).mul(.28),
   transparent:true,depthWrite:false,alphaTest:.002,hasWater:false,hasCoreShadows:false,hasDropShadows:false,hasLightBounce:false
  })
  this.lightPools=[]
  for(const [x,z,y,r] of [...lanternSpawns.map(([x,z])=>[x,z,terrainHeight(x,z)+.042,1.8]),[-9.55,4,.249,1.65],[-11.1,-3.45,.043,1.35],[-8.65,-3.45,.043,1.35]]){
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),material)
   mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.renderOrder=2;g.scene.add(mesh);this.lightPools.push(mesh)
  }
  g.ticker.events.on('tick',()=>{this.nightGlow.value=homeNightStrength(g.dayCycles.progress);for(const mesh of this.lightPools)mesh.visible=this.nightGlow.value>.01},9)
  document.documentElement.dataset.jackStudio='ready'
 }
 spriteMaterial(map){
  const node=texture(map,uv())
  return new MeshDefaultMaterial({colorNode:node.rgb,alphaNode:node.a,alphaTest:.45,hasWater:false,hasCoreShadows:false})
 }
 makeCrate(x,z,y){
  const model=new THREE.Group()
  const wood=new MeshDefaultMaterial({colorNode:color('#b58d60')})
  const trim=new MeshDefaultMaterial({colorNode:color('#77563e')})
  const box=(w,h,d,px,py,pz,material)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(px,py,pz);model.add(m)}
  box(.60,.60,.60,0,0,0,wood)
  for(const side of [-1,1])for(const a of [-.24,.24]){
   box(.07,.60,.025,a,0,side*.31,trim)
   box(.025,.60,.07,side*.31,0,a,trim)
  }
  for(const side of [-1,1])box(.62,.065,.62,0,side*.27,0,trim)
  return this.game.objects.add({model,updateMaterials:false},{type:'dynamic',position:new THREE.Vector3(x,y,z),mass:.6,friction:.55,restitution:.12,sleeping:true,colliders:[{shape:'cuboid',parameters:[.32,.31,.32],category:'object'}]})
 }
 point(x,z,name,action){
  const g=this.game
  return g.interactivePoints.create(new THREE.Vector3(x,terrainHeight(x,z)+1.1,z),name,InteractivePoints.ALIGN_RIGHT,InteractivePoints.STATE_CONCEALED,
   ()=>{g.inputs.interactiveButtons.clearItems();action()},
   ()=>g.inputs.interactiveButtons.addItems(['interact']),
   ()=>g.inputs.interactiveButtons.removeItems(['interact']),
   ()=>g.inputs.interactiveButtons.removeItems(['interact']))
 }
}
export function homeMapUrl(){
 const n=384,canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(n,n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n*192-96,z=(j+.5)/n*192-96,h=terrainHeight(x,z),d=roadDistance(x,z)
  const rgb=h<-.3?[78,130,144]:d<0?[216,190,141]:fixedBoxes.some(([,cx,cz,,w,,depth])=>Math.abs(x-cx)<w/2&&Math.abs(z-cz)<depth/2)?[119,100,76]:[Math.round(132-h*9),Math.round(157-h*7),Math.round(97-h*4)]
  image.data.set([...rgb,255],(j*n+i)*4)
 }
 ctx.putImageData(image,0,0)
 return canvas.toDataURL('image/png')
}
