import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { makeRaster, makePositions, terrainHeight, roadDistance } from './HomeTerrainData.js'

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
 return points.filter(([x,z],i)=>i%3===kind&&roadDistance(x,z)>2.3).map(([x,z],i)=>{
  const o=new THREE.Object3D();o.position.set(x,terrainHeight(x,z),z);o.rotation.y=(i*2.399+kind);o.updateMatrix();o.updateMatrixWorld(true);return o
 })
}
export class HomeTerrainWorld{
 constructor(game){
  this.game=game;this.isIn=false
  const model=game.resources.jackLandmark.scene.clone(true)
  model.scale.setScalar(1.08)
  const mats=new Map()
  model.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!mats.has(m))mats.set(m,new MeshDefaultMaterial({colorNode:color(m.color),hasWater:true}));o.material=mats.get(m)})
  game.objects.add({model,updateMaterials:false},{type:'fixed',position:new THREE.Vector3(5,terrainHeight(5,3),3),friction:.65,restitution:.1,colliders:[{shape:'cuboid',parameters:[2.592,1.1124,.5724],position:{x:0,y:1.1124,z:0},category:'object'}]})
  this.point(3,6,'Games & writing',()=>{window.location.assign('https://jackh.fun/')})
  this.point(8,-1,'Map',()=>game.modals.open('map'))
 }
 point(x,z,name,action){
  const g=this.game
  g.interactivePoints.create(new THREE.Vector3(x,terrainHeight(x,z)+1.1,z),name,InteractivePoints.ALIGN_RIGHT,InteractivePoints.STATE_CONCEALED,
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
  const rgb=h<-.3?[78,130,144]:d<0?[216,190,141]:[Math.round(132-h*9),Math.round(157-h*7),Math.round(97-h*4)]
  image.data.set([...rgb,255],(j*n+i)*4)
 }
 ctx.putImageData(image,0,0)
 return canvas.toDataURL('image/png')
}
