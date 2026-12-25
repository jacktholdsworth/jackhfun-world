import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { makeRaster, makePositions, terrainHeight, roadDistance } from './HomeTerrainData.js'
import { fixedBoxes, homePoints, crateSpawns } from './HomeLayout.js'

export function installHomeTerrain(game){
 const texture=new THREE.DataTexture(makeRaster(),512,512,THREE.RGBAFormat,THREE.UnsignedByteType)
 texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter
 texture.generateMipmaps=false;texture.needsUpdate=true
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.BufferAttribute(makePositions(),3))
 // The original Floor consumes only the regular height-grid positions.
 game.resources.terrainModel={scene:{children:[{geometry}]}}
 game.resources.terrainTexture=texture
 document.documentElement.dataset.jackTerrain='original-home'
}

export function treeReferences(kind){
 const points=[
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
 return points.filter(([x,z],i)=>i%3===kind&&roadDistance(x,z)>2.3&&terrainHeight(x,z)>-.08&&!fixedBoxes.some(([,cx,cz,,w,,d])=>Math.abs(cx-x)<w/2+1.4&&Math.abs(cz-z)<d/2+1.4)).map(([x,z],i)=>{
  const o=new THREE.Object3D();o.position.set(x,terrainHeight(x,z),z);o.rotation.y=(i*2.399+kind);o.updateMatrix();o.updateMatrixWorld(true);return o
 })
}
export class HomeTerrainWorld{
 constructor(game){
  this.game=game;this.isIn=false;this.points={}
  const model=game.resources.homeArchitecture.scene.clone(true)
  model.name='Home architecture'
  const mats=new Map()
  const convert=m=>{if(!mats.has(m))mats.set(m,new MeshDefaultMaterial({colorNode:color(m.color),hasWater:true}));return mats.get(m)}
  model.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material)})
  this.architecture=game.objects.add({model,updateMaterials:false,castShadow:true,receiveShadow:true},
   {type:'fixed',position:new THREE.Vector3(),friction:.65,restitution:.1,
    colliders:fixedBoxes.map(([,x,z,y,w,h,d])=>({shape:'cuboid',parameters:[w/2,h/2,d/2],position:{x,y,z},category:'object'}))})
  this.crates=crateSpawns.map(([x,z,y])=>this.makeCrate(x,z,y))
  for(const p of homePoints)this.points[p.id]=this.point(p.x,p.z,p.label,()=>game.modals.open(p.modal))
  document.documentElement.dataset.jackHomeArchitecture='ready'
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
