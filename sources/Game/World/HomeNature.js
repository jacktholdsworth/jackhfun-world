import * as THREE from 'three/webgpu'
import {color,texture,uv,attribute} from 'three/tsl'
import {MeshDefaultMaterial} from '../Materials/MeshDefaultMaterial.js'
import {makeTreePlan,gardenFlower,woodlandPlant} from './HomeNatureComposition.js'
import {fixedBoxes,futureLandmarks,homePoints} from './HomeLayout.js'
import {coastStrength} from './HomeWoodlandPlan.js'
import {terrainHeight,roadDistance} from './HomeTerrainData.js'

// Original Standard models, arranged using Home's existing validated placements.
// Preserve the terrain, road clearances and physical tree trunks.
export function installHomeNature(game,garden,landscape){
 const scene=game.resources.homeNature.scene;scene.updateMatrixWorld(true)
 const assets=new Map(scene.children.map(o=>[o.name,o]))
 const placements=new Map()
 const add=(name,x,z,height,angle=0,mode='height')=>{
  if(!assets.has(name))throw Error('Missing Quaternius variant '+name)
  if(!placements.has(name))placements.set(name,[])
  placements.get(name).push({x,z,y:terrainHeight(x,z),height,angle,mode})
 }
 const trees=makeTreePlan({height:terrainHeight,road:roadDistance,coast:coastStrength,boxes:fixedBoxes,landmarks:futureLandmarks,points:homePoints})
 let pines=0
 for(const p of trees){
  if(p.name.startsWith('Pine_'))pines++
  const bounds=new THREE.Box3().setFromObject(assets.get(p.name))
  const height=bounds.max.y-bounds.min.y
  const radius=Math.hypot(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x)),Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z)))*p.height/height
  if(radius>p.radius+.01)throw Error('Nature canopy envelope changed '+p.name)
  add(p.name,p.x,p.z,p.height,p.angle)
  game.objects.add(null,{type:'fixed',position:new THREE.Vector3(p.x,terrainHeight(p.x,p.z)+2.5,p.z),rotation:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.angle),friction:.7,sleeping:true,colliders:[{shape:'cylinder',parameters:[2.5,.15],category:'object'}],onCollision:(force,position)=>game.audio.groups.get('hitDefault').playRandomNext(force,position)})
 }
 for(const [i,p] of garden.shrubs.entries())add(p.style===0?'Bush_Common':'Bush_Common_Flowers',p.x,p.z,p.style===0?p.size*1.18:p.size*1.1,i*2.399)
 for(const [i,p] of garden.flowers.entries())add(gardenFlower(p,i),p.x,p.z,p.size*.32,i*2.399)
 for(const [i,p] of landscape.shrubs.entries()){const name=woodlandPlant(p,i,trees);add(name,p.x,p.z,p.size*(name==='Mushroom_Common'?.35:1),i*2.399)}
 for(const [i,p] of landscape.stones.entries())add('Rock_Medium_'+(i%3+1),p.x,p.z,p.w,p.angle,'width')
 for(const [i,p] of landscape.reeds.entries())add('Grass_Wispy_Tall',p.x,p.z,p.size,p.angle)
 const group=new THREE.Group();group.name='Quaternius Standard nature';let batches=0,instances=0
 const materialCache=new Map()
 for(const [name,items] of placements){
  const asset=assets.get(name),box=new THREE.Box3().setFromObject(asset),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3())
  if(size.y<=0||Math.max(size.x,size.z)<=0)throw Error('Invalid nature bounds '+name)
  // The tree models have authored ground pivots (roots extend slightly below ground).
  const tree=name.startsWith('Pine_')||name.startsWith('CommonTree_')
  const shift=new THREE.Matrix4().makeTranslation(tree?0:-center.x,tree?0:-box.min.y,tree?0:-center.z)
  const matrices=items.map(p=>{const o=new THREE.Object3D();o.position.set(p.x,p.y,p.z);o.rotation.y=p.angle;o.scale.setScalar(p.height/(p.mode==='width'?Math.max(size.x,size.z):size.y));o.updateMatrix();return o.matrix})
  asset.traverse(o=>{
   if(!o.isMesh)return
   if(Array.isArray(o.material))throw Error('Expected one material per GLTF primitive')
   const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);geo.applyMatrix4(shift)
   const m=o.material,attr=geo.getAttribute('color')
   const key=m.uuid+':'+(attr?.itemSize||0)
   if(!materialCache.has(key)){
    let base=color(m.color),alpha
    if(m.map){const tex=texture(m.map,uv());base=base.mul(tex.rgb);if(m.alphaTest>0)alpha=tex.a}
    if(attr){const c=attribute('color',attr.itemSize===4?'vec4':'vec3');base=base.mul(c.rgb);if(attr.itemSize===4&&alpha)alpha=alpha.mul(c.a)}
    // Retain source textures and AO; very gentle neutral tint instead of repainting.
    const mat=new MeshDefaultMaterial({colorNode:base,alphaNode:alpha,alphaTest:m.alphaTest||.1,side:m.side,hasWater:true})
    // Use the source alpha for standard shadow coverage as well, where supported.
    if(alpha)mat.opacityNode=alpha
    materialCache.set(key,mat)
   }
   const mesh=new THREE.InstancedMesh(geo,materialCache.get(key),items.length)
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
   // Avoid solid rectangular shadows from alpha-card foliage on compatibility renderer.
   mesh.castShadow=tree&&/bark/i.test(m.name)||name.startsWith('Rock_')
   mesh.receiveShadow=true;group.add(mesh);batches++;instances+=items.length
  })
 }
 game.scene.add(group);document.documentElement.dataset.jackNature='ready'
 return {group,variants:placements.size,trees:trees.length,pines,broadleaf:trees.length-pines,zones:[...new Set(trees.map(p=>p.zone))].length,shrubs:garden.shrubs.length,flowers:garden.flowers.length,stones:landscape.stones.length,reeds:landscape.reeds.length,batches,instances}
}
