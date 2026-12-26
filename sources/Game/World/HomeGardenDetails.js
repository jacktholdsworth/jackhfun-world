import * as THREE from 'three/webgpu'
import {color,texture,uv} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshDefaultMaterial} from '../Materials/MeshDefaultMaterial.js'
import {gardenBorders,gardenFlags} from './HomeGardenDetailsPlan.js'
import {terrainHeight,routes} from './HomeTerrainData.js'

// Small masonry kit using the established palette, merged into three meshes.
export function installGardenDetails(game){
 const colors=['#a39177','#8a8170','#b6a88d'],batches=colors.map(()=>[])
 const add=(x,z,y,w,d,h,angle,i)=>{
  const shape=new THREE.Shape(),c=.14*Math.min(w,d)
  const points=[[-w/2+c,-d/2],[w/2-c,-d/2],[w/2,-d/2+c],[w/2,d/2-c],[w/2-c,d/2],[-w/2+c,d/2],[-w/2,d/2-c],[-w/2,-d/2+c]]
  points.forEach(([px,pz],j)=>j?shape.lineTo(px,pz):shape.moveTo(px,pz));shape.closePath()
  const geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:1,steps:1,curveSegments:1})
  geo.rotateX(-Math.PI/2);geo.rotateY(angle);geo.translate(x,y,z);batches[i%3].push(geo)
 }
 let stones=0
 for(const [i,b] of gardenBorders.entries()){
  const dx=b.b[0]-b.a[0],dz=b.b[1]-b.a[1],len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx)
  const n=Math.ceil(len/.43),step=len/n
  for(let row=0;row<3;row++)for(let k=0;k<n;k++){
   const t=(k+.5)/n,x=b.a[0]+dx*t,z=b.a[1]+dz*t,wiggle=Math.sin((k+1)*2.17+i)*.025
   add(x-dz/len*wiggle,z+dx/len*wiggle,terrainHeight(x,z)+.012+row*.15,step-.035,b.width-.025,row===2?.035:.14,angle+wiggle,(i+k+row)%3);stones++
  }
 }
 for(const [i,[x,z,w,d]] of gardenFlags.entries()){
  add(x,z,terrainHeight(x,z)+.006,w,d,.026,.05*Math.sin(i*2.1),i%3);stones++
 }
 const group=new THREE.Group();group.name='Home garden masonry'
 for(let i=0;i<batches.length;i++){
  const merged=mergeGeometries(batches[i],false)
  for(const g of batches[i])g.dispose()
  const mesh=new THREE.Mesh(merged,new MeshDefaultMaterial({colorNode:color(colors[i]),hasWater:false}))
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 }
 game.scene.add(group)
 // Real local route diagram, replacing placeholder lines on the map board.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#294638';ctx.fillRect(0,0,512,320)
 ctx.strokeStyle='#c5b38a';ctx.lineWidth=3;ctx.strokeRect(9,9,494,302)
 const xy=(x,z)=>[256+x*9,159+z*7]
 ctx.save();ctx.beginPath();ctx.rect(12,12,488,296);ctx.clip()
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const r of routes){
  ctx.beginPath();r.points.forEach(([x,z],i)=>{const p=xy(x,z);i?ctx.lineTo(...p):ctx.moveTo(...p)})
  ctx.strokeStyle='#d2bd8e';ctx.lineWidth=r.r*7;ctx.stroke()
 }
 for(const [x,z,w,d,c] of [[-10,-6,6.4,4.9,'#e3c59a'],[-10,4,6,4.2,'#98ad8d'],[5,3,5.2,1,'#d8b56b']]){
  const p=xy(x-w/2,z-d/2);ctx.fillStyle=c;ctx.fillRect(p[0],p[1],w*9,d*7)
 }
 const here=xy(8,-1);ctx.fillStyle='#f0b866';ctx.beginPath();ctx.arc(...here,6.5,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='#f3e5c6';ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.fillText('HOME',20,34)
 ctx.font='12px sans-serif';ctx.fillText('YOU ARE HERE',here[0]+10,here[1]-7)
 ctx.textAlign='right';ctx.fillText('N ↑',489,32);ctx.restore()
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
 const board=new THREE.Mesh(new THREE.PlaneGeometry(1.22,.64),new MeshDefaultMaterial({colorNode:texture(map,uv()).rgb,hasWater:false}))
 board.name='Home local route diagram';board.position.set(8,1.50,-.832);game.scene.add(board)
 return {group,board,stones}
}
