import * as THREE from 'three/webgpu'
import {color} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshDefaultMaterial} from '../Materials/MeshDefaultMaterial.js'
import {terrainHeight} from './HomeTerrainData.js'

// Quiet secondary details, not hero assets. Low stones and grass-like reeds
// are batched per material; the original native foliage remains the hero.
export function installWoodlandDetails(game,plan){
 // Separate shoreline meshes from nearby woodland: the renderer can cull the distant batches.
 const batches=[[],[],[],[],[],[]],palette=['#827e70','#a39a86','#596e42','#8e9b58','#827e70','#a39a86']
 const group=new THREE.Group();group.name='Woodland and shoreline detail'
 for(const [i,p] of plan.stones.entries()){
  const geo=new THREE.DodecahedronGeometry(1,0)
  const a=geo.attributes.position
  for(let j=0;j<a.count;j++){
   const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
   const variation=1+.12*Math.sin(x*5.7+y*7.1+z*3.3+i)
   a.setXYZ(j,x*variation,y*variation,z*variation)
  }
  geo.computeVertexNormals()
  geo.scale(p.w*.5,p.h*.54,p.d*.5);geo.rotateY(p.angle)
  geo.translate(p.x,terrainHeight(p.x,p.z)+p.h*.29,p.z)
  batches[(p.shore?4:0)+i%2].push(geo)
 }
 for(const [i,p] of plan.reeds.entries()){
  // A five-blade fan of tapered folded leaves, following the shore profile.
  const y=terrainHeight(p.x,p.z)
  for(let k=0;k<5;k++){
   const a=p.angle+k*2.399,r=.09+.02*k,h=p.size*(.7+.12*k),w=.055
   const dx=Math.cos(a),dz=Math.sin(a),tx=-dz*w,tz=dx*w
   const verts=[p.x+tx,y,p.z+tz,p.x-tx,y,p.z-tz,p.x+dx*r*.45,y+h*.46,p.z+dz*r*.45,
    p.x+dx*r+tx*.5,y+h*.82,p.z+dz*r+tz*.5,p.x+dx*r-tx*.5,y+h*.82,p.z+dz*r-tz*.5,p.x+dx*r*1.9,y+h,p.z+dz*r*1.9]
   const geo=new THREE.BufferGeometry()
   // Expand indexed vertices for compatibility with the stone batches.
   geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,5,2,5,3])
   const expanded=geo.toNonIndexed();geo.dispose();expanded.computeVertexNormals()
   batches[2+(i+k)%2].push(expanded)
  }
 }
 for(let i=0;i<batches.length;i++){
  if(!batches[i].length)continue
  const geo=mergeGeometries(batches[i],false)
  for(const g of batches[i])g.dispose()
  const material=new MeshDefaultMaterial({colorNode:color(palette[i]),hasWater:true,side:i===2||i===3?THREE.DoubleSide:THREE.FrontSide})
  geo.computeBoundingSphere()
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;mesh.castShadow=i<2
  group.add(mesh)
 }
 game.scene.add(group)
 document.documentElement.dataset.jackWoodland='ready'
 return group
}
