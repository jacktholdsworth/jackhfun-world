import * as THREE from 'three/webgpu'
import {color,texture,uv,attribute} from 'three/tsl'
import {MeshDefaultMaterial} from '../Materials/MeshDefaultMaterial.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Reuse existing positions and trunk colliders. The source asset has already
// been separated into individual trees with a ground-level pivot.
export function installHomePines(game,references){
 const scene=game.resources.homePines.scene
 scene.updateMatrixWorld(true)
 const variants=scene.children.filter(o=>o.name.startsWith('PineVariant_'))
 if(variants.length<2)throw Error('Pine collection has fewer than two variants')
 const groups=variants.map(()=>[])
 for(const [i,r] of references.entries()){
  const v=i%variants.length
  const height=3.5+((i*17)%29)/10
  r.scale.setScalar(height);r.updateMatrix()
  groups[v].push(r)
  game.objects.add(null,{type:'fixed',position:r.position.clone().add(new THREE.Vector3(0,2.5,0)),rotation:r.quaternion,friction:.7,sleeping:true,colliders:[{shape:'cylinder',parameters:[2.5,.15],category:'object'}],onCollision:(force,position)=>game.audio.groups.get('hitDefault').playRandomNext(force,position)})
 }
 const result=new THREE.Group();result.name='Quaternius pine woodland'
 let batches=0
 for(const [i,variant] of variants.entries()){
  if(!groups[i].length)continue
  const parts=new Map()
  variant.traverse(o=>{
   if(!o.isMesh)return
   const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld)
   const materials=Array.isArray(o.material)?o.material:[o.material]
   const ranges=Array.isArray(o.material)?geometry.groups:[{start:0,count:geometry.index?.count??geometry.attributes.position.count,materialIndex:0}]
   const expanded=geometry.index?geometry.toNonIndexed():geometry
   for(const range of ranges){
    const material=materials[range.materialIndex],g=new THREE.BufferGeometry()
    for(const [name,a] of Object.entries(expanded.attributes)){
     if(!['position','normal','uv','color'].includes(name))continue
     const values=new Float32Array(range.count*a.itemSize)
     for(let j=0;j<range.count;j++)for(let k=0;k<a.itemSize;k++)values[j*a.itemSize+k]=a.getComponent(range.start+j,k)
     g.setAttribute(name,new THREE.BufferAttribute(values,a.itemSize))
    }
    if(!g.attributes.normal)g.computeVertexNormals()
    const key=material.uuid+':'+Object.keys(g.attributes).sort().join(',')
    if(!parts.has(key))parts.set(key,{material,geos:[]})
    parts.get(key).geos.push(g)
   }
   if(expanded!==geometry)expanded.dispose();geometry.dispose()
  })
  for(const {material,geos} of parts.values()){
   const geo=mergeGeometries(geos,false);if(!geo)throw Error('Pine geometry merge failed')
   for(const g of geos)g.dispose()
   const c=material.color.clone()
   if(c.g>c.r*1.12&&c.g>c.b*1.12)c.lerp(new THREE.Color('#4e7049'),.23)
   let base=color(c)
   if(material.map)base=base.mul(texture(material.map,uv()).rgb)
   if(geo.attributes.color)base=base.mul(attribute('color','vec3'))
   const mat=new MeshDefaultMaterial({colorNode:base,side:material.side,hasWater:true,alphaNode:material.map&&material.alphaTest>0?texture(material.map,uv()).a:undefined,alphaTest:material.alphaTest||.1})
   const mesh=new THREE.InstancedMesh(geo,mat,groups[i].length)
   groups[i].forEach((r,j)=>mesh.setMatrixAt(j,r.matrix))
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true
   result.add(mesh);batches++
  }
 }
 game.scene.add(result)
 document.documentElement.dataset.jackPines='ready'
 return {group:result,variants:variants.length,trees:references.length,batches}
}
